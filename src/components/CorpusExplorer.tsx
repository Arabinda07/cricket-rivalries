import { type ReactNode, useEffect, useReducer, useState } from "react";
import { ArrowUpRight, Info, Search, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { NativeSelect } from "@/src/components/ui/select";
import { HairlineAccent } from "@/src/components/HairlineAccent";
import {
  fetchCorpusStatus,
  formatNetworkFailure,
  parseApiJsonResponse,
  searchFallbackLedger,
} from "@/src/lib/fallbackCorpus";
import {
  CHART_THEME,
  COMPETITION_COLORS,
  effectiveLeagueColor,
  formatSigned,
} from "@/src/lib/leagueColors";
import type {
  CorpusStatusResponse,
  EraMode,
  FranchiseLeagueCode,
  LeagueCoverageRow,
  PairSearchResponse,
  ScopeMode,
} from "@/src/types/corpus";

interface CorpusExplorerProps {
  era: EraMode;
  scope: ScopeMode;
  leagues: LeagueCoverageRow[];
  totalCorpusPairs: number;
  totalCanonicalPlayers?: number;
  headerControls?: ReactNode;
  onSelectPair: (batterId: string, bowlerId: string) => void;
}

interface SearchFilters {
  debouncedQuery: string;
  league: FranchiseLeagueCode | "ALL";
  mco: string;
  sortBy: string;
  minBalls: number;
  flipsOnly: boolean;
  franchiseDominatedOnly: boolean;
}

const DEFAULT_FILTERS: SearchFilters = {
  debouncedQuery: "",
  league: "ALL",
  mco: "ALL",
  sortBy: "franchise_balls",
  minBalls: 12,
  flipsOnly: false,
  franchiseDominatedOnly: false,
};

interface FallbackBannerMeta {
  fallbackIndexedPairs: number;
  reason: string;
  rebuilding: boolean;
  stage: string;
  elapsedSec: number;
}

/**
 * Explicit Corpus Search State Machine:
 * Every filter change atomically resets page = 1 and transitions into "loading"
 * (preserving lastData so the table never flashes blank), eliminating the page-reset
 * double-fetch race completely. When live SQLite is rebuilding or unreachable, the
 * machine serves instant results from the compact bundled ledger and auto-upgrades
 * as soon as /api/status reports dbReady: true.
 */
type SearchPhase =
  | { status: "loading" }
  | { status: "ready"; data: PairSearchResponse }
  | { status: "empty"; data: PairSearchResponse }
  | { status: "error"; message: string };

interface SearchMachineState {
  era: EraMode;
  scope: ScopeMode;
  filters: SearchFilters;
  page: number;
  requestSeq: number;
  forceLive: boolean;
  lastData: PairSearchResponse | null;
  fallbackMeta: FallbackBannerMeta | null;
  phase: SearchPhase;
}

type SearchAction =
  | { type: "SYNC_CONTEXT"; era: EraMode; scope: ScopeMode }
  | { type: "SET_FILTER"; patch: Partial<SearchFilters> }
  | { type: "SET_PAGE"; page: number }
  | { type: "RESET_FILTERS" }
  | { type: "RETRY" }
  | { type: "FETCH_OK"; data: PairSearchResponse; fallbackMeta: FallbackBannerMeta | null }
  | { type: "UPDATE_FALLBACK_STATUS"; status: CorpusStatusResponse }
  | { type: "FETCH_ERR"; message: string };

function createInitialState(era: EraMode, scope: ScopeMode): SearchMachineState {
  return {
    era,
    scope,
    filters: DEFAULT_FILTERS,
    page: 1,
    requestSeq: 1,
    forceLive: false,
    lastData: null,
    fallbackMeta: null,
    phase: { status: "loading" },
  };
}

function searchReducer(
  state: SearchMachineState,
  action: SearchAction
): SearchMachineState {
  switch (action.type) {
    case "SYNC_CONTEXT":
      if (state.era === action.era && state.scope === action.scope) return state;
      return {
        ...state,
        era: action.era,
        scope: action.scope,
        page: 1,
        requestSeq: state.requestSeq + 1,
        forceLive: false,
        phase: { status: "loading" },
      };

    case "SET_FILTER":
      return {
        ...state,
        filters: { ...state.filters, ...action.patch },
        page: 1,
        requestSeq: state.requestSeq + 1,
        forceLive: false,
        phase: { status: "loading" },
      };

    case "SET_PAGE":
      if (action.page === state.page) return state;
      return {
        ...state,
        page: action.page,
        requestSeq: state.requestSeq + 1,
        forceLive: false,
        phase: { status: "loading" },
      };

    case "RESET_FILTERS":
      return {
        ...state,
        filters: DEFAULT_FILTERS,
        page: 1,
        requestSeq: state.requestSeq + 1,
        forceLive: false,
        phase: { status: "loading" },
      };

    case "RETRY":
      return {
        ...state,
        requestSeq: state.requestSeq + 1,
        forceLive: true,
        phase: { status: "loading" },
      };

    case "FETCH_OK":
      return {
        ...state,
        forceLive: false,
        lastData: action.data,
        fallbackMeta: action.fallbackMeta,
        phase:
          action.data.rows.length === 0
            ? { status: "empty", data: action.data }
            : { status: "ready", data: action.data },
      };

    case "UPDATE_FALLBACK_STATUS":
      if (!state.fallbackMeta) return state;
      return {
        ...state,
        fallbackMeta: {
          ...state.fallbackMeta,
          rebuilding: action.status.rebuilding,
          stage: action.status.stage,
          elapsedSec: action.status.elapsedSec,
          reason: action.status.lastError ?? state.fallbackMeta.reason,
        },
      };

    case "FETCH_ERR":
      return {
        ...state,
        forceLive: false,
        phase: { status: "error", message: action.message },
      };
  }
}

export function CorpusExplorer({
  era,
  scope,
  leagues,
  totalCorpusPairs,
  totalCanonicalPlayers,
  headerControls,
  onSelectPair,
}: CorpusExplorerProps) {
  const [queryInput, setQueryInput] = useState("");
  const [state, dispatch] = useReducer(
    searchReducer,
    { era, scope },
    ({ era: e, scope: s }) => createInitialState(e, s)
  );

  // Sync parent era/scope atomically into the search state machine
  useEffect(() => {
    dispatch({ type: "SYNC_CONTEXT", era, scope });
  }, [era, scope]);

  // Debounce typed query before dispatching SET_FILTER
  useEffect(() => {
    const trimmed = queryInput.trim();
    if (trimmed === state.filters.debouncedQuery) return;
    const t = setTimeout(() => {
      dispatch({ type: "SET_FILTER", patch: { debouncedQuery: trimmed } });
    }, 180);
    return () => clearTimeout(t);
  }, [queryInput, state.filters.debouncedQuery]);

  // Single deterministic network effect driven exclusively by state.requestSeq
  useEffect(() => {
    const controller = new AbortController();
    const { filters, page, era: activeEra, scope: activeScope, forceLive } = state;
    const effectiveMinBalls = filters.debouncedQuery.length >= 2 ? 1 : filters.minBalls;

    const params = new URLSearchParams({
      era: activeEra,
      scope: activeScope,
      q: filters.debouncedQuery,
      league: filters.league,
      mco: filters.mco,
      sort: filters.sortBy,
      minBalls: String(effectiveMinBalls),
      flipsOnly: String(filters.flipsOnly),
      franchiseDominatedOnly: String(filters.franchiseDominatedOnly),
      page: String(page),
      pageSize: "25",
    });

    let cancelled = false;

    const runSearch = async () => {
      try {
        const res = await fetch(`/api/pairs/search?${params.toString()}`, {
          signal: controller.signal,
          cache: forceLive ? "no-store" : "default",
        });
        const json = await parseApiJsonResponse<PairSearchResponse>(
          res,
          "Live pair ledger search failed"
        );
        if (!cancelled) {
          dispatch({ type: "FETCH_OK", data: json, fallbackMeta: null });
        }
      } catch (err) {
        if ((err as Error).name === "AbortError" || cancelled) return;
        const liveErr = formatNetworkFailure(err, "Live pair ledger search failed");

        // Seamlessly serve from the compact bundled ledger so the user always gets results
        try {
          const fallbackData = await searchFallbackLedger({
            era: activeEra,
            scope: activeScope,
            q: filters.debouncedQuery,
            league: filters.league,
            mco: filters.mco,
            sort: filters.sortBy,
            minBalls: effectiveMinBalls,
            flipsOnly: filters.flipsOnly,
            franchiseDominatedOnly: filters.franchiseDominatedOnly,
            page,
            pageSize: 25,
          });
          if (cancelled) return;

          const statusInfo =
            liveErr.rebuilding !== undefined
              ? null
              : await fetchCorpusStatus(controller.signal);
          if (cancelled) return;

          dispatch({
            type: "FETCH_OK",
            data: {
              total: fallbackData.total,
              page: fallbackData.page,
              pageSize: fallbackData.pageSize,
              rows: fallbackData.rows,
            },
            fallbackMeta: {
              fallbackIndexedPairs: fallbackData.fallbackIndexedPairs,
              reason: liveErr.message,
              rebuilding: Boolean(liveErr.rebuilding ?? statusInfo?.rebuilding),
              stage:
                liveErr.stage ??
                statusInfo?.stage ??
                "Rebuilding full SQLite index…",
              elapsedSec: liveErr.elapsedSec ?? statusInfo?.elapsedSec ?? 0,
            },
          });
        } catch (fallbackErr) {
          if ((fallbackErr as Error).name === "AbortError" || cancelled) return;
          const fbDetail =
            fallbackErr instanceof Error ? fallbackErr.message : "fallback unavailable";
          dispatch({
            type: "FETCH_ERR",
            message: `${liveErr.message} Fallback ledger also failed (${fbDetail}).`,
          });
        }
      }
    };

    void runSearch();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [state.requestSeq]);

  // While serving fallback data, poll /api/status every 4s and auto-upgrade once dbReady is true
  const isFallbackActive = state.fallbackMeta !== null;
  useEffect(() => {
    if (!isFallbackActive) return;
    let cancelled = false;
    const controller = new AbortController();

    const pollStatus = async () => {
      const st = await fetchCorpusStatus(controller.signal);
      if (cancelled || !st) return;
      if (st.dbReady) {
        dispatch({ type: "RETRY" });
      } else {
        dispatch({ type: "UPDATE_FALLBACK_STATUS", status: st });
      }
    };

    const timer = window.setInterval(() => {
      void pollStatus();
    }, 4000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      controller.abort();
    };
  }, [isFallbackActive]);

  const { filters, page, phase, lastData, fallbackMeta } = state;
  const activeData =
    phase.status === "ready" || phase.status === "empty"
      ? phase.data
      : lastData;
  const isLoading = phase.status === "loading";
  const totalPages = activeData
    ? Math.max(1, Math.ceil(activeData.total / activeData.pageSize))
    : 1;

  const hasActiveFilters =
    queryInput.length > 0 ||
    filters.league !== "ALL" ||
    filters.mco !== "ALL" ||
    filters.flipsOnly ||
    filters.franchiseDominatedOnly;

  const handleReset = () => {
    setQueryInput("");
    dispatch({ type: "RESET_FILTERS" });
  };

  return (
    <section className="pt-12 md:pt-14 pb-14 md:pb-16 border-b border-[var(--border)]">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 lg:items-end pb-8">
        <div className="lg:col-span-7">
          <h2 className="broadsheet-tab-title text-[var(--foreground)]">
            Search every batter-bowler pair in the Cricsheet corpus
          </h2>
          <p className="broadsheet-body text-[var(--muted-foreground)] mt-3.5 measure-prose tabular-nums">
            Query all {totalCorpusPairs.toLocaleString()}&nbsp;real Men&rsquo;s franchise matchups
            {totalCanonicalPlayers ? ` across ${totalCanonicalPlayers.toLocaleString()}\u00a0players and` : " indexed across"} 11&nbsp;leagues, compared against Men&rsquo;s Tests, ODIs, and T20Is. Click any row to open its match-by-match audit receipt.
          </p>
        </div>
        {headerControls && (
          <div className="lg:col-span-5 flex lg:justify-end">
            {headerControls}
          </div>
        )}
      </div>

      {/* Compact, uniform filter & search toolbar */}
      <div className="border border-[var(--border)] bg-[var(--card)] rounded-md overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[var(--border)] bg-[var(--secondary)] space-y-2.5">
          <div className="flex flex-col xl:flex-row gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search
                className="h-4 w-4 text-[var(--muted-foreground)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="Search players or pairs"
                aria-label="Search batters, bowlers, or countries"
                className="w-full h-10 pl-10 pr-10 rounded-md border border-[var(--input)] bg-[var(--card)] broadsheet-input text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/25 focus:border-[var(--primary)]"
              />
              {queryInput.length > 0 && (
                <button
                  type="button"
                  onClick={() => setQueryInput("")}
                  aria-label="Clear search query"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-sm text-[var(--muted-foreground)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <NativeSelect
                value={filters.league}
                onChange={(e) =>
                  dispatch({
                    type: "SET_FILTER",
                    patch: { league: e.target.value as FranchiseLeagueCode | "ALL" },
                  })
                }
                aria-label="Filter by franchise league"
                wrapperClassName="w-[144px]"
              >
                <option value="ALL">All 11 leagues</option>
                {leagues.map((lg) => (
                  <option key={lg.code} value={lg.code}>
                    {lg.code}
                  </option>
                ))}
              </NativeSelect>

              <NativeSelect
                value={filters.mco}
                onChange={(e) =>
                  dispatch({ type: "SET_FILTER", patch: { mco: e.target.value } })
                }
                aria-label="Filter by ownership structure"
                wrapperClassName="w-[162px]"
              >
                <option value="ALL">All owner groups</option>
                <option value="rival-mco">Rival owner groups</option>
                <option value="same-mco">Same owner group</option>
                <option value="mixed">Mixed / switched</option>
                <option value="independent">Independent teams</option>
              </NativeSelect>

              <NativeSelect
                value={String(filters.minBalls)}
                onChange={(e) =>
                  dispatch({
                    type: "SET_FILTER",
                    patch: { minBalls: Number(e.target.value) },
                  })
                }
                aria-label="Minimum franchise balls"
                wrapperClassName="w-[126px]"
              >
                <option value="1">Min: 1+ balls</option>
                <option value="12">Min: 12+ balls</option>
                <option value="30">Min: 30+ balls</option>
                <option value="60">Min: 60+ balls</option>
                <option value="100">Min: 100+ balls</option>
              </NativeSelect>

              <NativeSelect
                value={filters.sortBy}
                onChange={(e) =>
                  dispatch({
                    type: "SET_FILTER",
                    patch: { sortBy: e.target.value },
                  })
                }
                aria-label="Sort corpus results"
                wrapperClassName="w-[202px]"
              >
                <option value="franchise_balls">Sort: Franchise balls</option>
                <option value="effective_leagues">Sort: Leagues spread</option>
                <option value="role_flips">Sort: 12-month flips</option>
                <option value="intl_gap">Sort: Franchise minus Intl</option>
                <option value="rax_high">Sort: Batter runs vs. avg</option>
                <option value="rax_low">Sort: Bowler tightest control</option>
                <option value="wax_high">Sort: Wickets above avg</option>
              </NativeSelect>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1.5 broadsheet-sm">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[var(--foreground)]">
              <label className="inline-flex min-h-8 items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={filters.flipsOnly}
                  onChange={(e) =>
                    dispatch({
                      type: "SET_FILTER",
                      patch: { flipsOnly: e.target.checked },
                    })
                  }
                  className="h-4 w-4 accent-[var(--primary)]"
                />
                12-month Rival ↔ Teammate flip
              </label>
              <label className="inline-flex min-h-8 items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={filters.franchiseDominatedOnly}
                  onChange={(e) =>
                    dispatch({
                      type: "SET_FILTER",
                      patch: { franchiseDominatedOnly: e.target.checked },
                    })
                  }
                  className="h-4 w-4 accent-[var(--primary)]"
                />
                Franchise &gt; International
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[var(--muted-foreground)] tabular-nums">
              {filters.debouncedQuery.length >= 2 && filters.minBalls > 1 && (
                <span>Search shows 1+ balls ·</span>
              )}
              <span>
                {isLoading
                  ? "Querying corpus…"
                  : activeData
                    ? `${activeData.total.toLocaleString()} matching pairs`
                    : ""}
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="broadsheet-link font-medium cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Live Rebuild / Compact Fallback Status Strip */}
        {fallbackMeta && phase.status !== "error" && (
          <div
            role="status"
            aria-live="polite"
            className="px-4 py-2.5 border-b border-[var(--signal-amber-border)] bg-[var(--signal-amber-surface)] flex flex-wrap items-center justify-between gap-3 broadsheet-sm text-[var(--foreground)] tabular-nums"
          >
            <div className="flex items-start gap-2 min-w-0">
              <Info
                className="h-4 w-4 text-[var(--signal-amber)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                {fallbackMeta.rebuilding ? (
                  <>
                    <strong>Rebuilding full {totalCorpusPairs.toLocaleString()}-pair SQLite index</strong>{" "}
                    ({fallbackMeta.stage}
                    {fallbackMeta.elapsedSec > 0 ? `, ${fallbackMeta.elapsedSec}s elapsed` : ""}).{" "}
                    Showing bundled ledger of {fallbackMeta.fallbackIndexedPairs.toLocaleString()}&nbsp;substantive pairs — full search reconnects automatically.
                  </>
                ) : (
                  <>
                    <strong>Compact ledger active</strong> ({fallbackMeta.fallbackIndexedPairs.toLocaleString()}&nbsp;substantive pairs).{" "}
                    <span className="text-[var(--muted-foreground)]">{fallbackMeta.reason}</span>
                  </>
                )}
              </span>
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

        {/* Results Table driven cleanly by SearchPhase */}
        {phase.status === "error" ? (
          <div className="p-8 text-center space-y-3">
            <p className="broadsheet-body text-[var(--signal-rose)]">{phase.message}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => dispatch({ type: "RETRY" })}
            >
              Try again
            </Button>
          </div>
        ) : phase.status === "empty" ? (
          <div className="p-10 text-center space-y-3">
            <HairlineAccent
              figure="loupe"
              label="No matching cricket matchups found"
              intensity={0.35}
              className="w-[148px]"
            />
            <div>
              <p className="broadsheet-body font-semibold text-[var(--foreground)]">
                No pairs match those filters
              </p>
              <p className="broadsheet-sm text-[var(--muted-foreground)] mt-1">
                Lower the minimum ball threshold or clear the league or search query.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={handleReset} className="mt-1">
              Reset filters
            </Button>
          </div>
        ) : (
          <div
            className={`overflow-x-auto transition-opacity duration-150 ${
              isLoading && activeData ? "opacity-60" : "opacity-100"
            }`}
          >
            <table className="w-full text-left border-collapse broadsheet-sm tabular-nums">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--secondary)]/65 text-[var(--muted-foreground)]">
                  <th className="py-2.5 px-4 font-medium">Batter vs. Bowler</th>
                  <th className="py-2.5 px-3 font-medium text-right">Franchise</th>
                  <th
                    className="py-2.5 px-3 font-medium text-right"
                    title="Combined international balls across Tests, ODIs, and T20Is"
                  >
                    All intl
                  </th>
                  <th className="py-2.5 px-2.5 font-medium text-right">T20I</th>
                  <th className="py-2.5 px-3 font-medium text-right">Franchise share</th>
                  <th
                    className="py-2.5 px-3 font-medium text-right"
                    title="Balanced league count (1.0 = one league; 5.5 = evenly spread across 6 leagues)"
                  >
                    Leagues spread
                  </th>
                  <th className="py-2.5 px-2.5 font-medium text-right">12m flips</th>
                  <th
                    className="py-2.5 px-3 font-medium text-right"
                    title="Runs per 100 balls above or below league and innings-phase average"
                  >
                    Runs vs. avg
                  </th>
                  <th className="py-2.5 px-2.5 font-medium text-right" title="Franchise strike rate">
                    SR
                  </th>
                  <th className="py-2.5 px-2.5 font-medium text-right" title="Franchise dismissals">
                    Wkts
                  </th>
                  <th className="py-2.5 px-4 font-medium">Leagues</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {(activeData?.rows ?? []).map((row) => {
                  const shareClamped = Math.max(0, Math.min(100, row.franchiseSharePct));
                  const raxMagPct = Math.min(50, (Math.abs(row.raxEb) / 40) * 50);
                  return (
                    <tr
                      key={`${row.batterId}|${row.bowlerId}`}
                      onClick={() => onSelectPair(row.batterId, row.bowlerId)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onSelectPair(row.batterId, row.bowlerId);
                        }
                      }}
                      tabIndex={0}
                      role="button"
                      aria-label={`Inspect ${row.batterName} vs ${row.bowlerName}`}
                      className="group hover:bg-[var(--surface-hover)] focus-visible:bg-[var(--surface-hover)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--ring)] transition-colors duration-150 cursor-pointer"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5 font-semibold text-[var(--foreground)]">
                          <span>
                            {row.batterName} vs. {row.bowlerName}
                          </span>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--muted-foreground)] group-hover:text-[var(--primary)]" />
                        </div>
                        <div className="text-[var(--muted-foreground)] broadsheet-caption mt-0.5">
                          {row.batterCountry} / {row.bowlerCountry}
                        </div>
                      </td>

                      <td className="py-3 px-3 text-right font-data font-semibold text-[var(--foreground)] whitespace-nowrap">
                        {row.franchiseBalls}B
                        {row.franchiseSuperOverBalls > 0 && (
                          <span className="text-[var(--muted-foreground)] font-normal">
                            {" "}+{row.franchiseSuperOverBalls} SO
                          </span>
                        )}
                      </td>

                      <td
                        className="py-3 px-3 text-right font-data text-[var(--muted-foreground)] whitespace-nowrap"
                        title={`Test: ${row.intlTestBalls}B, ODI: ${row.intlOdiBalls}B, T20I: ${row.intlT20IBalls}B`}
                      >
                        {row.intlBalls}B
                      </td>

                      <td className="py-3 px-2.5 text-right font-data text-[var(--muted-foreground)] whitespace-nowrap">
                        {row.intlT20IBalls}B
                      </td>

                      <td className="py-3 px-3 text-right font-data whitespace-nowrap">
                        <div className="inline-flex flex-col items-end gap-1">
                          <span
                            className={
                              row.franchiseSharePct > 50
                                ? "font-semibold text-[var(--primary)]"
                                : "text-[var(--muted-foreground)]"
                            }
                          >
                            {row.franchiseSharePct.toFixed(1)}%
                          </span>
                          <div className="w-16 h-1.5 rounded-full bg-[var(--chart-slate-track)] overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${shareClamped}%`,
                                backgroundColor:
                                  row.franchiseSharePct > 50
                                    ? CHART_THEME.emeraldBar
                                    : CHART_THEME.axis,
                              }}
                            />
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 text-right font-data whitespace-nowrap">
                        <span
                          className="font-semibold"
                          style={{ color: effectiveLeagueColor(row.effectiveLeagues) }}
                        >
                          {row.effectiveLeagues.toFixed(2)}
                        </span>
                        <span className="text-[var(--muted-foreground)]">
                          {" "}({row.leaguesCount})
                        </span>
                      </td>

                      <td className="py-3 px-3 text-right font-data whitespace-nowrap">
                        <span
                          className={
                            row.roleFlips12m >= 3
                              ? "font-semibold text-[var(--signal-amber)]"
                              : "text-[var(--muted-foreground)]"
                          }
                        >
                          {row.roleFlips12m}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-right font-data whitespace-nowrap">
                        <div className="inline-flex flex-col items-end gap-1">
                          <span
                            className={
                              row.raxEb >= 5
                                ? "font-semibold text-[var(--primary)]"
                                : row.raxEb <= -5
                                  ? "font-semibold text-[var(--signal-rose)]"
                                  : "text-[var(--foreground)]"
                            }
                          >
                            {formatSigned(row.raxEb, 1)}
                          </span>
                          <div className="relative w-14 h-1.5 rounded-full bg-[var(--secondary)] overflow-hidden">
                            <span
                              className="absolute top-0 bottom-0 left-1/2 w-px bg-[var(--chart-slate-bar)]"
                              aria-hidden="true"
                            />
                            <span
                              className="absolute top-0 bottom-0 rounded-full"
                              style={{
                                left: row.raxEb >= 0 ? "50%" : `${50 - raxMagPct}%`,
                                width: `${Math.max(2, raxMagPct)}%`,
                                backgroundColor:
                                  row.raxEb >= 5
                                    ? CHART_THEME.emerald
                                    : row.raxEb <= -5
                                      ? CHART_THEME.rose
                                      : CHART_THEME.neutral,
                              }}
                              aria-hidden="true"
                            />
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-2.5 text-right font-data text-[var(--foreground)] whitespace-nowrap">
                        {row.rawSr.toFixed(1)}
                      </td>

                      <td className="py-3 px-2.5 text-right font-data text-[var(--muted-foreground)] whitespace-nowrap">
                        {row.franchiseDismissals}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2 text-[var(--muted-foreground)]">
                          {row.leagues.slice(0, 4).map((lg) => (
                            <span key={lg} className="inline-flex items-center gap-1">
                              <span
                                className="w-2 h-2 rounded-[2px] inline-block"
                                style={{ backgroundColor: COMPETITION_COLORS[lg] }}
                              />
                              {lg}
                            </span>
                          ))}
                          {row.leagues.length > 4 && (
                            <span>+{row.leagues.length - 4}</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination footer */}
        {activeData && activeData.total > 0 && phase.status !== "error" && (
          <div className="px-4 py-3 border-t border-[var(--border)] bg-[var(--secondary)]/65 flex items-center justify-between gap-3 broadsheet-sm">
            <span className="text-[var(--muted-foreground)] tabular-nums">
              Page {activeData.page} of {totalPages.toLocaleString()} ({activeData.total.toLocaleString()} rows)
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1 || isLoading}
                onClick={() =>
                  dispatch({ type: "SET_PAGE", page: Math.max(1, page - 1) })
                }
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages || isLoading}
                onClick={() =>
                  dispatch({
                    type: "SET_PAGE",
                    page: Math.min(totalPages, page + 1),
                  })
                }
              >
                Next
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
