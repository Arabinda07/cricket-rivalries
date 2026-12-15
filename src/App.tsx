import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { TooltipProvider } from "@/src/components/ui/tooltip";
import { Button } from "@/src/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { LeagueFlowDiagram } from "@/src/components/LeagueFlowDiagram";
import { FranchiseExplosionChart } from "@/src/components/FranchiseExplosionChart";
import { Tier1Spotlight } from "@/src/components/Tier1Spotlight";
import {
  RivalryIndex,
  type CategoryFilter,
  type SortOption,
} from "@/src/components/RivalryIndex";
import { SyndicateScatterChart } from "@/src/components/SyndicateScatterChart";
import { RivalryDetailSheet } from "@/src/components/RivalryDetailSheet";
import { DataNotesSheet } from "@/src/components/DataNotesSheet";
import {
  CRICSHEET_TOTALS,
  LEAGUES_META,
  RIVALRIES,
  type EraMode,
  type LeagueCode,
  type RivalryRecord,
} from "@/src/data/franchiseData";

type AppTab = "flow" | "rivalries" | "spotlights" | "forces";

const NAV_TABS: { id: AppTab; label: string }[] = [
  { id: "flow", label: "League flow" },
  { id: "rivalries", label: "All rivalries" },
  { id: "spotlights", label: "Spotlights" },
  { id: "forces", label: "Boom & forces" },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>("flow");
  const [era, setEra] = useState<EraMode>("2008-2026");
  const [selectedRivalry, setSelectedRivalry] = useState<RivalryRecord | null>(
    null
  );
  const [dataNotesOpen, setDataNotesOpen] = useState(false);
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [leagueFilter, setLeagueFilter] = useState<LeagueCode | "ALL">("ALL");
  const [sortBy, setSortBy] = useState<SortOption>("volume");
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const eraRivalryCount =
    era === "2021-2026"
      ? RIVALRIES.filter((r) => r.eraScope === "both").length
      : RIVALRIES.length;

  const handleTabChange = (nextTab: AppTab) => {
    setActiveTab(nextTab);
    if (window.scrollY > 24) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleEraChange = (nextEra: EraMode) => {
    setEra(nextEra);
    setCategory("all");
    if (
      nextEra === "2021-2026" &&
      (leagueFilter === "CLT20" ||
        leagueFilter === "MSL" ||
        leagueFilter === "GT20")
    ) {
      setLeagueFilter("ALL");
    }
  };

  const handleSelectLeagueFromFlow = (league: LeagueCode) => {
    setLeagueFilter(league);
    setCategory("all");
    setActiveTab("rivalries");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const eraSwitcher = (
    <Tabs value={era} onValueChange={(v) => handleEraChange(v as EraMode)}>
      <TabsList aria-label="Switch historical era">
        <TabsTrigger value="2008-2026">All-Time (2008-2026)</TabsTrigger>
        <TabsTrigger value="2021-2026">Hyper-Franchise (2021-2026)</TabsTrigger>
      </TabsList>
    </Tabs>
  );

  return (
    <TooltipProvider delayDuration={180}>
      <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] flex flex-col">
        {/* Single-row 3-zone broadsheet masthead */}
        <header
          className={`sticky top-0 z-40 transition-[background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isScrolled
              ? "bg-[var(--background)]/95 backdrop-blur-sm border-b border-[var(--border)]"
              : "bg-[var(--background)] border-b border-[var(--border)]"
          }`}
        >
          <div className="mx-auto max-w-[1160px] px-5 md:px-8 h-16 flex items-center justify-between gap-6">
            <button
              type="button"
              onClick={() => handleTabChange("flow")}
              className="font-display text-[26px] leading-none font-bold tracking-[-0.02em] text-[var(--foreground)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Franchise Circuit
            </button>

            <nav
              role="tablist"
              aria-label="Primary sections"
              className="hidden md:flex items-center gap-7 h-full"
            >
              {NAV_TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    id={`tab-${tab.id}`}
                    aria-selected={isActive}
                    aria-controls={`panel-${tab.id}`}
                    onClick={() => handleTabChange(tab.id)}
                    className={`relative h-full inline-flex items-center broadsheet-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 ${
                      isActive
                        ? "font-semibold text-[var(--foreground)]"
                        : "font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                    }`}
                  >
                    {tab.label}
                    {isActive && (
                      <span
                        className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#0F6A43]"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDataNotesOpen(true)}
              >
                Data notes
              </Button>
            </div>
          </div>
        </header>

        {/* Mobile non-sticky tab bar (keeps sticky header strictly 64px) */}
        <div className="md:hidden border-b border-[var(--border)] bg-[var(--card)]">
          <div
            role="tablist"
            aria-label="Primary sections"
            className="mx-auto max-w-[1160px] px-5 flex items-center gap-5 overflow-x-auto"
          >
            {NAV_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={`panel-${tab.id}`}
                  onClick={() => handleTabChange(tab.id)}
                  className={`relative py-3 broadsheet-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 ${
                    isActive
                      ? "font-semibold text-[var(--foreground)]"
                      : "font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                  }`}
                >
                  {tab.label}
                  {isActive && (
                    <span
                      className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#0F6A43]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main broadsheet canvas */}
        <main
          id="top"
          className="mx-auto w-full max-w-[1160px] px-5 md:px-8 flex-1"
        >
          {/* TAB 1: Front-Page Lead + Interactive League Flow */}
          {activeTab === "flow" && (
            <motion.div
              key="panel-flow"
              id="panel-flow"
              role="tabpanel"
              aria-labelledby="tab-flow"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            >
              <section className="pt-8 pb-10 border-b border-[var(--border)]">
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6">
                  <div className="max-w-3xl">
                    <h1
                      className="font-display font-bold text-[var(--foreground)] tracking-[-0.025em] leading-[0.98]"
                      style={{
                        fontSize: "clamp(2.625rem, 5.4vw, 4.25rem)",
                        textWrap: "balance",
                      }}
                    >
                      Same rivals, five continents, six jerseys
                    </h1>
                    <p className="broadsheet-body text-[var(--muted-foreground)] mt-3 max-w-[62ch]">
                      {era === "2008-2026"
                        ? "Since the IPL launched in 2008, 13 global franchise leagues have kept pairing the same batters and bowlers far beyond international duty, from Gayle and Pollard to Pooran and Narine."
                        : "Ten active global franchise leagues now pit the same batters and bowlers against each other all year outside international cricket, sometimes as rivals in April and teammates by September."}
                    </p>
                  </div>

                  <div className="shrink-0">{eraSwitcher}</div>
                </div>

                <LeagueFlowDiagram
                  era={era}
                  onSelectRivalry={setSelectedRivalry}
                  onSelectLeague={handleSelectLeagueFromFlow}
                />

                {/* Editorial broadsheet section directory to explore other tabs */}
                <div className="mt-8 grid grid-cols-1 md:grid-cols-3 border-t border-l border-[var(--border)] bg-[var(--card)]">
                  <button
                    type="button"
                    onClick={() => handleTabChange("rivalries")}
                    className="group text-left p-5 border-r border-b border-[var(--border)] hover:bg-[var(--secondary)]/55 transition-colors duration-150 cursor-pointer flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="broadsheet-body font-semibold text-[var(--foreground)]">
                          All {eraRivalryCount} audited rivalries
                        </span>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--muted-foreground)] group-hover:text-[var(--primary)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </div>
                      <p className="broadsheet-sm text-[var(--muted-foreground)] mt-1.5">
                        Filter every documented franchise head-to-head by league, archetype, or delivery volume.
                      </p>
                    </div>
                    <span className="broadsheet-sm font-medium text-[var(--primary)]">
                      Open rivalry index
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleTabChange("spotlights")}
                    className="group text-left p-5 border-r border-b border-[var(--border)] hover:bg-[var(--secondary)]/55 transition-colors duration-150 cursor-pointer flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="broadsheet-body font-semibold text-[var(--foreground)]">
                          {era === "2008-2026"
                            ? "Pioneers & IPL lifers"
                            : "Annual timelines & 2026 twists"}
                        </span>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--muted-foreground)] group-hover:text-[var(--primary)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </div>
                      <p className="broadsheet-sm text-[var(--muted-foreground)] mt-1.5">
                        {era === "2008-2026"
                          ? "Compare strike-rate dominance and jersey swaps for Gayle, Pollard, Bravo, Kohli, and Narine."
                          : "Trace six-year delivery pulses, aggregator gaps, and 2026 teammate swaps for the top verified pairs."}
                      </p>
                    </div>
                    <span className="broadsheet-sm font-medium text-[var(--primary)]">
                      Inspect spotlights
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleTabChange("forces")}
                    className="group text-left p-5 border-r border-b border-[var(--border)] hover:bg-[var(--secondary)]/55 transition-colors duration-150 cursor-pointer flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="broadsheet-body font-semibold text-[var(--foreground)]">
                          2008-2026 boom & forces
                        </span>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--muted-foreground)] group-hover:text-[var(--primary)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </div>
                      <p className="broadsheet-sm text-[var(--muted-foreground)] mt-1.5">
                        See how active circuits grew from 1 to 11 leagues and compare syndicate nomads against single-league walls.
                      </p>
                    </div>
                    <span className="broadsheet-sm font-medium text-[var(--primary)]">
                      Explore boom & scatter
                    </span>
                  </button>
                </div>
              </section>
            </motion.div>
          )}

          {/* TAB 2: Audited Rivalries Index */}
          {activeTab === "rivalries" && (
            <motion.div
              key="panel-rivalries"
              id="panel-rivalries"
              role="tabpanel"
              aria-labelledby="tab-rivalries"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="pt-6 pb-2 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)]">
                <p className="broadsheet-sm text-[var(--muted-foreground)] tabular-nums">
                  {era === "2008-2026"
                    ? "All-Time archive: 13 leagues · 31 audited rivalries"
                    : "Hyper-Franchise window: 10 active leagues · 18 audited rivalries"}
                </p>
                {eraSwitcher}
              </div>
              <RivalryIndex
                era={era}
                category={category}
                onCategoryChange={setCategory}
                leagueFilter={leagueFilter}
                onLeagueFilterChange={setLeagueFilter}
                sortBy={sortBy}
                onSortByChange={setSortBy}
                onSelectRivalry={setSelectedRivalry}
              />
            </motion.div>
          )}

          {/* TAB 3: Spotlights */}
          {activeTab === "spotlights" && (
            <motion.div
              key="panel-spotlights"
              id="panel-spotlights"
              role="tabpanel"
              aria-labelledby="tab-spotlights"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="pt-6 pb-2 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)]">
                <p className="broadsheet-sm text-[var(--muted-foreground)]">
                  {era === "2008-2026"
                    ? "Deep dossiers on early globetrotters and 18-year IPL lifers"
                    : "Verified 2021-2026 annual delivery timelines and jersey swaps"}
                </p>
                {eraSwitcher}
              </div>
              <Tier1Spotlight era={era} onSelectRivalry={setSelectedRivalry} />
            </motion.div>
          )}

          {/* TAB 4: 2008-2026 Boom & Structural Forces */}
          {activeTab === "forces" && (
            <motion.div
              key="panel-forces"
              id="panel-forces"
              role="tabpanel"
              aria-labelledby="tab-forces"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="pt-6 pb-2 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)]">
                <p className="broadsheet-sm text-[var(--muted-foreground)]">
                  {era === "2008-2026"
                    ? "19-season global league expansion and 30 ball-counted rivalries mapped by league count"
                    : "2021-2026 multi-club expansion window and 18 modern franchise pairings"}
                </p>
                {eraSwitcher}
              </div>
              <FranchiseExplosionChart era={era} />
              <SyndicateScatterChart
                era={era}
                onSelectRivalry={setSelectedRivalry}
              />
            </motion.div>
          )}
        </main>

        {/* Quiet Broadsheet Audit Footer */}
        <footer className="mx-auto w-full max-w-[1160px] px-5 md:px-8 py-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[var(--border)]">
            <div>
              <p className="broadsheet-body font-semibold text-[var(--foreground)]">
                Audited across 13 global Men's franchise leagues (2008-2026)
              </p>
              <p className="broadsheet-sm text-[var(--muted-foreground)] mt-1 tabular-nums">
                Cricsheet covers{" "}
                {CRICSHEET_TOTALS.coreIndexedMatches.toLocaleString()} of{" "}
                {CRICSHEET_TOTALS.coreTotalMatches.toLocaleString()} active-league
                matches ({CRICSHEET_TOTALS.coreCoveragePct}%) plus 56/56 MSL
                matches · CLT20 (2009-14) and GT20 Canada audited from external
                records
              </p>
            </div>
            <Button
              variant="default"
              size="sm"
              onClick={() => setDataNotesOpen(true)}
              className="self-start md:self-auto"
            >
              Inspect coverage & caveats
            </Button>
          </div>

          <div className="pt-4 flex flex-wrap items-center justify-between gap-3 broadsheet-sm text-[var(--muted-foreground)]">
            <p className="tabular-nums">
              13 leagues: {LEAGUES_META.map((l) => l.code).join(" · ")}
            </p>
            <p>Franchise Circuit Broadsheet</p>
          </div>
        </footer>

        <RivalryDetailSheet
          rivalry={selectedRivalry}
          onClose={() => setSelectedRivalry(null)}
        />
        <DataNotesSheet open={dataNotesOpen} onOpenChange={setDataNotesOpen} />
      </div>
    </TooltipProvider>
  );
}
