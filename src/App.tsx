import { useEffect, useReducer, useRef, useState } from "react";
import { ArrowUpRight, Moon, Sun } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { FloodlitCover } from "@/src/components/FloodlitCover";
import { CrossoverScatterCanvas } from "@/src/components/CrossoverScatterCanvas";
import { CooldownCollapseChart } from "@/src/components/CooldownCollapseChart";
import { FamiliarityForestChart } from "@/src/components/FamiliarityForestChart";
import { SyndicateProofPanel } from "@/src/components/SyndicateProofPanel";
import { CorpusExplorer } from "@/src/components/CorpusExplorer";
import { MatchupAuditSheet } from "@/src/components/MatchupAuditSheet";
import { AuditProofsSheet } from "@/src/components/AuditProofsSheet";
import { HairlineAccent } from "@/src/components/HairlineAccent";
import { formatEraLabel } from "@/src/lib/leagueColors";
import { useTheme } from "@/src/lib/theme";
import type {
  EraMode,
  OverviewPayload,
  ScopeMode,
} from "@/src/types/corpus";

type AppTab = "proof" | "rivals" | "lookup";

const NAV_TABS: { id: AppTab; label: string }[] = [
  { id: "proof", label: "The Proof" },
  { id: "rivals", label: "Rivals and Teammates" },
  { id: "lookup", label: "Matchup Lookup" },
];

function readTabFromHash(): AppTab {
  if (typeof window === "undefined") return "proof";
  const raw = window.location.hash.replace(/^#/, "").trim().toLowerCase();
  if (raw === "rivals" || raw === "lookup" || raw === "proof") return raw;
  return "proof";
}

/**
 * Explicit Overview Fetch State Machine:
 *   loading ──(FETCH_OK)──► ready
 *      ▲  │
 * (RETRY) (FETCH_ERR)
 *      │  ▼
 *     error
 */
type OverviewState =
  | { status: "loading"; requestSeq: number; isManualRetry: boolean }
  | { status: "ready"; data: OverviewPayload }
  | { status: "error"; message: string; lastSeq: number };

type OverviewAction =
  | { type: "FETCH_OK"; data: OverviewPayload }
  | { type: "FETCH_ERR"; message: string }
  | { type: "RETRY" };

function overviewReducer(state: OverviewState, action: OverviewAction): OverviewState {
  switch (action.type) {
    case "FETCH_OK":
      return { status: "ready", data: action.data };
    case "FETCH_ERR":
      return {
        status: "error",
        message: action.message,
        lastSeq: state.status === "loading" ? state.requestSeq : state.status === "error" ? state.lastSeq : 1,
      };
    case "RETRY":
      return {
        status: "loading",
        requestSeq:
          state.status === "loading"
            ? state.requestSeq + 1
            : state.status === "error"
              ? state.lastSeq + 1
              : 1,
        isManualRetry: true,
      };
  }
}

function isValidOverviewPayload(value: unknown): value is OverviewPayload {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<OverviewPayload>;
  return Boolean(
    candidate.headlineStats &&
      candidate.headlineStats.recent &&
      candidate.headlineStats.allTime &&
      candidate.audit &&
      Array.isArray(candidate.cooldownTimeline)
  );
}

async function fetchOverviewJson(
  url: string,
  signal: AbortSignal,
  bypassCache: boolean
): Promise<OverviewPayload> {
  const res = await fetch(url, {
    signal,
    cache: bypassCache ? "no-store" : "default",
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    throw new Error(`${url} returned HTTP ${res.status}`);
  }
  const contentType = res.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    throw new Error(`${url} returned non-JSON content`);
  }
  const parsed: unknown = await res.json();
  if (!isValidOverviewPayload(parsed)) {
    throw new Error(`${url} returned an incomplete overview payload`);
  }
  return parsed;
}

/**
 * Explicit Mutually Exclusive Drawer State Machine:
 * Guarantees Audit & Proofs and Matchup Audit can never open simultaneously.
 */
type DrawerState =
  | { kind: "closed" }
  | { kind: "audit" }
  | { kind: "matchup"; batterId: string; bowlerId: string; eraOverride?: EraMode };

type DrawerAction =
  | { type: "CLOSE" }
  | { type: "OPEN_AUDIT" }
  | { type: "OPEN_MATCHUP"; batterId: string; bowlerId: string; eraOverride?: EraMode };

function drawerReducer(_state: DrawerState, action: DrawerAction): DrawerState {
  switch (action.type) {
    case "CLOSE":
      return { kind: "closed" };
    case "OPEN_AUDIT":
      return { kind: "audit" };
    case "OPEN_MATCHUP":
      return {
        kind: "matchup",
        batterId: action.batterId,
        bowlerId: action.bowlerId,
        eraOverride: action.eraOverride,
      };
  }
}

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<AppTab>(() => readTabFromHash());
  const [era, setEra] = useState<EraMode>("2021-2026");
  const [scope, setScope] = useState<ScopeMode>("cross-national");
  const [overviewState, dispatchOverview] = useReducer(overviewReducer, {
    status: "loading",
    requestSeq: 1,
    isManualRetry: false,
  });
  const [drawer, dispatchDrawer] = useReducer(drawerReducer, { kind: "closed" });
  const [isScrolled, setIsScrolled] = useState(false);
  const liveLabRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onHashChange = () => {
      const next = readTabFromHash();
      setActiveTab((prev) => (prev === next ? prev : next));
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const labTop = liveLabRef.current?.getBoundingClientRect().top ?? 0;
      const next = labTop <= 4;
      setIsScrolled((prev) => (prev === next ? prev : next));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const overviewLoadSeq =
    overviewState.status === "loading" ? overviewState.requestSeq : null;
  const overviewManualRetry =
    overviewState.status === "loading" ? overviewState.isManualRetry : false;

  useEffect(() => {
    if (overviewLoadSeq === null) return;
    const controller = new AbortController();
    let cancelled = false;

    const loadWithFallback = async () => {
      let lastReason = "Unable to reach the corpus endpoint.";
      try {
        const data = await fetchOverviewJson(
          "/api/overview",
          controller.signal,
          overviewManualRetry
        );
        if (!cancelled) dispatchOverview({ type: "FETCH_OK", data });
        return;
      } catch (err) {
        if ((err as Error).name === "AbortError" || cancelled) return;
        lastReason = err instanceof Error ? err.message : lastReason;
      }

      // One brief uncached retry for transient cold-start or proxy hiccups
      await new Promise((resolve) => setTimeout(resolve, 400));
      if (cancelled || controller.signal.aborted) return;

      try {
        const data = await fetchOverviewJson("/api/overview", controller.signal, true);
        if (!cancelled) dispatchOverview({ type: "FETCH_OK", data });
        return;
      } catch (err) {
        if ((err as Error).name === "AbortError" || cancelled) return;
        lastReason = err instanceof Error ? err.message : lastReason;
      }

      // Static fallback snapshot bundled in public/overview.json
      try {
        const fallback = await fetchOverviewJson("/overview.json", controller.signal, true);
        if (!cancelled) dispatchOverview({ type: "FETCH_OK", data: fallback });
        return;
      } catch (err) {
        if ((err as Error).name === "AbortError" || cancelled) return;
        const fallbackReason = err instanceof Error ? err.message : "static fallback unavailable";
        if (!cancelled) {
          dispatchOverview({
            type: "FETCH_ERR",
            message: `Unable to load the Cricsheet corpus overview (${lastReason}; fallback: ${fallbackReason}).`,
          });
        }
      }
    };

    void loadWithFallback();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [overviewLoadSeq, overviewManualRetry]);

  const overview = overviewState.status === "ready" ? overviewState.data : null;

  const scrollToLiveLab = () => {
    if (liveLabRef.current) {
      liveLabRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const syncTabHash = (nextTab: AppTab) => {
    if (typeof window === "undefined") return;
    const nextHash = `#${nextTab}`;
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, "", nextHash);
    }
  };

  const jumpToLookup = () => {
    setActiveTab("lookup");
    syncTabHash("lookup");
    if (liveLabRef.current) {
      liveLabRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleReplayIntro = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleTabChange = (nextTab: AppTab) => {
    setActiveTab(nextTab);
    syncTabHash(nextTab);
    if (liveLabRef.current) {
      const labTop = liveLabRef.current.getBoundingClientRect().top;
      if (labTop < -24) {
        liveLabRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  };

  const handleSelectPair = (
    batterId: string,
    bowlerId: string,
    eraOverride?: EraMode
  ) => {
    dispatchDrawer({ type: "OPEN_MATCHUP", batterId, bowlerId, eraOverride });
  };

  const headline = overview
    ? era === "2021-2026"
      ? overview.headlineStats.recent
      : overview.headlineStats.allTime
    : null;

  const familiarity = overview
    ? era === "2021-2026"
      ? overview.familiarityRecent
      : overview.familiarityAllTime
    : null;

  const rematches2011 =
    overview?.cooldownTimeline.find((pt) => pt.year === 2011)?.crossLeagueRematches ?? 21;
  const rematches2025 =
    overview?.cooldownTimeline.find((pt) => pt.year === 2025)?.crossLeagueRematches ?? 1830;
  const rematchSurgeMultiplier =
    rematches2011 > 0 ? Math.round(rematches2025 / rematches2011) : 87;

  const controlsBar = (
    <div className="flex flex-wrap items-center gap-2.5 lg:justify-end">
      <Tabs
        value={era}
        onValueChange={(v) => setEra(v as EraMode)}
        semantics="radio"
      >
        <TabsList aria-label="Switch historical era">
          <TabsTrigger value="2021-2026">Modern (2021–26)</TabsTrigger>
          <TabsTrigger value="2008-2026">All-Time (2008–26)</TabsTrigger>
        </TabsList>
      </Tabs>
      {(activeTab === "proof" || activeTab === "lookup") && (
        <Tabs
          value={scope}
          onValueChange={(v) => setScope(v as ScopeMode)}
          semantics="radio"
        >
          <TabsList aria-label="Switch nationality scope">
            <TabsTrigger value="cross-national">Cross-national</TabsTrigger>
            <TabsTrigger value="all">All pairs</TabsTrigger>
          </TabsList>
        </Tabs>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] flex flex-col">
      {/* 1-screen 100dvh 3-plane photographic 2.5D floodlit stadium cover */}
      <FloodlitCover
        overview={overview}
        onReadProof={scrollToLiveLab}
        onLookupRivalry={jumpToLookup}
      />

      {/* Simplified 3-tab Cricsheet broadsheet workspace */}
      <div
        id="live-lab"
        ref={liveLabRef}
        className="relative z-40 min-h-screen bg-[var(--background)] flex flex-col border-t border-[var(--border)]"
      >
        {/* Strict 3-zone broadsheet masthead + compact sticky mobile tab rail (<=15% mobile height) */}
        <header
          className={`sticky top-0 z-40 transition-[background-color,border-color] duration-150 ${
            isScrolled
              ? "bg-[var(--background)]/92 backdrop-blur-md border-b border-[var(--border)]"
              : "bg-[var(--background)] border-b border-[var(--border)]"
          }`}
        >
          <div className="mx-auto max-w-[1240px] px-5 sm:px-8 lg:px-10 h-14 md:h-16 flex items-center justify-between gap-8">
            <button
              type="button"
              onClick={handleReplayIntro}
              className="broadsheet-wordmark text-[var(--foreground)] whitespace-nowrap shrink-0 cursor-pointer"
              title="Return to opening cover"
            >
              Franchise Circuit
            </button>

            <Tabs
              value={activeTab}
              onValueChange={(v) => handleTabChange(v as AppTab)}
              variant="underline"
              semantics="tabs"
              className="hidden md:flex h-full items-stretch"
            >
              <TabsList
                aria-label="Primary sections"
                className="h-full"
              >
                {NAV_TABS.map((tab) => (
                  <TabsTrigger
                    key={tab.id}
                    value={tab.id}
                    id={`tab-${tab.id}`}
                    panelId={`panel-${tab.id}`}
                  >
                    {tab.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={toggleTheme}
                aria-label={
                  theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
                }
                aria-pressed={theme === "dark"}
                title={
                  theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
                }
                className="px-2.5"
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4 text-[var(--foreground)]" aria-hidden="true" />
                )}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => dispatchDrawer({ type: "OPEN_AUDIT" })}
                disabled={!overview}
              >
                Audit and proofs
              </Button>
            </div>
          </div>

          {/* Compact mobile tab strip anchored with header (56px + 44px = 100px <= 15% mobile height) */}
          <div className="md:hidden border-t border-[var(--border)] bg-[var(--card)]/95">
            <Tabs
              value={activeTab}
              onValueChange={(v) => handleTabChange(v as AppTab)}
              variant="underline"
              semantics="tabs"
              className="mx-auto max-w-[1240px] px-5 sm:px-8"
            >
              <TabsList aria-label="Primary sections (mobile)" className="w-full">
                {NAV_TABS.map((tab) => (
                  <TabsTrigger
                    key={tab.id}
                    value={tab.id}
                    id={`mobile-tab-${tab.id}`}
                    panelId={`panel-${tab.id}`}
                  >
                    {tab.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>
        </header>

        {/* Main broadsheet canvas */}
        <main className="mx-auto w-full max-w-[1240px] px-5 sm:px-8 lg:px-10 flex-1">
          {overviewState.status === "loading" ? (
            <div className="py-14 md:py-16 space-y-8">
              <div className="space-y-3 max-w-2xl">
                <div className="h-10 w-3/4 rounded-sm bg-[var(--secondary)] loading-shimmer" />
                <div className="h-4 w-full rounded-sm bg-[var(--secondary)] loading-shimmer" />
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-px bg-[var(--border)] border border-[var(--border)] rounded-md overflow-hidden">
                <div className="lg:col-span-4 bg-[var(--secondary)]/55 p-6 space-y-3">
                  <div className="h-3.5 w-2/3 rounded-xs bg-[var(--secondary)] loading-shimmer" />
                  <div className="h-11 w-1/2 rounded-xs bg-[var(--secondary)] loading-shimmer" />
                  <div className="h-3 w-4/5 rounded-xs bg-[var(--secondary)] loading-shimmer" />
                </div>
                <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-px bg-[var(--border)]">
                  {[0, 1, 2].map((k) => (
                    <div key={k} className="bg-[var(--card)] p-6 space-y-2.5">
                      <div className="h-3.5 w-2/3 rounded-xs bg-[var(--secondary)] loading-shimmer" />
                      <div className="h-8 w-1/2 rounded-xs bg-[var(--secondary)] loading-shimmer" />
                      <div className="h-3 w-4/5 rounded-xs bg-[var(--secondary)] loading-shimmer" />
                    </div>
                  ))}
                </div>
              </div>
              <div className="pt-2 flex flex-col items-center gap-3 text-center">
                <HairlineAccent
                  figure="plot"
                  surface="background"
                  play
                  intensity={0.3}
                  label="Loading audited Cricsheet corpus overview"
                  className="w-[140px]"
                />
                <p className="broadsheet-body text-[var(--muted-foreground)]">
                  Loading audited Cricsheet corpus (4.8M legal deliveries)…
                </p>
              </div>
            </div>
          ) : overviewState.status === "error" ? (
            <div className="py-24 text-center space-y-4">
              <p className="broadsheet-body text-[var(--signal-rose)] max-w-xl mx-auto">
                {overviewState.message}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => dispatchOverview({ type: "RETRY" })}
              >
                Try again
              </Button>
            </div>
          ) : (
            overview &&
            headline && (
              <>
                {/* TAB 1: THE PROOF */}
                {activeTab === "proof" && (
                  <div
                    key="panel-proof"
                    id="panel-proof"
                    role="tabpanel"
                    aria-labelledby="tab-proof"
                    className="tab-panel-enter"
                  >
                    <section className="pt-12 md:pt-14 pb-14 md:pb-16 border-b border-[var(--border)]">
                      {/* Asymmetric 12-column editorial opener */}
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 lg:items-end pb-9">
                        <div className="lg:col-span-7">
                          <h2 className="broadsheet-tab-title text-[var(--foreground)]">
                            Franchise T20 has overtaken T20 Internationals for head-to-head rivalries
                          </h2>
                          <p className="broadsheet-body text-[var(--muted-foreground)] mt-3.5 measure-prose tabular-nums">
                            Among cross-national pairs who actually faced each other in both formats ({formatEraLabel(era)}),{" "}
                            <strong className="text-[var(--foreground)]">
                              {headline.bothT20FranchiseDominatedPct}%
                            </strong>{" "}
                            play more balls in franchise leagues than in T20 Internationals, and{" "}
                            <strong className="text-[var(--foreground)]">
                              {headline.bothFormatsFranchiseDominatedPct}%
                            </strong>{" "}
                            even exceed their combined Tests, ODIs, and T20Is.
                          </p>
                        </div>

                        <div className="lg:col-span-5 flex lg:justify-end">
                          {controlsBar}
                        </div>
                      </div>

                      {/* Asymmetric lead-weighted 12-column quantitative scoreboard */}
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-px bg-[var(--border)] border border-[var(--border)] rounded-md overflow-hidden mb-9 tabular-nums">
                        <div className="lg:col-span-4 p-6 bg-[var(--secondary)]/55 flex flex-col justify-between">
                          <p className="broadsheet-sm font-medium text-[var(--foreground)]/85">
                            Franchise T20 &gt; T20I (pairs in both)
                          </p>
                          <p className="broadsheet-kpi-lead text-[var(--primary)] mt-3">
                            {headline.bothT20FranchiseDominatedPct}%
                          </p>
                          <p className="broadsheet-sm text-[var(--muted-foreground)] mt-2.5">
                            {headline.bothT20FranchiseDominated.toLocaleString()} of{" "}
                            {headline.bothT20Pairs.toLocaleString()}&nbsp;pairs (≥12B&nbsp;fr., &gt;0B&nbsp;T20I)
                          </p>
                        </div>

                        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-px bg-[var(--border)]">
                          <div className="p-6 bg-[var(--card)] flex flex-col justify-between">
                            <p className="broadsheet-sm text-[var(--muted-foreground)]">
                              Franchise &gt; all internationals (both)
                            </p>
                            <p className="broadsheet-kpi text-[var(--foreground)] mt-2.5">
                              {headline.bothFormatsFranchiseDominatedPct}%
                            </p>
                            <p className="broadsheet-sm text-[var(--muted-foreground)] mt-2">
                              {headline.bothFormatsFranchiseDominated.toLocaleString()} of{" "}
                              {headline.bothFormatsPairs.toLocaleString()} vs. Tests + ODIs + T20Is
                            </p>
                          </div>

                          <div className="p-6 bg-[var(--card)] flex flex-col justify-between">
                            <p className="broadsheet-sm text-[var(--muted-foreground)]">
                              Cross-league rematch surge
                            </p>
                            <p className="broadsheet-kpi text-[var(--signal-amber)] mt-2.5">
                              {rematchSurgeMultiplier}×
                            </p>
                            <p className="broadsheet-sm text-[var(--muted-foreground)] mt-2">
                              {rematches2011.toLocaleString()} in&nbsp;2011 → {rematches2025.toLocaleString()} in&nbsp;2025
                            </p>
                          </div>

                          <div className="p-6 bg-[var(--card)] flex flex-col justify-between">
                            <p className="broadsheet-sm text-[var(--muted-foreground)]">
                              Flipped rivals and teammates (≤12m)
                            </p>
                            <p className="broadsheet-kpi text-[var(--foreground)] mt-2.5">
                              {headline.pairsWith12mFlip.toLocaleString()}
                            </p>
                            <p className="broadsheet-sm text-[var(--muted-foreground)] mt-2">
                              Out of {headline.totalFranchisePairs.toLocaleString()}&nbsp;indexed pairs
                            </p>
                          </div>
                        </div>
                      </div>

                      <CrossoverScatterCanvas
                        points={
                          era === "2021-2026"
                            ? overview.crossoverRecent
                            : overview.crossoverAllTime
                        }
                        era={era}
                        scope={scope}
                        onSelectPair={handleSelectPair}
                      />
                    </section>

                    <CooldownCollapseChart
                      timeline={overview.cooldownTimeline}
                      era={era}
                    />

                    {/* Zero-Centered 95% CI Familiarity Null-Result Forest Plot */}
                    {familiarity && (
                      <FamiliarityForestChart
                        familiarity={familiarity}
                        era={era}
                      />
                    )}

                    {/* Open 2-Card Editorial Directory to Tabs 2 & 3 */}
                    <section className="py-14 md:py-16 border-b border-[var(--border)]">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="group p-7 md:p-8 rounded-md border border-[var(--border)] bg-[var(--card)] hover:border-[var(--border-hover)] transition-colors duration-150 flex flex-col justify-between gap-6">
                          <div>
                            <div className="flex items-center justify-between gap-3">
                              <h3 className="broadsheet-card-title text-[var(--foreground)]">
                                Rivals and Teammates
                              </h3>
                              <ArrowUpRight className="h-4 w-4 text-[var(--muted-foreground)] group-hover:text-[var(--primary)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                            </div>
                            <p className="broadsheet-body text-[var(--muted-foreground)] mt-2.5 measure-card">
                              1,000-shuffle ownership proof (p=0.001) and exact playing-XI timelines where rivals flip into teammates within weeks.
                            </p>
                          </div>
                          <div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleTabChange("rivals")}
                            >
                              Open timelines
                            </Button>
                          </div>
                        </div>

                        <div className="group p-7 md:p-8 rounded-md border border-[var(--border)] bg-[var(--card)] hover:border-[var(--border-hover)] transition-colors duration-150 flex flex-col justify-between gap-6">
                          <div>
                            <div className="flex items-center justify-between gap-3">
                              <h3 className="broadsheet-card-title text-[var(--foreground)]">
                                Matchup Lookup
                              </h3>
                              <ArrowUpRight className="h-4 w-4 text-[var(--muted-foreground)] group-hover:text-[var(--primary)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                            </div>
                            <p className="broadsheet-body text-[var(--muted-foreground)] mt-2.5 measure-card">
                              Search all {overview.audit.totalFranchisePairs.toLocaleString()}&nbsp;pairs, filter by league or owner group, and export match-ID receipts.
                            </p>
                          </div>
                          <div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleTabChange("lookup")}
                            >
                              Search matchups
                            </Button>
                          </div>
                        </div>
                      </div>
                    </section>
                  </div>
                )}

                {/* TAB 2: RIVALS & TEAMMATES */}
                {activeTab === "rivals" && (
                  <div
                    key="panel-rivals"
                    id="panel-rivals"
                    role="tabpanel"
                    aria-labelledby="tab-rivals"
                    className="tab-panel-enter"
                  >
                    <SyndicateProofPanel
                      syndicateGroups={overview.syndicateGroups}
                      conglomerateClashes={overview.conglomerateClashes}
                      roleFlipSpotlights={overview.roleFlipSpotlights}
                      permutationTrials={overview.audit.permutationTrials}
                      onSelectPair={handleSelectPair}
                    />
                  </div>
                )}

                {/* TAB 3: MATCHUP LOOKUP */}
                {activeTab === "lookup" && (
                  <div
                    key="panel-lookup"
                    id="panel-lookup"
                    role="tabpanel"
                    aria-labelledby="tab-lookup"
                    className="tab-panel-enter"
                  >
                    <CorpusExplorer
                      era={era}
                      scope={scope}
                      leagues={overview.audit.leagueCoverage}
                      totalCorpusPairs={overview.audit.totalFranchisePairs}
                      totalCanonicalPlayers={overview.audit.totalCanonicalPlayers}
                      headerControls={controlsBar}
                      onSelectPair={handleSelectPair}
                    />
                  </div>
                )}
              </>
            )
          )}
        </main>

        {/* Quiet Broadsheet Audit Footer */}
        <footer className="mx-auto w-full max-w-[1240px] px-5 sm:px-8 lg:px-10 py-12 md:py-14">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 pb-7 border-b border-[var(--border)]">
            <div>
              <p className="broadsheet-body font-semibold text-[var(--foreground)]">
                Primary Cricsheet ball-by-ball audit (2008–2026)
              </p>
              <p className="broadsheet-sm text-[var(--muted-foreground)] mt-1.5 tabular-nums">
                {overview
                  ? `${overview.audit.totalFranchiseMatches.toLocaleString()} franchise matches + ${overview.audit.totalInternationalMatches.toLocaleString()} international matches · ${overview.audit.goldenChecksums.filter((c) => c.status === "pass").length}/${overview.audit.goldenChecksums.length} golden checksums and ${overview.audit.invariants.filter((i) => i.passed).length}/${overview.audit.invariants.length} invariants passed`
                  : "11\u00a0Men’s franchise leagues plus Men’s Tests, ODIs, and T20Is"}
              </p>
            </div>
            <Button
              variant="default"
              size="sm"
              onClick={() => dispatchDrawer({ type: "OPEN_AUDIT" })}
              disabled={!overview}
              className="self-start md:self-auto"
            >
              Inspect data and checksums
            </Button>
          </div>

          <div className="pt-5 flex flex-wrap items-center justify-between gap-4 broadsheet-sm text-[var(--muted-foreground)]">
            <a
              href="https://arabinda07.github.io/"
              target="_blank"
              rel="noopener noreferrer"
              className="broadsheet-link-subtle"
            >
              ©&nbsp;2026 Arabinda
            </a>
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={handleReplayIntro}
                className="broadsheet-link font-medium cursor-pointer"
              >
                Back to top cover
              </button>
              <span>Franchise Circuit</span>
            </div>
          </div>
        </footer>
      </div>

      <MatchupAuditSheet
        selectedIds={
          drawer.kind === "matchup"
            ? { batterId: drawer.batterId, bowlerId: drawer.bowlerId }
            : null
        }
        era={drawer.kind === "matchup" ? (drawer.eraOverride ?? era) : era}
        onClose={() => dispatchDrawer({ type: "CLOSE" })}
      />
      {overview && (
        <AuditProofsSheet
          open={drawer.kind === "audit"}
          onOpenChange={(open) =>
            dispatchDrawer(open ? { type: "OPEN_AUDIT" } : { type: "CLOSE" })
          }
          audit={overview.audit}
        />
      )}
    </div>
  );
}
