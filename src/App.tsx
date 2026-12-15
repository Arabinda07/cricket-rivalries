import { useState, useEffect } from "react";
import { TooltipProvider } from "@/src/components/ui/tooltip";
import { Button } from "@/src/components/ui/button";
import { LeagueFlowDiagram } from "@/src/components/LeagueFlowDiagram";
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
  type LeagueCode,
  type RivalryRecord,
} from "@/src/data/franchiseData";

export default function App() {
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

  const handleSelectLeagueFromFlow = (league: LeagueCode) => {
    setLeagueFilter(league);
    setCategory("all");
    const target = document.getElementById("rivalries");
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <TooltipProvider delayDuration={180}>
      <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
        {/* Single-row 3-zone broadsheet masthead */}
        <header
          className={`sticky top-0 z-40 transition-[background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isScrolled
              ? "bg-[var(--background)]/95 backdrop-blur-sm border-b border-[var(--border)]"
              : "bg-[var(--background)] border-b border-[var(--border)]"
          }`}
        >
          <div className="mx-auto max-w-[1160px] px-5 md:px-8 h-16 flex items-center justify-between gap-8">
            <a
              href="#top"
              className="font-display text-[26px] leading-none font-bold tracking-[-0.02em] text-[var(--foreground)] whitespace-nowrap shrink-0"
            >
              Franchise Circuit
            </a>

            <nav
              aria-label="Primary sections"
              className="hidden md:flex items-center gap-7 broadsheet-sm font-medium text-[var(--muted-foreground)]"
            >
              <a
                href="#flow"
                className="hover:text-[var(--foreground)] transition-colors duration-150 whitespace-nowrap shrink-0"
              >
                League flow
              </a>
              <a
                href="#timelines"
                className="hover:text-[var(--foreground)] transition-colors duration-150 whitespace-nowrap shrink-0"
              >
                Timelines
              </a>
              <a
                href="#rivalries"
                className="hover:text-[var(--foreground)] transition-colors duration-150 whitespace-nowrap shrink-0"
              >
                All 18 rivalries
              </a>
              <a
                href="#forces"
                className="hover:text-[var(--foreground)] transition-colors duration-150 whitespace-nowrap shrink-0"
              >
                Syndicate forces
              </a>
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

        {/* Main broadsheet canvas */}
        <main id="top" className="mx-auto max-w-[1160px] px-5 md:px-8">
          {/* Immediate Front-Page Lead + Interactive League-Flow Stage above the fold */}
          <section id="flow" className="pt-8 pb-12 border-b border-[var(--border)]">
            <div className="max-w-4xl pb-6">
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
                Ten global franchise leagues now pit the same batters and bowlers against each other all year outside international cricket, sometimes as bitter rivals in April and teammates by September.
              </p>
            </div>

            <LeagueFlowDiagram
              onSelectRivalry={setSelectedRivalry}
              onSelectLeague={handleSelectLeagueFromFlow}
            />
          </section>

          {/* Tier 1 Verified 2021-2026 Annual Timelines & Jersey-Swap Strip */}
          <Tier1Spotlight onSelectRivalry={setSelectedRivalry} />

          {/* All 18 Audited Rivalries Index with Certainty-Encoded Volume Ribbons */}
          <RivalryIndex
            category={category}
            onCategoryChange={setCategory}
            leagueFilter={leagueFilter}
            onLeagueFilterChange={setLeagueFilter}
            sortBy={sortBy}
            onSortByChange={setSortBy}
            onSelectRivalry={setSelectedRivalry}
          />

          {/* Structural Comparison: Syndicate Loops vs. Six-Team Cauldrons */}
          <SyndicateScatterChart onSelectRivalry={setSelectedRivalry} />
        </main>

        {/* Quiet Broadsheet Audit Footer */}
        <footer className="mx-auto max-w-[1160px] px-5 md:px-8 py-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[var(--border)]">
            <div>
              <p className="broadsheet-body font-semibold text-[var(--foreground)]">
                Audited across 10 Men's franchise leagues through December 15, 2026
              </p>
              <p className="broadsheet-sm text-[var(--muted-foreground)] mt-1 tabular-nums">
                Cricsheet archive covers {CRICSHEET_TOTALS.indexedMatches.toLocaleString()} of{" "}
                {CRICSHEET_TOTALS.totalMatches.toLocaleString()} matches ({CRICSHEET_TOTALS.coveragePct}%) · Excludes T20Is, ODIs, and domestic county/state T20s · ILT20 playoffs and BBL 2026-27 in progress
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
              Eligible leagues: {LEAGUES_META.map((l) => l.code).join(" · ")}
            </p>
            <p>Franchise Circuit Broadsheet</p>
          </div>
        </footer>

        {/* Interactive Detail & Data Notes Drawers */}
        <RivalryDetailSheet
          rivalry={selectedRivalry}
          onClose={() => setSelectedRivalry(null)}
        />
        <DataNotesSheet open={dataNotesOpen} onOpenChange={setDataNotesOpen} />
      </div>
    </TooltipProvider>
  );
}
