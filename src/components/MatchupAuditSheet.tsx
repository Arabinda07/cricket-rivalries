import { useEffect, useMemo, useReducer } from "react";
import { Download, ExternalLink, Info } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/src/components/ui/sheet";
import { Button } from "@/src/components/ui/button";
import { Separator } from "@/src/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { HairlineAccent } from "@/src/components/HairlineAccent";
import {
  fetchCorpusStatus,
  formatNetworkFailure,
  getFallbackPairDossier,
  parseApiJsonResponse,
} from "@/src/lib/fallbackCorpus";
import {
  buildReceiptCsv,
  CHART_THEME,
  COMPETITION_COLORS,
  espcricinfoMatchUrl,
  formatEraLabel,
  formatSigned,
} from "@/src/lib/leagueColors";
import type {
  CorpusStatusResponse,
  EraMode,
  PairDossierResponse,
} from "@/src/types/corpus";

interface MatchupAuditSheetProps {
  selectedIds: { batterId: string; bowlerId: string } | null;
  era: EraMode;
  onClose: () => void;
}

type ReceiptFilter = "all" | "franchise" | "international" | "teammates";

interface DossierFallbackNotice {
  reason: string;
  rebuilding: boolean;
  stage: string;
  elapsedSec: number;
}

/**
 * Explicit Matchup Audit Dossier State Machine:
 *   closed ──(OPEN)──► loading ──(FETCH_OK)──► ready ──(SET_FILTER)──► ready
 *                        │  ▲                    │
 *                 (FETCH_ERR)│(RETRY)       (SET_ERA)
 *                        ▼  │                    │
 *                       error ◄──────────────────┘
 * Eliminates the stale-era double-fetch race when opening a pair or switching eras.
 */
type DossierState =
  | { status: "closed" }
  | {
      status: "loading";
      batterId: string;
      bowlerId: string;
      era: EraMode;
      requestSeq: number;
      forceLive: boolean;
      rebuildStatus: CorpusStatusResponse | null;
    }
  | {
      status: "ready";
      batterId: string;
      bowlerId: string;
      era: EraMode;
      dossier: PairDossierResponse;
      fallbackNotice: DossierFallbackNotice | null;
      filter: ReceiptFilter;
    }
  | {
      status: "error";
      batterId: string;
      bowlerId: string;
      era: EraMode;
      message: string;
    };

type DossierAction =
  | { type: "OPEN"; batterId: string; bowlerId: string; era: EraMode }
  | { type: "CLOSE" }
  | { type: "SET_ERA"; era: EraMode }
  | { type: "SET_FILTER"; filter: ReceiptFilter }
  | {
      type: "FETCH_OK";
      dossier: PairDossierResponse;
      fallbackNotice: DossierFallbackNotice | null;
    }
  | { type: "UPDATE_STATUS"; status: CorpusStatusResponse }
  | { type: "CLEAR_FALLBACK_NOTICE" }
  | { type: "FETCH_ERR"; message: string }
  | { type: "RETRY" };

function dossierReducer(state: DossierState, action: DossierAction): DossierState {
  switch (action.type) {
    case "CLOSE":
      return { status: "closed" };

    case "OPEN":
      return {
        status: "loading",
        batterId: action.batterId,
        bowlerId: action.bowlerId,
        era: action.era,
        requestSeq:
          state.status === "loading" ? state.requestSeq + 1 : 1,
        forceLive: false,
        rebuildStatus: null,
      };

    case "SET_ERA":
      if (state.status === "closed" || state.era === action.era) return state;
      return {
        status: "loading",
        batterId: state.batterId,
        bowlerId: state.bowlerId,
        era: action.era,
        requestSeq: state.status === "loading" ? state.requestSeq + 1 : 1,
        forceLive: false,
        rebuildStatus: null,
      };

    case "SET_FILTER":
      if (state.status !== "ready") return state;
      return { ...state, filter: action.filter };

    case "FETCH_OK":
      if (state.status !== "loading") return state;
      return {
        status: "ready",
        batterId: state.batterId,
        bowlerId: state.bowlerId,
        era: state.era,
        dossier: action.dossier,
        fallbackNotice: action.fallbackNotice,
        filter: "all",
      };

    case "UPDATE_STATUS":
      if (state.status === "loading") {
        return { ...state, rebuildStatus: action.status };
      }
      if (state.status === "ready" && state.fallbackNotice) {
        return {
          ...state,
          fallbackNotice: {
            ...state.fallbackNotice,
            rebuilding: action.status.rebuilding,
            stage: action.status.stage,
            elapsedSec: action.status.elapsedSec,
            reason: action.status.lastError ?? state.fallbackNotice.reason,
          },
        };
      }
      return state;

    case "CLEAR_FALLBACK_NOTICE":
      if (state.status !== "ready" || !state.fallbackNotice) return state;
      return { ...state, fallbackNotice: null };

    case "FETCH_ERR":
      if (state.status !== "loading") return state;
      return {
        status: "error",
        batterId: state.batterId,
        bowlerId: state.bowlerId,
        era: state.era,
        message: action.message,
      };

    case "RETRY":
      if (state.status !== "error" && state.status !== "ready" && state.status !== "loading") {
        return state;
      }
      return {
        status: "loading",
        batterId: state.batterId,
        bowlerId: state.bowlerId,
        era: state.era,
        requestSeq: state.status === "loading" ? state.requestSeq + 1 : 1,
        forceLive: true,
        rebuildStatus: null,
      };
  }
}

export function MatchupAuditSheet({
  selectedIds,
  era,
  onClose,
}: MatchupAuditSheetProps) {
  const [state, dispatch] = useReducer(dossierReducer, { status: "closed" });

  // Single atomic transition when parent opens or closes the matchup drawer
  useEffect(() => {
    if (!selectedIds) {
      dispatch({ type: "CLOSE" });
    } else {
      dispatch({
        type: "OPEN",
        batterId: selectedIds.batterId,
        bowlerId: selectedIds.bowlerId,
        era,
      });
    }
  }, [selectedIds?.batterId, selectedIds?.bowlerId, era]);

  // Network side-effect ONLY executes when machine enters the "loading" state
  const loadKey =
    state.status === "loading"
      ? `${state.batterId}|${state.bowlerId}|${state.era}|${state.requestSeq}`
      : null;

  useEffect(() => {
    if (state.status !== "loading") return;
    const { batterId, bowlerId, era: activeEra, forceLive } = state;
    const controller = new AbortController();

    let cancelled = false;
    let pollTimer: number | null = null;

    const loadDossier = async () => {
      try {
        const res = await fetch(
          `/api/pairs/${encodeURIComponent(batterId)}/${encodeURIComponent(bowlerId)}?era=${encodeURIComponent(activeEra)}`,
          {
            signal: controller.signal,
            cache: forceLive ? "no-store" : "default",
          }
        );
        const json = await parseApiJsonResponse<PairDossierResponse>(
          res,
          "Unable to load match-by-match audit receipt"
        );
        if (!cancelled) {
          dispatch({ type: "FETCH_OK", dossier: json, fallbackNotice: null });
        }
      } catch (err) {
        if ((err as Error).name === "AbortError" || cancelled) return;
        const liveErr = formatNetworkFailure(
          err,
          "Unable to load match-by-match audit receipt"
        );

        // 1. Check bundled fallback dossier pack immediately (all spotlights, clashes, landmarks)
        try {
          const fallbackDossier = await getFallbackPairDossier(
            batterId,
            bowlerId,
            activeEra
          );
          if (cancelled) return;
          if (fallbackDossier) {
            const st =
              liveErr.rebuilding !== undefined
                ? null
                : await fetchCorpusStatus(controller.signal);
            if (cancelled) return;
            dispatch({
              type: "FETCH_OK",
              dossier: fallbackDossier,
              fallbackNotice: {
                reason: liveErr.message,
                rebuilding: Boolean(liveErr.rebuilding ?? st?.rebuilding),
                stage:
                  liveErr.stage ??
                  st?.stage ??
                  "Rebuilding full SQLite index…",
                elapsedSec: liveErr.elapsedSec ?? st?.elapsedSec ?? 0,
              },
            });
            return;
          }
        } catch {
          // Proceed to rebuild status check or surface exact live error below
        }

        // 2. If not in bundled pack and SQLite is actively rebuilding, poll /api/status and auto-open
        const statusNow = await fetchCorpusStatus(controller.signal);
        if (cancelled) return;

        if (statusNow?.rebuilding || liveErr.rebuilding) {
          dispatch({
            type: "UPDATE_STATUS",
            status: statusNow ?? {
              dbReady: false,
              rebuilding: true,
              stage: liveErr.stage ?? "Rebuilding full SQLite receipt index…",
              elapsedSec: liveErr.elapsedSec ?? 0,
              lastError: liveErr.lastError ?? null,
              pairsReady: 0,
            },
          });

          pollTimer = window.setInterval(async () => {
            const nextStatus = await fetchCorpusStatus(controller.signal);
            if (cancelled || !nextStatus) return;
            if (nextStatus.dbReady) {
              if (pollTimer !== null) window.clearInterval(pollTimer);
              dispatch({ type: "RETRY" });
            } else if (!nextStatus.rebuilding) {
              if (pollTimer !== null) window.clearInterval(pollTimer);
              dispatch({
                type: "FETCH_ERR",
                message: nextStatus.lastError
                  ? `Live receipt index unavailable: ${nextStatus.lastError}`
                  : liveErr.message,
              });
            } else {
              dispatch({ type: "UPDATE_STATUS", status: nextStatus });
            }
          }, 4000);
          return;
        }

        dispatch({
          type: "FETCH_ERR",
          message: liveErr.message,
        });
      }
    };

    void loadDossier();

    return () => {
      cancelled = true;
      if (pollTimer !== null) window.clearInterval(pollTimer);
      controller.abort();
    };
  }, [loadKey]);

  // If showing a bundled fallback dossier, clear the notice once live SQLite comes back online
  const hasFallbackNotice =
    state.status === "ready" && state.fallbackNotice !== null;
  useEffect(() => {
    if (!hasFallbackNotice) return;
    let cancelled = false;
    const controller = new AbortController();

    const timer = window.setInterval(async () => {
      const st = await fetchCorpusStatus(controller.signal);
      if (cancelled || !st) return;
      if (st.dbReady) {
        dispatch({ type: "CLEAR_FALLBACK_NOTICE" });
      } else {
        dispatch({ type: "UPDATE_STATUS", status: st });
      }
    }, 4000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      controller.abort();
    };
  }, [hasFallbackNotice]);

  const filteredReceipts = useMemo(() => {
    if (state.status !== "ready") return [];
    const { dossier, filter } = state;
    return dossier.receipts.filter((r) => {
      if (filter === "franchise") return r.isFranchise && r.role === "opponent";
      if (filter === "international") return !r.isFranchise;
      if (filter === "teammates") return r.role === "teammate";
      return true;
    });
  }, [state]);

  const handleDownloadCsv = () => {
    if (state.status !== "ready") return;
    const { dossier, era: activeEra } = state;
    const csv = buildReceiptCsv(
      dossier.pair.batterName,
      dossier.pair.bowlerName,
      dossier.receipts
    );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${dossier.pair.batterName.replace(/\s+/g, "_")}_vs_${dossier.pair.bowlerName.replace(/\s+/g, "_")}_${activeEra}_receipt.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Sheet open={Boolean(selectedIds)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full sm:max-w-[760px] overflow-y-auto p-0">
        {state.status === "loading" && (
          <div className="px-6 py-16 sm:px-7 space-y-5">
            <div className="space-y-2.5 max-w-md">
              <div className="h-7 w-3/4 rounded-sm bg-[var(--secondary)] loading-shimmer" />
              <div className="h-4 w-2/3 rounded-sm bg-[var(--secondary)] loading-shimmer" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-[var(--border)] border border-[var(--border)] rounded-md overflow-hidden">
              {[0, 1, 2, 3].map((k) => (
                <div key={k} className="bg-[var(--card)] p-4 space-y-2">
                  <div className="h-3 w-1/2 rounded-xs bg-[var(--secondary)] loading-shimmer" />
                  <div className="h-6 w-2/3 rounded-xs bg-[var(--secondary)] loading-shimmer" />
                </div>
              ))}
            </div>
            {state.rebuildStatus?.rebuilding ? (
              <div className="p-4 rounded-md border border-[var(--signal-amber-border)] bg-[var(--signal-amber-surface)] broadsheet-sm text-[var(--foreground)] space-y-1 tabular-nums">
                <p className="font-semibold">
                  Rebuilding full Cricsheet match-receipt index ({state.rebuildStatus.elapsedSec}s elapsed)
                </p>
                <p className="text-[var(--muted-foreground)]">
                  {state.rebuildStatus.stage} — this receipt will open automatically once indexing completes.
                </p>
              </div>
            ) : (
              <p className="text-center broadsheet-body text-[var(--muted-foreground)] pt-2">
                Loading match-by-match Cricsheet audit receipt ({formatEraLabel(state.era)})…
              </p>
            )}
          </div>
        )}

        {state.status === "error" && (
          <div className="px-6 py-16 sm:px-7 text-center space-y-4">
            <p className="broadsheet-body text-[var(--signal-rose)]">{state.message}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => dispatch({ type: "RETRY" })}
            >
              Try again
            </Button>
          </div>
        )}

        {state.status === "ready" && (() => {
          const { dossier, era: sheetEra, filter: receiptFilter, fallbackNotice } = state;
          const pair = dossier.pair;
          const involvesAfghanistan =
            pair.batterCountry === "Afghanistan" ||
            pair.bowlerCountry === "Afghanistan";

          return (
            <div>
              <SheetHeader className="text-left space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <SheetTitle className="broadsheet-heading text-[var(--foreground)]">
                      {pair.batterName} vs. {pair.bowlerName}
                    </SheetTitle>
                    <SheetDescription className="broadsheet-sm text-[var(--muted-foreground)] tabular-nums mt-1">
                      {pair.batterCountry} vs. {pair.bowlerCountry}
                      {pair.firstDate && pair.lastDate
                        ? ` · ${pair.firstDate.slice(0, 4)}–${pair.lastDate.slice(0, 4)}`
                        : ""}
                      {pair.crossoverYear
                        ? ` · Franchise overtook international in ${pair.crossoverYear}`
                        : ""}
                    </SheetDescription>
                  </div>

                  <Tabs
                    value={sheetEra}
                    onValueChange={(v) =>
                      dispatch({ type: "SET_ERA", era: v as EraMode })
                    }
                    semantics="radio"
                  >
                    <TabsList aria-label="Switch receipt era">
                      <TabsTrigger value="2021-2026">Modern (2021–26)</TabsTrigger>
                      <TabsTrigger value="2008-2026">All-Time (2008–26)</TabsTrigger>
                    </TabsList>
                  </Tabs>
                </div>
              </SheetHeader>

              <div className="px-6 py-6 sm:px-7 space-y-6">
                {fallbackNotice && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="flex items-start justify-between gap-3 p-3.5 rounded-md border border-[var(--signal-amber-border)] bg-[var(--signal-amber-surface)] text-[var(--foreground)] broadsheet-sm tabular-nums"
                  >
                    <div className="flex items-start gap-2.5">
                      <Info
                        className="h-4 w-4 text-[var(--signal-amber)] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <p>
                        {fallbackNotice.rebuilding ? (
                          <>
                            <strong>Bundled Cricsheet receipt:</strong> Full SQLite index is rebuilding (
                            {fallbackNotice.stage}
                            {fallbackNotice.elapsedSec > 0
                              ? `, ${fallbackNotice.elapsedSec}s elapsed`
                              : ""}
                            ).
                          </>
                        ) : (
                          <>
                            <strong>Bundled Cricsheet receipt:</strong> {fallbackNotice.reason}
                          </>
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => dispatch({ type: "RETRY" })}
                      className="broadsheet-link font-medium shrink-0 cursor-pointer"
                    >
                      Retry live
                    </button>
                  </div>
                )}

                {involvesAfghanistan && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-md border border-[var(--signal-amber-border)] bg-[var(--signal-amber-surface)] text-[var(--foreground)] broadsheet-sm">
                    <Info
                      className="h-4 w-4 text-[var(--signal-amber)] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <p>
                      <strong>Cricsheet coverage note:</strong> Cricsheet excludes Men&rsquo;s Afghanistan international matches (0&nbsp;Afghanistan fixtures across T20I, ODI, and Test feeds), so international balls for Afghan players are undercounted in this archive.
                    </p>
                  </div>
                )}

                {/* Key KPI Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-[var(--border)] border border-[var(--border)] rounded-md overflow-hidden tabular-nums">
                  <div className="p-3.5 bg-[var(--secondary)]/65">
                    <p className="broadsheet-sm text-[var(--muted-foreground)]">Franchise</p>
                    <p className="broadsheet-kpi-drawer text-[var(--primary)] mt-0.5">
                      {pair.franchiseBalls}B
                    </p>
                    <p className="broadsheet-caption font-data text-[var(--muted-foreground)]">
                      {pair.franchiseRuns}R · {pair.franchiseDismissals}W ({pair.rawSr.toFixed(1)} SR)
                    </p>
                  </div>

                  <div className="p-3.5 bg-[var(--secondary)]/65">
                    <p className="broadsheet-sm text-[var(--muted-foreground)]">International</p>
                    <p className="broadsheet-kpi-drawer text-[var(--foreground)] mt-0.5">
                      {pair.intlBalls}B
                    </p>
                    <p className="broadsheet-caption font-data text-[var(--muted-foreground)]">
                      {pair.intlT20IBalls} T20I, {pair.intlOdiBalls} ODI, {pair.intlTestBalls} Test
                    </p>
                  </div>

                  <div className="p-3.5 bg-[var(--secondary)]/65">
                    <p className="broadsheet-sm text-[var(--muted-foreground)]">Leagues spread</p>
                    <p className="broadsheet-kpi-drawer text-[var(--foreground)] mt-0.5">
                      {pair.effectiveLeagues.toFixed(2)}
                    </p>
                    <p className="broadsheet-caption text-[var(--muted-foreground)]">
                      Across {pair.leaguesCount}&nbsp;{pair.leaguesCount === 1 ? "league" : "leagues"} · {pair.franchiseSharePct.toFixed(1)}% fr.
                    </p>
                  </div>

                  <div className="p-3.5 bg-[var(--secondary)]/65">
                    <p className="broadsheet-sm text-[var(--muted-foreground)]">Runs vs. avg</p>
                    <p className="broadsheet-kpi-drawer text-[var(--foreground)] mt-0.5">
                      {formatSigned(pair.raxEb, 1)}
                    </p>
                    <p className="broadsheet-caption text-[var(--muted-foreground)]">
                      {pair.roleFlips12m} flips/12m · {pair.teammateMatches} teammate / {pair.opponentMatches} opponent
                    </p>
                  </div>
                </div>

                {/* Competition Breakdown */}
                <div>
                  <h3 className="broadsheet-subhead text-[var(--foreground)] mb-2.5">
                    Competition breakdown ({formatEraLabel(sheetEra)})
                  </h3>
                  {pair.leagueBreakdown.length === 0 ? (
                    <p className="broadsheet-sm text-[var(--muted-foreground)] border border-[var(--border)] rounded-md p-4 bg-[var(--secondary)]/45">
                      No head-to-head deliveries recorded in {formatEraLabel(sheetEra)}. Switch to 2008–2026 above to inspect earlier career matches.
                    </p>
                  ) : (() => {
                    const totalBreakdownBalls = Math.max(
                      1,
                      pair.leagueBreakdown.reduce((sum, r) => sum + r.balls, 0)
                    );
                    return (
                      <div className="border border-[var(--border)] rounded-md overflow-hidden overflow-x-auto">
                        <table className="w-full text-left border-collapse broadsheet-sm tabular-nums">
                          <thead>
                            <tr className="border-b border-[var(--border)] bg-[var(--secondary)] text-[var(--muted-foreground)]">
                              <th className="py-2.5 px-3.5 font-medium">Competition</th>
                              <th className="py-2.5 px-3 font-medium">Share</th>
                              <th className="py-2.5 px-2.5 font-medium text-right">Matches</th>
                              <th className="py-2.5 px-2.5 font-medium text-right">Balls</th>
                              <th className="py-2.5 px-2.5 font-medium text-right">Runs</th>
                              <th className="py-2.5 px-2.5 font-medium text-right">SR</th>
                              <th className="py-2.5 px-3.5 font-medium text-right">Wkts</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--border)]">
                            {pair.leagueBreakdown.map((row) => {
                              const sharePct = (row.balls / totalBreakdownBalls) * 100;
                              const barColor =
                                COMPETITION_COLORS[row.competition] ?? CHART_THEME.neutral;
                              return (
                                <tr
                                  key={row.competition}
                                  className="hover:bg-[var(--surface-hover)]/55 transition-colors duration-150"
                                >
                                  <td className="py-2.5 px-3.5 font-medium text-[var(--foreground)] whitespace-nowrap">
                                    <span className="inline-flex items-center gap-2">
                                      <span
                                        className="w-2.5 h-2.5 rounded-[2px] inline-block shrink-0"
                                        style={{ backgroundColor: barColor }}
                                      />
                                      {row.competition}
                                      {!row.isFranchise && (
                                        <span className="broadsheet-caption text-[var(--muted-foreground)] font-normal">
                                          (Intl)
                                        </span>
                                      )}
                                    </span>
                                  </td>
                                  <td className="py-2.5 px-3 whitespace-nowrap">
                                    <div className="flex items-center gap-2">
                                      <div className="w-20 h-1.5 rounded-full bg-[var(--secondary)] overflow-hidden">
                                        <div
                                          className="h-full rounded-full"
                                          style={{
                                            width: `${Math.max(4, sharePct)}%`,
                                            backgroundColor: barColor,
                                          }}
                                        />
                                      </div>
                                      <span className="font-data broadsheet-caption text-[var(--muted-foreground)] w-12 text-right">
                                        {sharePct.toFixed(1)}%
                                      </span>
                                    </div>
                                  </td>
                                  <td className="py-2.5 px-2.5 text-right font-data text-[var(--muted-foreground)]">
                                    {row.matches}
                                  </td>
                                  <td className="py-2.5 px-2.5 text-right font-data font-semibold text-[var(--foreground)] whitespace-nowrap">
                                    {row.balls}
                                    {row.superOverBalls > 0 ? ` (+${row.superOverBalls} SO)` : ""}
                                  </td>
                                  <td className="py-2.5 px-2.5 text-right font-data text-[var(--foreground)]">
                                    {row.runs}
                                  </td>
                                  <td className="py-2.5 px-2.5 text-right font-data text-[var(--muted-foreground)]">
                                    {row.balls > 0 ? ((row.runs / row.balls) * 100).toFixed(1) : "—"}
                                  </td>
                                  <td className="py-2.5 px-3.5 text-right font-data font-semibold text-[var(--foreground)]">
                                    {row.dismissals}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    );
                  })()}
                </div>

                <Separator />

                {/* Verify Every Ball: Match-by-Match Audit Ledger */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <div>
                      <h3 className="broadsheet-subhead text-[var(--foreground)]">
                        Verify every ball: match-by-match audit receipt
                      </h3>
                      <p className="broadsheet-sm text-[var(--muted-foreground)]">
                        Every row links directly to its Cricsheet / ESPNcricinfo match ID.
                      </p>
                    </div>
                    <Button variant="outline" size="sm" onClick={handleDownloadCsv}>
                      <Download className="h-3.5 w-3.5 mr-1.5" />
                      Export CSV
                    </Button>
                  </div>

                  <div className="pb-3.5">
                    <Tabs
                      value={receiptFilter}
                      onValueChange={(v) =>
                        dispatch({
                          type: "SET_FILTER",
                          filter: v as "all" | "franchise" | "international" | "teammates",
                        })
                      }
                      semantics="radio"
                    >
                      <TabsList aria-label="Filter match receipts by format and role">
                        <TabsTrigger value="all" className="tabular-nums">
                          All ({dossier.receipts.length})
                        </TabsTrigger>
                        <TabsTrigger value="franchise" className="tabular-nums">
                          Franchise (
                          {
                            dossier.receipts.filter(
                              (r) => r.isFranchise && r.role === "opponent"
                            ).length
                          }
                          )
                        </TabsTrigger>
                        <TabsTrigger value="international" className="tabular-nums">
                          International (
                          {dossier.receipts.filter((r) => !r.isFranchise).length})
                        </TabsTrigger>
                        <TabsTrigger value="teammates" className="tabular-nums">
                          Teammates (
                          {
                            dossier.receipts.filter((r) => r.role === "teammate")
                              .length
                          }
                          )
                        </TabsTrigger>
                      </TabsList>
                    </Tabs>
                  </div>

                  <div className="border border-[var(--border)] rounded-md max-h-[380px] overflow-auto">
                    {filteredReceipts.length === 0 ? (
                      <div className="p-8 text-center space-y-3 bg-[var(--card)]">
                        <HairlineAccent
                          figure="sieve"
                          label="No receipts match the selected format filter"
                          intensity={0.35}
                          className="w-[140px]"
                        />
                        <div>
                          <p className="broadsheet-sm font-semibold text-[var(--foreground)]">
                            No receipts in this category
                          </p>
                          <p className="broadsheet-sm text-[var(--muted-foreground)] mt-0.5">
                            Switch back to all receipts to inspect every match record.
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => dispatch({ type: "SET_FILTER", filter: "all" })}
                        >
                          Show all receipts
                        </Button>
                      </div>
                    ) : (
                    <table className="w-full text-left border-collapse broadsheet-sm tabular-nums">
                      <thead className="sticky top-0 bg-[var(--secondary)] border-b border-[var(--border)] text-[var(--muted-foreground)]">
                        <tr>
                          <th className="py-2.5 px-3 font-medium">Date</th>
                          <th className="py-2.5 px-2 font-medium">League</th>
                          <th className="py-2.5 px-2 font-medium">Teams / Role</th>
                          <th className="py-2.5 px-2 font-medium text-right">Balls</th>
                          <th className="py-2.5 px-2 font-medium text-right">Runs</th>
                          <th className="py-2.5 px-2 font-medium text-right">Wkts</th>
                          <th className="py-2.5 px-1.5 font-medium text-right" title="Wides">Wd</th>
                          <th className="py-2.5 px-1.5 font-medium text-right" title="No-balls">NB</th>
                          <th className="py-2.5 px-1.5 font-medium text-right" title="Super Over balls">SO</th>
                          <th className="py-2.5 px-3 font-medium text-right">Match ID</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)] bg-[var(--card)]">
                        {filteredReceipts.map((r, i) => {
                          const scorecardUrl = espcricinfoMatchUrl(r.matchId);
                          return (
                            <tr
                              key={`${r.matchId}-${r.role}-${i}`}
                              className="hover:bg-[var(--surface-hover)]/75 transition-colors duration-150"
                            >
                              <td className="py-2.5 px-3 whitespace-nowrap font-data text-[var(--foreground)]">
                                {r.date}
                              </td>
                              <td className="py-2.5 px-2 whitespace-nowrap font-medium text-[var(--foreground)]">
                                {r.competition}
                              </td>
                              <td className="py-2.5 px-2 text-[var(--muted-foreground)]">
                                {r.role === "teammate" ? (
                                  <span className="text-[var(--primary)] font-medium">
                                    Teammates · {r.batterTeam}
                                  </span>
                                ) : (
                                  <span>
                                    {r.batterTeam} vs. {r.bowlerTeam}
                                    {r.dismissalKinds ? ` (${r.dismissalKinds})` : ""}
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-2 text-right whitespace-nowrap font-data font-semibold text-[var(--foreground)]">
                                {r.role === "teammate" ? "—" : r.legalBalls}
                              </td>
                              <td className="py-2.5 px-2 text-right whitespace-nowrap font-data text-[var(--foreground)]">
                                {r.role === "teammate" ? "—" : r.batterRuns}
                              </td>
                              <td className="py-2.5 px-2 text-right whitespace-nowrap font-data font-semibold text-[var(--foreground)]">
                                {r.role === "teammate" ? "—" : r.dismissals}
                              </td>
                              <td className="py-2.5 px-1.5 text-right whitespace-nowrap font-data text-[var(--muted-foreground)]">
                                {r.role === "teammate" ? "—" : r.wides}
                              </td>
                              <td className="py-2.5 px-1.5 text-right whitespace-nowrap font-data text-[var(--muted-foreground)]">
                                {r.role === "teammate" ? "—" : r.noballs}
                              </td>
                              <td className="py-2.5 px-1.5 text-right whitespace-nowrap font-data text-[var(--muted-foreground)]">
                                {r.role === "teammate" ? "—" : r.superOverBalls}
                              </td>
                              <td className="py-2.5 px-3 text-right whitespace-nowrap font-data">
                                {scorecardUrl ? (
                                  <a
                                    href={scorecardUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 broadsheet-link font-medium"
                                  >
                                    #{r.matchId}
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                ) : (
                                  <span>#{r.matchId}</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </SheetContent>
    </Sheet>
  );
}
