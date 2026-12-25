import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { ArrowUpRight, Info } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import {
  fetchCorpusStatus,
  formatNetworkFailure,
  getFallbackPairDossier,
  parseApiJsonResponse,
} from "@/src/lib/fallbackCorpus";
import {
  CHART_FONTS,
  CHART_THEME,
  COMPETITION_COLORS,
  CONGLOMERATE_DISPLAY,
} from "@/src/lib/leagueColors";
import type {
  CompetitionCode,
  ConglomerateClashRow,
  CorpusStatusResponse,
  EraMode,
  MatchReceiptRow,
  PairDossierResponse,
  RoleFlipSpotlight,
  SyndicateGroupMetric,
} from "@/src/types/corpus";

interface SyndicateProofPanelProps {
  syndicateGroups: SyndicateGroupMetric[];
  conglomerateClashes: ConglomerateClashRow[];
  roleFlipSpotlights: RoleFlipSpotlight[];
  permutationTrials: number;
  onSelectPair: (batterId: string, bowlerId: string, eraOverride?: EraMode) => void;
}

interface TimelineStint {
  id: string;
  role: "teammate" | "opponent";
  competition: CompetitionCode;
  batterTeam: string;
  bowlerTeam: string;
  startDate: string;
  endDate: string;
  startTs: number;
  endTs: number;
  midTs: number;
  matches: MatchReceiptRow[];
  totalBalls: number;
  totalRuns: number;
  totalDismissals: number;
}

interface TimelineFlipArc {
  id: string;
  from: TimelineStint;
  to: TimelineStint;
  gapDays: number;
  isWithin12m: boolean;
}

interface TimelineFallbackNotice {
  reason: string;
  rebuilding: boolean;
  stage: string;
  elapsedSec: number;
}

/**
 * Explicit Spotlight Timeline State Machine:
 *   idle ──(SELECT_CACHED)──► ready
 *   idle ──(SELECT_FETCH)───► loading ──(FETCH_OK)──► ready
 *                                │  ▲
 *                         (FETCH_ERR)│(RETRY)
 *                                ▼  │
 *                               error
 */
type TimelineState =
  | { status: "idle" }
  | {
      status: "loading";
      pairKey: string;
      batterId: string;
      bowlerId: string;
      requestSeq: number;
      forceLive: boolean;
      rebuildStatus: CorpusStatusResponse | null;
    }
  | {
      status: "ready";
      pairKey: string;
      batterId: string;
      bowlerId: string;
      receipts: MatchReceiptRow[];
      fallbackNotice: TimelineFallbackNotice | null;
      hoveredStintId: string | null;
      pinnedStintId: string | null;
    }
  | { status: "error"; pairKey: string; batterId: string; bowlerId: string; message: string };

type TimelineAction =
  | { type: "RESET" }
  | {
      type: "SELECT_CACHED";
      pairKey: string;
      batterId: string;
      bowlerId: string;
      receipts: MatchReceiptRow[];
    }
  | { type: "SELECT_FETCH"; pairKey: string; batterId: string; bowlerId: string }
  | {
      type: "FETCH_OK";
      pairKey: string;
      receipts: MatchReceiptRow[];
      fallbackNotice: TimelineFallbackNotice | null;
    }
  | { type: "UPDATE_STATUS"; status: CorpusStatusResponse }
  | { type: "CLEAR_FALLBACK_NOTICE" }
  | { type: "FETCH_ERR"; pairKey: string; message: string }
  | { type: "RETRY" }
  | { type: "HOVER"; stintId: string | null }
  | { type: "TOGGLE_PIN"; stintId: string };

function timelineReducer(state: TimelineState, action: TimelineAction): TimelineState {
  switch (action.type) {
    case "RESET":
      return { status: "idle" };

    case "SELECT_CACHED":
      return {
        status: "ready",
        pairKey: action.pairKey,
        batterId: action.batterId,
        bowlerId: action.bowlerId,
        receipts: action.receipts,
        fallbackNotice: null,
        hoveredStintId: null,
        pinnedStintId: null,
      };

    case "SELECT_FETCH":
      return {
        status: "loading",
        pairKey: action.pairKey,
        batterId: action.batterId,
        bowlerId: action.bowlerId,
        requestSeq: state.status === "loading" ? state.requestSeq + 1 : 1,
        forceLive: false,
        rebuildStatus: null,
      };

    case "FETCH_OK":
      if (state.status !== "loading" || state.pairKey !== action.pairKey) return state;
      return {
        status: "ready",
        pairKey: action.pairKey,
        batterId: state.batterId,
        bowlerId: state.bowlerId,
        receipts: action.receipts,
        fallbackNotice: action.fallbackNotice,
        hoveredStintId: null,
        pinnedStintId: null,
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
      if (state.status !== "loading" || state.pairKey !== action.pairKey) return state;
      return {
        status: "error",
        pairKey: action.pairKey,
        batterId: state.batterId,
        bowlerId: state.bowlerId,
        message: action.message,
      };

    case "RETRY":
      if (state.status !== "error" && state.status !== "ready") return state;
      return {
        status: "loading",
        pairKey: state.pairKey,
        batterId: state.batterId,
        bowlerId: state.bowlerId,
        requestSeq: 1,
        forceLive: true,
        rebuildStatus: null,
      };

    case "HOVER":
      if (state.status !== "ready" || state.hoveredStintId === action.stintId) return state;
      return { ...state, hoveredStintId: action.stintId };

    case "TOGGLE_PIN":
      if (state.status !== "ready") return state;
      return {
        ...state,
        pinnedStintId:
          state.pinnedStintId === action.stintId ? null : action.stintId,
      };
  }
}

interface PermutationDotChartProps {
  title: string;
  subtitle: string;
  rows: {
    key: string;
    label: string;
    observed: number;
    nullMean: number;
    ciLow: number;
    ciHigh: number;
    pValue: number;
    color: string;
  }[];
  domainMax: number;
  ticks: number[];
}

function PermutationDotChart({
  title,
  subtitle,
  rows,
  domainMax,
  ticks,
}: PermutationDotChartProps) {
  const width = 520;
  const padL = 12;
  const padR = 64;
  const plotW = width - padL - padR;
  const rowH = 66;
  const topPad = 14;
  const botPad = 30;
  const height = topPad + rows.length * rowH + botPad;

  const xFor = (pct: number) =>
    padL + (Math.min(domainMax, Math.max(0, pct)) / domainMax) * plotW;

  return (
    <div className="p-6 bg-[var(--card)] flex flex-col">
      <div className="pb-4 border-b border-[var(--border)]">
        <h3 className="broadsheet-subhead text-[var(--foreground)]">
          {title}
        </h3>
        <p className="broadsheet-sm text-[var(--muted-foreground)] mt-1">
          {subtitle}
        </p>
      </div>

      <div className="mt-4 flex-1">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto select-none"
          role="img"
          aria-label={title}
        >
          {/* Vertical calibrated gridlines + bottom percentage ticks */}
          {ticks.map((t) => {
            const x = xFor(t);
            return (
              <g key={`grid-${t}`}>
                <line
                  x1={x}
                  x2={x}
                  y1={topPad}
                  y2={height - botPad}
                  stroke={t === 0 ? CHART_THEME.axis : CHART_THEME.grid}
                  strokeWidth={t === 0 ? 1.2 : 1}
                />
                <text
                  x={x}
                  y={height - 8}
                  textAnchor="middle"
                  fill={CHART_THEME.muted}
                  fontSize="11.5"
                  fontFamily={CHART_FONTS.mono}
                >
                  {t}%
                </text>
              </g>
            );
          })}

          {rows.map((r, idx) => {
            const lift = r.nullMean > 0 ? r.observed / r.nullMean : 1;
            const rowTop = topPad + idx * rowH;
            const trackY = rowTop + 40;
            const xObs = xFor(r.observed);
            const xNull = xFor(r.nullMean);
            const xCiLo = xFor(r.ciLow);
            const xCiHi = xFor(r.ciHigh);

            return (
              <g key={r.key}>
                {/* Row Label + Exact Stat Line */}
                <text
                  x={padL}
                  y={rowTop + 14}
                  fill={CHART_THEME.ink}
                  fontSize="12.5"
                  fontWeight="600"
                  fontFamily={CHART_FONTS.sans}
                >
                  {r.label}
                </text>
                <text
                  x={width - 4}
                  y={rowTop + 14}
                  textAnchor="end"
                  fill={CHART_THEME.muted}
                  fontSize="11.5"
                  fontFamily={CHART_FONTS.mono}
                >
                  <tspan fill={CHART_THEME.ink} fontWeight="600">
                    {r.observed.toFixed(2)}%
                  </tspan>
                  {" vs. "}
                  {r.nullMean.toFixed(2)}% · p=
                  {r.pValue <= 0.001 ? "0.001" : r.pValue.toFixed(3)}
                </text>

                {/* Recessed track rail */}
                <rect
                  x={padL}
                  y={trackY - 8}
                  width={plotW}
                  height={16}
                  rx={3}
                  fill={CHART_THEME.surfaceSubtle}
                  stroke={CHART_THEME.grid}
                  strokeWidth={1}
                />

                {/* 95% Random-Shuffle Interval Band */}
                <rect
                  x={xCiLo}
                  y={trackY - 6}
                  width={Math.max(4, xCiHi - xCiLo)}
                  height={12}
                  rx={1.5}
                  fill={CHART_THEME.ciBand}
                  stroke={CHART_THEME.neutral}
                  strokeWidth={1}
                />

                {/* Random-Shuffle Mean Tick */}
                <line
                  x1={xNull}
                  x2={xNull}
                  y1={trackY - 9}
                  y2={trackY + 9}
                  stroke={CHART_THEME.ciMean}
                  strokeWidth={1.8}
                />

                {/* Lift Stem connecting Random Mean -> Observed Rate */}
                <line
                  x1={xNull}
                  x2={xObs}
                  y1={trackY}
                  y2={trackY}
                  stroke={r.color}
                  strokeWidth={2.5}
                  opacity={0.9}
                />

                {/* Observed Rate Dot */}
                <circle
                  cx={xObs}
                  cy={trackY}
                  r={6.2}
                  fill={r.color}
                  stroke={CHART_THEME.dotStroke}
                  strokeWidth={2}
                />

                {/* Multiplier Callout Right of Track */}
                <text
                  x={width - 4}
                  y={trackY + 4}
                  textAnchor="end"
                  fill={lift >= 1.5 ? r.color : CHART_THEME.muted}
                  fontSize="12.5"
                  fontWeight="600"
                  fontFamily={CHART_FONTS.mono}
                >
                  {lift.toFixed(2)}×
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

/**
 * Aggregates contiguous same-role, same-competition matches within <= 65 days into
 * clean tournament stints so 245-match timelines remain legible and clickable.
 */
function buildTournamentStints(receipts: MatchReceiptRow[]): {
  stints: TimelineStint[];
  flips: TimelineFlipArc[];
  minTs: number;
  maxTs: number;
  leaguesPresent: CompetitionCode[];
  fastestFlipId: string | null;
} {
  if (receipts.length === 0) {
    return {
      stints: [],
      flips: [],
      minTs: 0,
      maxTs: 1,
      leaguesPresent: [],
      fastestFlipId: null,
    };
  }

  const STINT_GAP_MS = 65 * 86_400_000;
  const stints: TimelineStint[] = [];
  const leagueSet = new Set<CompetitionCode>();

  for (let i = 0; i < receipts.length; i++) {
    const r = receipts[i];
    const ts = Date.parse(r.date);
    leagueSet.add(r.competition);
    const last = stints[stints.length - 1];

    const canMerge =
      last &&
      last.role === r.role &&
      last.competition === r.competition &&
      ts - last.endTs <= STINT_GAP_MS;

    if (canMerge) {
      last.endDate = r.date;
      last.endTs = ts;
      last.midTs = (last.startTs + last.endTs) / 2;
      last.matches.push(r);
      last.totalBalls += r.legalBalls;
      last.totalRuns += r.batterRuns;
      last.totalDismissals += r.dismissals;
    } else {
      stints.push({
        id: `${r.matchId}-${i}`,
        role: r.role,
        competition: r.competition,
        batterTeam: r.batterTeam,
        bowlerTeam: r.bowlerTeam,
        startDate: r.date,
        endDate: r.date,
        startTs: ts,
        endTs: ts,
        midTs: ts,
        matches: [r],
        totalBalls: r.legalBalls,
        totalRuns: r.batterRuns,
        totalDismissals: r.dismissals,
      });
    }
  }

  const flips: TimelineFlipArc[] = [];
  let fastestGap = Infinity;
  let fastestFlipId: string | null = null;

  for (let i = 1; i < stints.length; i++) {
    const prev = stints[i - 1];
    const curr = stints[i];
    if (prev.role === curr.role) continue;
    const gapDays = Math.max(
      0,
      Math.round((curr.startTs - prev.endTs) / 86_400_000)
    );
    const id = `flip-${prev.id}-${curr.id}`;
    const isWithin12m = gapDays <= 365;
    if (isWithin12m && gapDays < fastestGap) {
      fastestGap = gapDays;
      fastestFlipId = id;
    }
    flips.push({ id, from: prev, to: curr, gapDays, isWithin12m });
  }

  const rawMin = stints[0].startTs;
  const rawMax = stints[stints.length - 1].endTs;
  const padMs = Math.max(45 * 86_400_000, (rawMax - rawMin) * 0.03);

  return {
    stints,
    flips,
    minTs: rawMin - padMs,
    maxTs: rawMax + padMs,
    leaguesPresent: Array.from(leagueSet),
    fastestFlipId,
  };
}

export function SyndicateProofPanel({
  syndicateGroups,
  conglomerateClashes,
  roleFlipSpotlights,
  permutationTrials,
  onSelectPair,
}: SyndicateProofPanelProps) {
  const [selectedFlipIdx, setSelectedFlipIdx] = useState(0);
  const [timelineState, dispatch] = useReducer(timelineReducer, { status: "idle" });
  const cacheRef = useRef<Map<string, MatchReceiptRow[]>>(new Map());

  const activeSpotlight = roleFlipSpotlights[selectedFlipIdx] ?? roleFlipSpotlights[0];

  useEffect(() => {
    if (!activeSpotlight) {
      dispatch({ type: "RESET" });
      return;
    }
    const pairKey = `${activeSpotlight.batterId}|${activeSpotlight.bowlerId}`;
    const cached = cacheRef.current.get(pairKey);
    if (cached) {
      dispatch({
        type: "SELECT_CACHED",
        pairKey,
        batterId: activeSpotlight.batterId,
        bowlerId: activeSpotlight.bowlerId,
        receipts: cached,
      });
    } else {
      dispatch({
        type: "SELECT_FETCH",
        pairKey,
        batterId: activeSpotlight.batterId,
        bowlerId: activeSpotlight.bowlerId,
      });
    }
  }, [activeSpotlight?.batterId, activeSpotlight?.bowlerId]);

  const loadKey =
    timelineState.status === "loading"
      ? `${timelineState.pairKey}|${timelineState.requestSeq}`
      : null;

  useEffect(() => {
    if (timelineState.status !== "loading") return;
    const { pairKey, batterId, bowlerId, forceLive } = timelineState;
    const controller = new AbortController();

    let cancelled = false;
    let pollTimer: number | null = null;

    const loadTimeline = async () => {
      try {
        const res = await fetch(
          `/api/pairs/${encodeURIComponent(batterId)}/${encodeURIComponent(bowlerId)}`,
          {
            signal: controller.signal,
            cache: forceLive ? "no-store" : "default",
          }
        );
        const json = await parseApiJsonResponse<PairDossierResponse>(
          res,
          "Unable to load match-by-match flip timeline"
        );
        const franchiseOnly = json.receipts
          .filter((r) => r.isFranchise)
          .sort((a, b) => a.date.localeCompare(b.date));
        cacheRef.current.set(pairKey, franchiseOnly);
        if (!cancelled) {
          dispatch({
            type: "FETCH_OK",
            pairKey,
            receipts: franchiseOnly,
            fallbackNotice: null,
          });
        }
      } catch (err) {
        if ((err as Error).name === "AbortError" || cancelled) return;
        const liveErr = formatNetworkFailure(
          err,
          "Unable to load match-by-match flip timeline"
        );

        // Immediately serve bundled match receipts for all spotlight pairs
        try {
          const fallbackDossier = await getFallbackPairDossier(
            batterId,
            bowlerId,
            "2008-2026"
          );
          if (cancelled) return;
          if (fallbackDossier) {
            const franchiseOnly = fallbackDossier.receipts
              .filter((r) => r.isFranchise)
              .sort((a, b) => a.date.localeCompare(b.date));
            const st =
              liveErr.rebuilding !== undefined
                ? null
                : await fetchCorpusStatus(controller.signal);
            if (cancelled) return;
            dispatch({
              type: "FETCH_OK",
              pairKey,
              receipts: franchiseOnly,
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
          // Proceed to rebuild status check or surface exact live error
        }

        const statusNow = await fetchCorpusStatus(controller.signal);
        if (cancelled) return;
        if (statusNow?.rebuilding || liveErr.rebuilding) {
          dispatch({
            type: "UPDATE_STATUS",
            status: statusNow ?? {
              dbReady: false,
              rebuilding: true,
              stage: liveErr.stage ?? "Rebuilding full SQLite index…",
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
                pairKey,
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
          pairKey,
          message: liveErr.message,
        });
      }
    };

    void loadTimeline();

    return () => {
      cancelled = true;
      if (pollTimer !== null) window.clearInterval(pollTimer);
      controller.abort();
    };
  }, [loadKey]);

  const hasFallbackNotice =
    timelineState.status === "ready" && timelineState.fallbackNotice !== null;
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

  const totalTestedPairs = useMemo(
    () => syndicateGroups.reduce((sum, g) => sum + g.pairCount, 0),
    [syndicateGroups]
  );

  const oppRows = useMemo(
    () =>
      syndicateGroups.map((g) => ({
        key: `opp-${g.group}`,
        label: g.label,
        observed: g.observedMultiLeagueRatePct,
        nullMean: g.nullMeanMultiLeagueRatePct,
        ciLow: g.nullCiLowPct,
        ciHigh: g.nullCiHighPct,
        pValue: g.multiLeaguePValue,
        color:
          g.group === "rival-mco"
            ? CHART_THEME.emerald
            : g.group === "same-mco"
              ? CHART_THEME.cobalt
              : CHART_THEME.neutral,
      })),
    [syndicateGroups]
  );

  const cooptRows = useMemo(
    () =>
      syndicateGroups.map((g) => ({
        key: `coopt-${g.group}`,
        label: g.label,
        observed: g.observedTeammateCooptPct,
        nullMean: g.nullMeanTeammateCooptPct,
        ciLow: g.nullCooptCiLowPct,
        ciHigh: g.nullCooptCiHighPct,
        pValue: g.cooptPValue,
        color:
          g.group === "same-mco"
            ? CHART_THEME.emerald
            : g.group === "rival-mco"
              ? CHART_THEME.cobalt
              : CHART_THEME.neutral,
      })),
    [syndicateGroups]
  );

  const maxClashBalls = useMemo(
    () => Math.max(1, ...conglomerateClashes.slice(0, 8).map((c) => c.totalBalls)),
    [conglomerateClashes]
  );

  const readyReceipts =
    timelineState.status === "ready" ? timelineState.receipts : [];

  const timelineData = useMemo(
    () => buildTournamentStints(readyReceipts),
    [readyReceipts]
  );

  const activeStintId =
    timelineState.status === "ready"
      ? timelineState.hoveredStintId ?? timelineState.pinnedStintId
      : null;
  const pinnedStintId =
    timelineState.status === "ready" ? timelineState.pinnedStintId : null;
  const inspectedStint =
    activeStintId !== null
      ? timelineData.stints.find((s) => s.id === activeStintId) ?? null
      : null;

  const stripW = 960;
  const stripH = 228;
  const sPadL = 104;
  const sPadR = 24;
  const sPlotW = stripW - sPadL - sPadR;
  const yTeammate = 64;
  const yOpponent = 152;

  const xForTs = (ts: number) =>
    sPadL +
    ((ts - timelineData.minTs) / Math.max(1, timelineData.maxTs - timelineData.minTs)) *
      sPlotW;

  const yearTicks = useMemo(() => {
    if (timelineData.stints.length === 0) return [];
    const startYr = new Date(timelineData.minTs).getUTCFullYear();
    const endYr = new Date(timelineData.maxTs).getUTCFullYear();
    const yrs: number[] = [];
    const step = endYr - startYr > 10 ? 2 : 1;
    for (let y = startYr; y <= endYr; y += step) yrs.push(y);
    if (yrs[yrs.length - 1] !== endYr) yrs.push(endYr);
    return yrs;
  }, [timelineData]);

  return (
    <div className="divide-y divide-[var(--border)]">
      {/* SECTION 1: 1,000-Trial Stratified Permutation Test */}
      <section className="pt-12 md:pt-14 pb-14 md:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 lg:items-end pb-8">
          <div className="lg:col-span-7">
            <h2 className="broadsheet-tab-title text-[var(--foreground)]">
              Do multi-league ownership groups manufacture rivals or turn them into teammates?
            </h2>
            <p className="broadsheet-body text-[var(--muted-foreground)] mt-3.5 measure-prose tabular-nums">
              Both. Across {totalTestedPairs.toLocaleString()}&nbsp;active player co-appearance pairs (2021–2026) tested against {permutationTrials.toLocaleString()}&nbsp;randomized roster shuffles that hold each player&rsquo;s travel volume constant, rival owner groups (such as Mumbai Indians vs. Knight Riders) double multi-league rematches while same-owner groups more than triple teammate reunions.
            </p>
          </div>
          <div className="lg:col-span-5 flex lg:justify-end">
            <p className="broadsheet-sm text-[var(--muted-foreground)] lg:text-right tabular-nums">
              Fixed cohort (2021–2026 permutation test)
              <span className="block text-[var(--foreground)]/80 mt-0.5">
                {permutationTrials.toLocaleString()}&nbsp;stratified roster shuffles
              </span>
            </p>
          </div>
        </div>

        {/* Shared Calibration Legend */}
        <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2 broadsheet-caption text-[var(--muted-foreground)]">
          <span className="inline-flex items-center gap-2">
            <span className="inline-block h-3 w-5 rounded-[2px] bg-[var(--chart-ci-band)] border border-[var(--chart-neutral)]" />
            95% random-roster shuffle band
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="inline-block h-3.5 w-0.5 bg-[var(--chart-ci-mean)]" />
            Random-shuffle mean
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="inline-block h-3 w-3 rounded-full bg-[var(--chart-emerald)] border border-[var(--chart-dot-stroke)]" />
            Observed rate (connected by lift stem · right column shows multiplier vs. random)
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-px bg-[var(--border)] border border-[var(--border)] rounded-md overflow-hidden">
          <PermutationDotChart
            title="Met as opponents across 2+ leagues (≥12 balls)"
            subtitle="Scale: 0% to 20% · Rival owners double multi-league rematches"
            rows={oppRows}
            domainMax={20}
            ticks={[0, 5, 10, 15, 20]}
          />

          <PermutationDotChart
            title="Shared a dressing room across 2+ leagues (or flipped ≤12m)"
            subtitle="Scale: 0% to 35% (wider axis) · Same-owner reunions hit 3.62× random chance"
            rows={cooptRows}
            domainMax={35}
            ticks={[0, 10, 20, 30, 35]}
          />
        </div>

        {/* Top Ownership Group Proxy Clashes */}
        <div className="mt-6 border border-[var(--border)] bg-[var(--card)] rounded-md overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--border)] bg-[var(--secondary)] flex flex-wrap items-center justify-between gap-3">
            <span className="broadsheet-sm font-semibold text-[var(--foreground)]">
              Largest cross-league franchise owner clashes (2008–2026)
            </span>
            <span className="broadsheet-sm text-[var(--muted-foreground)]">
              Click any headline pair to open its 2008–2026 match-by-match receipt
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse broadsheet-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--secondary)]/55 text-[var(--muted-foreground)]">
                  <th className="py-2.5 px-5 font-medium">Owner group clash</th>
                  <th className="py-2.5 px-4 font-medium">Leagues spanned</th>
                  <th className="py-2.5 px-4 font-medium text-right">Deliveries</th>
                  <th className="py-2.5 px-4 font-medium text-right">Pairs</th>
                  <th className="py-2.5 px-5 font-medium">Top individual duel</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {conglomerateClashes.slice(0, 8).map((row) => {
                  const pct = Math.max(4, (row.totalBalls / maxClashBalls) * 100);
                  return (
                    <tr
                      key={`${row.groupA}-${row.groupB}`}
                      className="hover:bg-[var(--surface-hover)]/75 transition-colors duration-150"
                    >
                      <td className="py-3 px-5 font-semibold text-[var(--foreground)] whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-xs inline-block"
                            style={{ backgroundColor: CONGLOMERATE_DISPLAY[row.groupA].color }}
                          />
                          {row.labelA}
                        </span>
                        <span className="mx-2 font-normal text-[var(--muted-foreground)]">vs.</span>
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-xs inline-block"
                            style={{ backgroundColor: CONGLOMERATE_DISPLAY[row.groupB].color }}
                          />
                          {row.labelB}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[var(--muted-foreground)] whitespace-nowrap">
                        {row.leaguesSpanned.join(" · ")}
                      </td>
                      <td className="py-3 px-4 text-right font-data text-[var(--foreground)] whitespace-nowrap">
                        <div className="inline-flex flex-col items-end gap-1">
                          <span className="font-semibold">
                            {row.totalBalls.toLocaleString()}
                          </span>
                          <div className="w-20 h-1.5 rounded-full bg-[var(--secondary)] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[var(--primary-fill)]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-data text-[var(--muted-foreground)]">
                        {row.distinctPairs.toLocaleString()}
                      </td>
                      <td className="py-3 px-5">
                        <button
                          type="button"
                          onClick={() =>
                            onSelectPair(
                              row.topPairBatterId,
                              row.topPairBowlerId,
                              "2008-2026"
                            )
                          }
                          className="inline-flex items-center gap-1 font-medium broadsheet-link cursor-pointer whitespace-nowrap"
                        >
                          {row.topPairLabel}
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* SECTION 2: De-cluttered Tournament-Stint Rival <-> Teammate Timeline */}
      <section className="py-14 md:py-16">
        <div className="max-w-2xl pb-6">
          <h2 className="broadsheet-heading text-[var(--foreground)]">
            Rivals in April, teammates in September: exact match-by-match flips
          </h2>
          <p className="broadsheet-body text-[var(--muted-foreground)] measure-prose mt-2">
            Built directly from Cricsheet playing-XI records across all 11&nbsp;leagues. Contiguous matches in the same league are grouped into tournament stints (badges show match counts) so dense careers stay legible; curved amber arcs mark role flips inside 12&nbsp;months.
          </p>
        </div>

        <div
          role="radiogroup"
          aria-label="Select a rival-to-teammate spotlight pair"
          onKeyDown={(e) => {
            const count = Math.min(8, roleFlipSpotlights.length);
            if (count === 0) return;
            if (e.key === "ArrowRight" || e.key === "ArrowDown") {
              e.preventDefault();
              setSelectedFlipIdx((selectedFlipIdx + 1) % count);
            } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
              e.preventDefault();
              setSelectedFlipIdx((selectedFlipIdx - 1 + count) % count);
            } else if (e.key === "Home") {
              e.preventDefault();
              setSelectedFlipIdx(0);
            } else if (e.key === "End") {
              e.preventDefault();
              setSelectedFlipIdx(count - 1);
            }
          }}
          className="flex flex-wrap gap-2 pb-5"
        >
          {roleFlipSpotlights.slice(0, 8).map((item, idx) => {
            const isSelected = idx === selectedFlipIdx;
            return (
              <button
                key={`${item.batterId}|${item.bowlerId}`}
                type="button"
                role="radio"
                aria-checked={isSelected}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setSelectedFlipIdx(idx)}
                className={`relative min-h-10 px-3.5 py-2 rounded-md border broadsheet-sm transition-[background-color,color,border-color,transform] duration-150 ease-[var(--ease-out-quint)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] cursor-pointer whitespace-nowrap tabular-nums ${
                  isSelected
                    ? "bg-[var(--surface-hover)] text-[var(--foreground)] border-[var(--border-active)] font-semibold"
                    : "bg-[var(--card)] text-[var(--muted-foreground)] border-[var(--border)] hover:bg-[var(--surface-hover)]/65 hover:border-[var(--border-hover)] hover:text-[var(--foreground)]"
                }`}
              >
                {item.batterName} vs. {item.bowlerName}{" "}
                <span className="text-[var(--muted-foreground)] font-normal">
                  ({item.roleFlips12m})
                </span>
                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 left-3 right-3 h-[2px] bg-[var(--primary)]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {activeSpotlight && (
          <div className="border border-[var(--border)] bg-[var(--card)] rounded-md overflow-hidden">
            {/* Header Summary & Dynamic League Legend */}
            <div className="px-5 py-3.5 border-b border-[var(--border)] bg-[var(--secondary)] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 broadsheet-sm tabular-nums">
                  <span className="font-semibold text-[var(--foreground)]">
                    {activeSpotlight.batterName} ({activeSpotlight.batterCountry}) vs.{" "}
                    {activeSpotlight.bowlerName} ({activeSpotlight.bowlerCountry})
                  </span>
                  <span className="text-[var(--muted-foreground)]">
                    {activeSpotlight.roleFlips12m} flips inside 12 months
                    {activeSpotlight.shortestFlipDays !== null
                      ? ` (fastest turnaround: ${activeSpotlight.shortestFlipDays} days)`
                      : ""}
                  </span>
                  <span className="text-[var(--muted-foreground)]">
                    {activeSpotlight.teammateMatches} teammate / {activeSpotlight.opponentMatches} opponent matches, {activeSpotlight.franchiseBalls}B faced
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onSelectPair(
                      activeSpotlight.batterId,
                      activeSpotlight.bowlerId,
                      "2008-2026"
                    )
                  }
                  className="inline-flex items-center gap-1 broadsheet-sm font-semibold broadsheet-link whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Open receipt
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {timelineData.leaguesPresent.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 broadsheet-caption text-[var(--muted-foreground)] pt-1 border-t border-[var(--border)]/70">
                  <span className="font-medium text-[var(--foreground)]">
                    Stint colors (by league):
                  </span>
                  {timelineData.leaguesPresent.map((lg) => (
                    <span key={lg} className="inline-flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-[2px] inline-block"
                        style={{
                          backgroundColor: COMPETITION_COLORS[lg] ?? CHART_THEME.ink,
                        }}
                      />
                      {lg}
                    </span>
                  ))}
                  <span className="inline-flex items-center gap-1.5 ml-auto">
                    <span className="w-4 h-0.5 bg-[var(--chart-amber)] inline-block" />
                    ≤12m role flip arc
                  </span>
                </div>
              )}
            </div>

            {timelineState.status === "ready" && timelineState.fallbackNotice && (
              <div
                role="status"
                aria-live="polite"
                className="px-5 py-2 border-b border-[var(--signal-amber-border)] bg-[var(--signal-amber-surface)] flex flex-wrap items-center justify-between gap-2 broadsheet-caption text-[var(--foreground)] tabular-nums"
              >
                <span className="inline-flex items-center gap-2">
                  <Info
                    className="h-3.5 w-3.5 text-[var(--signal-amber)] shrink-0"
                    aria-hidden="true"
                  />
                  {timelineState.fallbackNotice.rebuilding ? (
                    <>
                      Showing bundled Cricsheet match receipts while full SQLite index rebuilds (
                      {timelineState.fallbackNotice.stage}
                      {timelineState.fallbackNotice.elapsedSec > 0
                        ? `, ${timelineState.fallbackNotice.elapsedSec}s`
                        : ""}
                      ).
                    </>
                  ) : (
                    <>
                      Showing bundled Cricsheet match receipts ({timelineState.fallbackNotice.reason}).
                    </>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => dispatch({ type: "RETRY" })}
                  className="broadsheet-link font-medium cursor-pointer"
                >
                  Retry live
                </button>
              </div>
            )}

            <div className="px-4 pt-3 pb-2 overflow-x-auto min-h-[228px] flex items-center justify-center">
              {timelineState.status === "loading" || timelineState.status === "idle" ? (
                <div className="w-full max-w-xl py-8 space-y-3 text-center">
                  <div className="h-2 w-full rounded-full bg-[var(--secondary)] loading-shimmer" />
                  <div className="h-2 w-4/5 mx-auto rounded-full bg-[var(--secondary)] loading-shimmer" />
                  <p className="broadsheet-sm text-[var(--muted-foreground)] pt-1 tabular-nums">
                    {timelineState.status === "loading" &&
                    timelineState.rebuildStatus?.rebuilding
                      ? `Rebuilding Cricsheet index (${timelineState.rebuildStatus.stage}, ${timelineState.rebuildStatus.elapsedSec}s elapsed)…`
                      : "Loading match-by-match playing-XI timeline…"}
                  </p>
                </div>
              ) : timelineState.status === "error" ? (
                <div className="py-8 text-center space-y-3">
                  <p className="broadsheet-sm text-[var(--signal-rose)]">
                    {timelineState.message}
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => dispatch({ type: "RETRY" })}
                  >
                    Try again
                  </Button>
                </div>
              ) : (
                <svg
                  viewBox={`0 0 ${stripW} ${stripH}`}
                  className="w-full min-w-[680px] h-auto select-none"
                  role="img"
                  aria-label={`Aggregated tournament-stint teammate versus opponent timeline for ${activeSpotlight.batterName} and ${activeSpotlight.bowlerName}`}
                >
                  {/* Vertical Year Gridlines */}
                  {yearTicks.map((yr) => {
                    const ts = Date.UTC(yr, 0, 1);
                    const x = Math.max(sPadL, Math.min(stripW - sPadR, xForTs(ts)));
                    return (
                      <g key={`yr-${yr}`}>
                        <line
                          x1={x}
                          x2={x}
                          y1={24}
                          y2={stripH - 30}
                          stroke={CHART_THEME.grid}
                          strokeWidth={1}
                        />
                        <text
                          x={x}
                          y={stripH - 12}
                          textAnchor="middle"
                          fill={CHART_THEME.muted}
                          fontSize="11.5"
                          fontFamily={CHART_FONTS.mono}
                        >
                          {yr}
                        </text>
                      </g>
                    );
                  })}

                  {/* Rail Labels */}
                  <text
                    x={12}
                    y={yTeammate - 4}
                    fill={CHART_THEME.emerald}
                    fontSize="11.5"
                    fontWeight="600"
                    letterSpacing="0.06em"
                    fontFamily={CHART_FONTS.sans}
                  >
                    TEAMMATES
                  </text>
                  <text
                    x={12}
                    y={yTeammate + 11}
                    fill={CHART_THEME.muted}
                    fontSize="11"
                    fontFamily={CHART_FONTS.mono}
                  >
                    {activeSpotlight.teammateMatches} matches
                  </text>

                  <text
                    x={12}
                    y={yOpponent - 4}
                    fill={CHART_THEME.ink}
                    fontSize="11.5"
                    fontWeight="600"
                    letterSpacing="0.06em"
                    fontFamily={CHART_FONTS.sans}
                  >
                    OPPONENTS
                  </text>
                  <text
                    x={12}
                    y={yOpponent + 11}
                    fill={CHART_THEME.muted}
                    fontSize="11"
                    fontFamily={CHART_FONTS.mono}
                  >
                    {activeSpotlight.opponentMatches} matches
                  </text>

                  {/* Horizontal Rails */}
                  <line
                    x1={sPadL}
                    x2={stripW - sPadR}
                    y1={yTeammate}
                    y2={yTeammate}
                    stroke={CHART_THEME.emeraldRail}
                    strokeWidth={2}
                  />
                  <line
                    x1={sPadL}
                    x2={stripW - sPadR}
                    y1={yOpponent}
                    y2={yOpponent}
                    stroke={CHART_THEME.opponentRail}
                    strokeWidth={2}
                  />

                  {/* Curved Flip Arcs between opposite-role stints */}
                  {timelineData.flips.map((flip) => {
                    const x1 = xForTs(flip.from.endTs);
                    const y1 = flip.from.role === "teammate" ? yTeammate : yOpponent;
                    const x2 = xForTs(flip.to.startTs);
                    const y2 = flip.to.role === "teammate" ? yTeammate : yOpponent;
                    const cx = (x1 + x2) / 2;
                    const cy = (y1 + y2) / 2;
                    const d = `M ${x1.toFixed(1)} ${y1} C ${cx.toFixed(1)} ${y1}, ${cx.toFixed(1)} ${y2}, ${x2.toFixed(1)} ${y2}`;
                    const isFastest = flip.id === timelineData.fastestFlipId;

                    return (
                      <g key={flip.id}>
                        <path
                          d={d}
                          fill="none"
                          stroke={
                            flip.isWithin12m
                              ? CHART_THEME.amber
                              : CHART_THEME.connectorMuted
                          }
                          strokeWidth={isFastest ? 2.4 : flip.isWithin12m ? 1.7 : 1}
                          strokeDasharray={flip.isWithin12m ? undefined : "3 3"}
                          opacity={isFastest ? 1 : flip.isWithin12m ? 0.85 : 0.45}
                        />
                        {isFastest && (
                          <g>
                            <rect
                              x={cx - 26}
                              y={cy - 9}
                              width={52}
                              height={18}
                              rx={3}
                              fill={CHART_THEME.amberBadgeBg}
                              stroke={CHART_THEME.amber}
                              strokeWidth={1}
                            />
                            <text
                              x={cx}
                              y={cy + 3.5}
                              textAnchor="middle"
                              fill={CHART_THEME.amber}
                              fontSize="11"
                              fontWeight="600"
                              fontFamily={CHART_FONTS.mono}
                            >
                              {flip.gapDays}d flip
                            </text>
                          </g>
                        )}
                      </g>
                    );
                  })}

                  {/* De-cluttered Tournament Stint Capsules */}
                  {timelineData.stints.map((stint) => {
                    const x1 = xForTs(stint.startTs);
                    const x2 = xForTs(stint.endTs);
                    const count = stint.matches.length;
                    const rawW = x2 - x1;
                    const w = Math.max(count >= 10 ? 22 : count >= 2 ? 17 : 12, rawW);
                    const cx = (x1 + x2) / 2;
                    const h = count >= 8 ? 22 : count >= 2 ? 18 : 13;
                    const cy = stint.role === "teammate" ? yTeammate : yOpponent;
                    const isActive = activeStintId === stint.id;
                    const isPinned = pinnedStintId === stint.id;
                    const leagueColor =
                      COMPETITION_COLORS[stint.competition] ?? CHART_THEME.ink;

                    return (
                      <g
                        key={stint.id}
                        className="cursor-pointer"
                        onMouseEnter={() =>
                          dispatch({ type: "HOVER", stintId: stint.id })
                        }
                        onMouseLeave={() => dispatch({ type: "HOVER", stintId: null })}
                        onClick={() =>
                          dispatch({ type: "TOGGLE_PIN", stintId: stint.id })
                        }
                      >
                        {/* Generous invisible hit box for easy hovering & clicking */}
                        <rect
                          x={cx - Math.max(w / 2, 12)}
                          y={cy - 18}
                          width={Math.max(w, 24)}
                          height={36}
                          fill="transparent"
                        />

                        <rect
                          x={cx - w / 2}
                          y={cy - h / 2}
                          width={w}
                          height={h}
                          rx={h / 2}
                          fill={leagueColor}
                          fillOpacity={
                            stint.role === "teammate"
                              ? isActive
                                ? 1
                                : 0.88
                              : isActive
                                ? 1
                                : 0.9
                          }
                          stroke={
                            isPinned
                              ? CHART_THEME.amber
                              : isActive
                                ? CHART_THEME.dotStrokeHover
                                : CHART_THEME.dotStroke
                          }
                          strokeWidth={isPinned ? 2.4 : isActive ? 2 : 1.4}
                        />

                        {count >= 2 && (
                          <text
                            x={cx}
                            y={cy + 3.5}
                            textAnchor="middle"
                            fill={CHART_THEME.dotStroke}
                            fontSize="11"
                            fontWeight="600"
                            fontFamily={CHART_FONTS.mono}
                            pointerEvents="none"
                          >
                            {count}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
              )}
            </div>

            {/* Bottom Stint Inspector (hover to preview, click to pin) */}
            <div className="px-5 py-3 border-t border-[var(--border)] bg-[var(--secondary)]/65 broadsheet-sm tabular-nums min-h-[48px] flex flex-wrap items-center justify-between gap-3">
              {inspectedStint ? (
                <>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[var(--foreground)]">
                    <strong className="font-data">
                      {inspectedStint.startDate === inspectedStint.endDate
                        ? inspectedStint.startDate
                        : `${inspectedStint.startDate} → ${inspectedStint.endDate}`}
                    </strong>
                    <span
                      className="font-semibold"
                      style={{
                        color:
                          COMPETITION_COLORS[inspectedStint.competition] ??
                          CHART_THEME.ink,
                      }}
                    >
                      {inspectedStint.competition}
                    </span>
                    {inspectedStint.role === "teammate" ? (
                      <span className="text-[var(--primary)] font-semibold">
                        Teammates for {inspectedStint.batterTeam} (
                        {inspectedStint.matches.length}{" "}
                        {inspectedStint.matches.length === 1 ? "match" : "matches"})
                      </span>
                    ) : (
                      <span>
                        {inspectedStint.batterTeam} vs. {inspectedStint.bowlerTeam} (
                        {inspectedStint.matches.length}{" "}
                        {inspectedStint.matches.length === 1 ? "match" : "matches"}
                        {inspectedStint.totalBalls > 0
                          ? `, ${inspectedStint.totalBalls}B, ${inspectedStint.totalRuns}R, ${inspectedStint.totalDismissals}W`
                          : ""}
                        )
                      </span>
                    )}
                    <span className="text-[var(--muted-foreground)] font-data">
                      Match&nbsp;#{inspectedStint.matches[0].matchId}
                      {inspectedStint.matches.length > 1
                        ? ` (+${inspectedStint.matches.length - 1} more)`
                        : ""}
                    </span>
                  </div>
                  {pinnedStintId === inspectedStint.id && (
                    <button
                      type="button"
                      onClick={() =>
                        dispatch({ type: "TOGGLE_PIN", stintId: inspectedStint.id })
                      }
                      className="broadsheet-caption broadsheet-link cursor-pointer shrink-0"
                    >
                      Unpin stint
                    </button>
                  )}
                </>
              ) : (
                <span className="text-[var(--muted-foreground)]">
                  Hover any tournament stint to inspect exact dates, league, jersey swap, and delivery tally, or click a stint to pin it. Curved amber arcs mark role flips inside 12&nbsp;months.
                </span>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
