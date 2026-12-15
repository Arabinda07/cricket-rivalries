import { useMemo } from "react";
import { ArrowUpRight, Info } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/src/components/ui/tooltip";
import { Button } from "@/src/components/ui/button";
import {
  LEAGUES_META,
  LEAGUE_BY_CODE,
  RIVALRIES,
  type LeagueCode,
  type RivalryRecord,
} from "@/src/data/franchiseData";

export type CategoryFilter = "all" | "multi-league" | "single-league" | "exact";
export type SortOption = "volume" | "leagues" | "exact-first";

interface RivalryIndexProps {
  category: CategoryFilter;
  onCategoryChange: (value: CategoryFilter) => void;
  leagueFilter: LeagueCode | "ALL";
  onLeagueFilterChange: (value: LeagueCode | "ALL") => void;
  sortBy: SortOption;
  onSortByChange: (value: SortOption) => void;
  onSelectRivalry: (rivalry: RivalryRecord) => void;
}

const MAX_DOCUMENTED_BALLS = 137;

export function RivalryIndex({
  category,
  onCategoryChange,
  leagueFilter,
  onLeagueFilterChange,
  sortBy,
  onSortByChange,
  onSelectRivalry,
}: RivalryIndexProps) {
  const filteredRivalries = useMemo(() => {
    const base = RIVALRIES.filter((r) => {
      if (category === "multi-league" && r.leaguesCount < 2) return false;
      if (category === "single-league" && r.leaguesCount !== 1) return false;
      if (category === "exact" && r.tier !== "exact-2021-2026") return false;
      if (
        leagueFilter !== "ALL" &&
        !r.leagues.some((seg) => seg.league === leagueFilter)
      ) {
        return false;
      }
      return true;
    });

    const sorted = [...base].sort((a, b) => {
      if (sortBy === "leagues") {
        if (b.leaguesCount !== a.leaguesCount)
          return b.leaguesCount - a.leaguesCount;
        return b.documentedBalls - a.documentedBalls;
      }
      if (sortBy === "exact-first") {
        const tierOrder = {
          "exact-2021-2026": 0,
          "franchise-unpartitioned": 1,
          "ipl-anchor": 2,
        };
        if (tierOrder[a.tier] !== tierOrder[b.tier]) {
          return tierOrder[a.tier] - tierOrder[b.tier];
        }
        const aVal = a.exact2021To2026Balls ?? a.documentedBalls;
        const bVal = b.exact2021To2026Balls ?? b.documentedBalls;
        return bVal - aVal;
      }
      // Default: documented franchise volume
      return b.documentedBalls - a.documentedBalls;
    });

    return sorted;
  }, [category, leagueFilter, sortBy]);

  const resetFilters = () => {
    onCategoryChange("all");
    onLeagueFilterChange("ALL");
    onSortByChange("volume");
  };

  return (
    <section id="rivalries" className="py-12 border-b border-[var(--border)]">
      <div className="flex flex-col gap-5 pb-6">
        <div className="max-w-2xl">
          <h2 className="broadsheet-heading text-[var(--foreground)]">
            Every audited franchise rivalry at a glance
          </h2>
          <p className="broadsheet-body text-[var(--muted-foreground)] mt-2">
            All 18 high-volume franchise pairs documented through December 2026. Solid ribbons indicate verified 2021-2026 counts; hatched ribbons signal pre-2021 spans or omitted MLC deliveries so data limits stay transparent.
          </p>
        </div>

        {/* Connected filter and sort bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-[var(--border)]">
          <Tabs
            value={category}
            onValueChange={(v) => onCategoryChange(v as CategoryFilter)}
          >
            <TabsList aria-label="Filter rivalries by structure">
              <TabsTrigger value="all">All 18</TabsTrigger>
              <TabsTrigger value="multi-league">Multi-league (10)</TabsTrigger>
              <TabsTrigger value="single-league">Single-league (8)</TabsTrigger>
              <TabsTrigger value="exact">Exact 2021-26 (3)</TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex flex-wrap items-center gap-2.5">
            <Select
              value={leagueFilter}
              onValueChange={(v) =>
                onLeagueFilterChange(v as LeagueCode | "ALL")
              }
            >
              <SelectTrigger
                className="w-[175px]"
                aria-label="Filter by franchise league"
              >
                <SelectValue placeholder="All 10 leagues" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All 10 leagues</SelectItem>
                {LEAGUES_META.map((lg) => (
                  <SelectItem key={lg.code} value={lg.code}>
                    {lg.code} ({lg.region})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={sortBy}
              onValueChange={(v) => onSortByChange(v as SortOption)}
            >
              <SelectTrigger className="w-[195px]" aria-label="Sort rivalries">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="volume">Sort: Documented volume</SelectItem>
                <SelectItem value="leagues">Sort: Most leagues crossed</SelectItem>
                <SelectItem value="exact-first">Sort: Exact 2021-26 first</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Concise legend + result counter */}
        <div className="flex flex-wrap items-center justify-between gap-3 broadsheet-sm text-[var(--muted-foreground)]">
          <span className="tabular-nums">
            Showing {filteredRivalries.length} of {RIVALRIES.length} audited matchups
            {leagueFilter !== "ALL" ? ` in ${leagueFilter}` : ""}
          </span>
          <div className="flex flex-wrap items-center gap-5">
            <span className="inline-flex items-center gap-2">
              <span className="inline-block w-5 h-2.5 rounded-xs bg-[#0F6A43]" />
              Verified 2021-26
            </span>
            <span className="inline-flex items-center gap-2">
              <span
                className="inline-block w-5 h-2.5 rounded-xs bg-[#475569]"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(-45deg, rgba(255,255,255,0.42) 0, rgba(255,255,255,0.42) 3px, transparent 3px, transparent 6px)",
                }}
              />
              Includes pre-2021 or unsplit span
            </span>
          </div>
        </div>
      </div>

      {/* Empty state if a league (e.g. LPL or The Hundred) has no pairs in top-18 audit */}
      {filteredRivalries.length === 0 ? (
        <div className="border border-[var(--border)] bg-[var(--card)] p-8 text-center">
          <p className="broadsheet-body font-semibold text-[var(--foreground)]">
            No top-18 audited rivalries match this exact filter
          </p>
          <p className="broadsheet-sm text-[var(--muted-foreground)] mt-1.5 max-w-md mx-auto">
            {leagueFilter !== "ALL"
              ? `${LEAGUE_BY_CODE[leagueFilter].name} is included in the 10-league Cricsheet audit (${LEAGUE_BY_CODE[leagueFilter].coveragePct.toFixed(0)}% coverage), though none of the 18 public web-audited headline pairs currently cross through it.`
              : "Try widening your category or league filter to inspect the full set."}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={resetFilters}
            className="mt-4"
          >
            Reset filters
          </Button>
        </div>
      ) : (
        /* Swiss broadsheet hairline grid (zero nested cards, single-elevation surface) */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[var(--border)] bg-[var(--card)]">
          {filteredRivalries.map((rivalry) => {
            const isExact = rivalry.tier === "exact-2021-2026";
            const barWidthPct = Math.min(
              100,
              Math.max(24, (rivalry.documentedBalls / MAX_DOCUMENTED_BALLS) * 100)
            );
            const hasUnknownSegment = rivalry.leagues.some(
              (seg) => seg.balls === null
            );

            return (
              <article
                key={rivalry.id}
                onClick={() => onSelectRivalry(rivalry)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectRivalry(rivalry);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-label={`Inspect ${rivalry.batter} vs ${rivalry.bowler}`}
                className="group flex flex-col justify-between p-5 border-r border-b border-[var(--border)] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[var(--secondary)]/55 focus-visible:bg-[var(--secondary)]/55 cursor-pointer"
              >
                <div>
                  {/* Title & subtle open arrow */}
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="broadsheet-body font-semibold text-[var(--foreground)] leading-snug">
                      {rivalry.batter} vs. {rivalry.bowler}
                    </h3>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--muted-foreground)] transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--primary)] mt-0.5" />
                  </div>

                  {/* Quiet unboxed metadata line (zero pills!) */}
                  <div className="mt-1 flex items-center gap-1.5 broadsheet-sm text-[var(--muted-foreground)]">
                    <span
                      className={
                        isExact ? "font-medium text-[var(--primary)]" : ""
                      }
                    >
                      {rivalry.tierLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {rivalry.leaguesCount}{" "}
                      {rivalry.leaguesCount === 1 ? "league" : "leagues"}
                    </span>
                  </div>

                  {/* Primary numeric readout */}
                  <div className="mt-3.5 flex items-baseline justify-between gap-2">
                    <span className="broadsheet-heading text-[var(--foreground)] tabular-nums">
                      {rivalry.exact2021To2026Balls !== null
                        ? `${rivalry.exact2021To2026Balls}${rivalry.id === "pooran-narine" ? "+" : ""} balls`
                        : `${rivalry.documentedBalls}${rivalry.id === "pollard-narine" || rivalry.id === "pooran-raza" ? "+" : ""} balls`}
                    </span>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 broadsheet-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)] tabular-nums"
                        >
                          {rivalry.exact2021To2026Balls !== null
                            ? "2021-2026"
                            : rivalry.documentedSpan}
                          <Info className="h-3.5 w-3.5 shrink-0" />
                        </span>
                      </TooltipTrigger>
                      <TooltipContent>{rivalry.caveat}</TooltipContent>
                    </Tooltip>
                  </div>

                  {/* Certainty-Encoded Proportional Volume Ribbon */}
                  <div className="mt-2.5">
                    <div className="h-3 w-full bg-[var(--secondary)] rounded-xs overflow-hidden flex">
                      <div
                        className="h-full flex"
                        style={{ width: `${barWidthPct}%` }}
                      >
                        {rivalry.leagues.map((seg) => {
                          const color = LEAGUE_BY_CODE[seg.league].color;
                          const isHatched =
                            !isExact && !seg.strictlyInWindow
                              ? true
                              : seg.balls === null;
                          const flexGrow =
                            seg.balls !== null
                              ? Math.max(6, seg.balls)
                              : Math.max(
                                  12,
                                  Math.round(
                                    rivalry.documentedBalls /
                                      Math.max(1, rivalry.leagues.length)
                                  )
                                );
                          return (
                            <span
                              key={seg.league}
                              style={{
                                flexGrow,
                                backgroundColor: color,
                                opacity: seg.balls === null ? 0.55 : 0.92,
                                backgroundImage: isHatched
                                  ? "repeating-linear-gradient(-45deg, rgba(255,255,255,0.42) 0, rgba(255,255,255,0.42) 3px, transparent 3px, transparent 6px)"
                                  : undefined,
                              }}
                              className="h-full block border-r border-white/60 last:border-r-0"
                            />
                          );
                        })}
                      </div>
                      {hasUnknownSegment && rivalry.id === "pooran-narine" && (
                        <span
                          className="h-full flex-1 bg-[#334155]/25"
                          style={{
                            backgroundImage:
                              "repeating-linear-gradient(-45deg, rgba(255,255,255,0.5) 0, rgba(255,255,255,0.5) 3px, transparent 3px, transparent 6px)",
                          }}
                        />
                      )}
                    </div>

                    {/* Clean plain-text league breakdown */}
                    <p className="mt-1.5 broadsheet-sm text-[var(--muted-foreground)] tabular-nums truncate">
                      {rivalry.leagues
                        .map((seg) =>
                          seg.balls !== null
                            ? `${seg.league} ${seg.balls}`
                            : `${seg.league}`
                        )
                        .join(" · ")}
                    </p>
                  </div>

                  {/* Story hook */}
                  <p className="mt-3 broadsheet-sm text-[var(--foreground)]/90 line-clamp-3">
                    {rivalry.storyHook}
                  </p>
                </div>

                {/* Optional 2026 teammate twist or scoring highlight */}
                {(rivalry.teammateTwist || rivalry.scoringSummary) && (
                  <div className="mt-4 pt-3 border-t border-[var(--border)]">
                    {rivalry.teammateTwist ? (
                      <p className="broadsheet-sm font-medium text-[var(--primary)] line-clamp-2">
                        2026 twist: {rivalry.teammateTwist}
                      </p>
                    ) : (
                      <p className="broadsheet-sm text-[var(--muted-foreground)] tabular-nums truncate">
                        {rivalry.scoringSummary}
                      </p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
