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
  type EraMode,
  type LeagueCode,
  type RivalryRecord,
} from "@/src/data/franchiseData";

export type CategoryFilter =
  | "all"
  | "multi-league"
  | "single-league"
  | "exact"
  | "ipl-lifers"
  | "globetrotters";

export type SortOption = "volume" | "leagues" | "exact-first";

interface RivalryIndexProps {
  era: EraMode;
  category: CategoryFilter;
  onCategoryChange: (value: CategoryFilter) => void;
  leagueFilter: LeagueCode | "ALL";
  onLeagueFilterChange: (value: LeagueCode | "ALL") => void;
  sortBy: SortOption;
  onSortByChange: (value: SortOption) => void;
  onSelectRivalry: (rivalry: RivalryRecord) => void;
}

export function RivalryIndex({
  era,
  category,
  onCategoryChange,
  leagueFilter,
  onLeagueFilterChange,
  sortBy,
  onSortByChange,
  onSelectRivalry,
}: RivalryIndexProps) {
  const eraRivalries = useMemo(() => {
    if (era === "2021-2026") {
      return RIVALRIES.filter((r) => r.eraScope === "both");
    }
    return RIVALRIES;
  }, [era]);

  const availableLeagues = useMemo(() => {
    if (era === "2021-2026") {
      return LEAGUES_META.filter((l) => !l.isHistoricalOrSecondary);
    }
    return LEAGUES_META;
  }, [era]);

  const maxBallsInEra = era === "2008-2026" ? 206 : 140;

  const filteredRivalries = useMemo(() => {
    const base = eraRivalries.filter((r) => {
      if (category === "multi-league" && r.leaguesCount < 2) return false;
      if (category === "single-league" && r.leaguesCount !== 1) return false;
      if (category === "exact" && r.tier !== "exact-2021-2026") return false;
      if (category === "ipl-lifers" && r.archetype !== "ipl-lifer") return false;
      if (
        category === "globetrotters" &&
        r.archetype !== "early-globetrotter" &&
        r.archetype !== "syndicate-nomad"
      ) {
        return false;
      }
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
          "historical-verified": 1,
          "franchise-unpartitioned": 2,
          "ipl-anchor": 3,
        };
        if (tierOrder[a.tier] !== tierOrder[b.tier]) {
          return tierOrder[a.tier] - tierOrder[b.tier];
        }
        const aVal =
          era === "2021-2026"
            ? (a.exact2021To2026Balls ?? a.documentedBalls)
            : a.documentedBalls;
        const bVal =
          era === "2021-2026"
            ? (b.exact2021To2026Balls ?? b.documentedBalls)
            : b.documentedBalls;
        return bVal - aVal;
      }
      // Default: documented franchise volume (unverifiedBallVolume sits cleanly at bottom of volume sort)
      return b.documentedBalls - a.documentedBalls;
    });

    return sorted;
  }, [eraRivalries, category, leagueFilter, sortBy, era]);

  const counts = useMemo(() => {
    return {
      all: eraRivalries.length,
      iplLifers: eraRivalries.filter((r) => r.archetype === "ipl-lifer").length,
      globetrotters: eraRivalries.filter(
        (r) =>
          r.archetype === "early-globetrotter" ||
          r.archetype === "syndicate-nomad"
      ).length,
      multi: eraRivalries.filter((r) => r.leaguesCount >= 2).length,
      single: eraRivalries.filter((r) => r.leaguesCount === 1).length,
      exact: eraRivalries.filter((r) => r.tier === "exact-2021-2026").length,
    };
  }, [eraRivalries]);

  const resetFilters = () => {
    onCategoryChange("all");
    onLeagueFilterChange("ALL");
    onSortByChange("volume");
  };

  return (
    <section id="rivalries" className="pt-6 pb-10 border-b border-[var(--border)]">
      <div className="flex flex-col gap-5 pb-6">
        <div className="max-w-2xl">
          <h2 className="broadsheet-heading text-[var(--foreground)]">
            {era === "2008-2026"
              ? "Every audited franchise rivalry since 2008"
              : "Every audited 2021-2026 franchise rivalry at a glance"}
          </h2>
          <p className="broadsheet-body text-[var(--muted-foreground)] mt-2">
            {era === "2008-2026"
              ? `All ${eraRivalries.length} verified franchise rivalries spanning 13 global leagues from IPL 2008 and CLT20 2009 through December 2026. Hatched ribbons mark unsplit multi-league spans or non-Cricsheet archives.`
              : "All 18 high-volume franchise pairs documented for the 2021-2026 window. Solid ribbons indicate verified 2021-2026 counts; hatched ribbons signal pre-2021 spans or omitted MLC deliveries."}
          </p>
        </div>

        {/* Connected filter and sort bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-[var(--border)]">
          <Tabs
            value={category}
            onValueChange={(v) => onCategoryChange(v as CategoryFilter)}
          >
            <TabsList aria-label="Filter rivalries by structure">
              {era === "2008-2026" ? (
                <>
                  <TabsTrigger value="all">All {counts.all}</TabsTrigger>
                  <TabsTrigger value="ipl-lifers">
                    IPL lifers ({counts.iplLifers})
                  </TabsTrigger>
                  <TabsTrigger value="globetrotters">
                    Globetrotters ({counts.globetrotters})
                  </TabsTrigger>
                  <TabsTrigger value="multi-league">
                    Multi-league ({counts.multi})
                  </TabsTrigger>
                  <TabsTrigger value="single-league">
                    Single-league ({counts.single})
                  </TabsTrigger>
                </>
              ) : (
                <>
                  <TabsTrigger value="all">All {counts.all}</TabsTrigger>
                  <TabsTrigger value="multi-league">
                    Multi-league ({counts.multi})
                  </TabsTrigger>
                  <TabsTrigger value="single-league">
                    Single-league ({counts.single})
                  </TabsTrigger>
                  <TabsTrigger value="exact">
                    Exact 2021-26 ({counts.exact})
                  </TabsTrigger>
                </>
              )}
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
                className="w-[185px]"
                aria-label="Filter by franchise league"
              >
                <SelectValue
                  placeholder={
                    era === "2008-2026" ? "All 13 leagues" : "All 10 leagues"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">
                  {era === "2008-2026" ? "All 13 leagues" : "All 10 leagues"}
                </SelectItem>
                {availableLeagues.map((lg) => (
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
              <SelectTrigger className="w-[205px]" aria-label="Sort rivalries">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="volume">Sort: Documented volume</SelectItem>
                <SelectItem value="leagues">Sort: Most leagues crossed</SelectItem>
                <SelectItem value="exact-first">
                  {era === "2008-2026"
                    ? "Sort: Exact 2021-26 first"
                    : "Sort: Verified 2021-26 first"}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Concise legend + result counter */}
        <div className="flex flex-wrap items-center justify-between gap-3 broadsheet-sm text-[var(--muted-foreground)]">
          <span className="tabular-nums">
            Showing {filteredRivalries.length} of {eraRivalries.length} audited
            matchups
            {leagueFilter !== "ALL" ? ` in ${leagueFilter}` : ""}
          </span>
          <div className="flex flex-wrap items-center gap-5">
            <span className="inline-flex items-center gap-2">
              <span className="inline-block w-5 h-2.5 rounded-xs bg-[#0F6A43]" />
              {era === "2008-2026"
                ? "Verified single-league or 2021-26 count"
                : "Verified 2021-26"}
            </span>
            <span className="inline-flex items-center gap-2">
              <span
                className="inline-block w-5 h-2.5 rounded-xs bg-[#475569]"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(-45deg, rgba(255,255,255,0.42) 0, rgba(255,255,255,0.42) 3px, transparent 3px, transparent 6px)",
                }}
              />
              {era === "2008-2026"
                ? "Unsplit multi-league, pre-2021 cut, or non-Cricsheet"
                : "Includes pre-2021 or unsplit span"}
            </span>
          </div>
        </div>
      </div>

      {/* Empty state */}
      {filteredRivalries.length === 0 ? (
        <div className="border border-[var(--border)] bg-[var(--card)] p-8 text-center">
          <p className="broadsheet-body font-semibold text-[var(--foreground)]">
            No headline audited rivalries match this exact filter
          </p>
          <p className="broadsheet-sm text-[var(--muted-foreground)] mt-1.5 max-w-md mx-auto">
            {leagueFilter !== "ALL"
              ? `${LEAGUE_BY_CODE[leagueFilter].name} (${LEAGUE_BY_CODE[leagueFilter].spanNote}) is tracked in our ${era === "2008-2026" ? "13-league" : "10-league"} audit (${LEAGUE_BY_CODE[leagueFilter].coveragePct.toFixed(0)}% Cricsheet coverage), though none of the publicly verified headline pairs currently filter into this combination.`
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[var(--border)] bg-[var(--card)]">
          {filteredRivalries.map((rivalry) => {
            const isExact2021 = rivalry.tier === "exact-2021-2026";
            const isVerifiedAllTimeSingle =
              era === "2008-2026" &&
              rivalry.tier === "historical-verified" &&
              rivalry.leaguesCount === 1;
            const barWidthPct = rivalry.unverifiedBallVolume
              ? 46
              : Math.min(
                  100,
                  Math.max(22, (rivalry.documentedBalls / maxBallsInEra) * 100)
                );
            const hasUnknownSegment = rivalry.leagues.some(
              (seg) => seg.balls === null
            );

            const displayNumber = rivalry.unverifiedBallVolume
              ? "7 dismissals"
              : era === "2021-2026" && rivalry.exact2021To2026Balls !== null
                ? `${rivalry.exact2021To2026Balls}${rivalry.id === "pooran-narine" ? "+" : ""} balls`
                : `${rivalry.documentedBalls}${
                    rivalry.id === "pooran-narine" ||
                    rivalry.id === "pollard-narine" ||
                    rivalry.id === "pooran-raza" ||
                    rivalry.id === "pollard-bravo" ||
                    rivalry.id === "dhoni-malinga"
                      ? "+"
                      : ""
                  } balls`;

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
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="broadsheet-body font-semibold text-[var(--foreground)] leading-snug">
                      {rivalry.batter} vs. {rivalry.bowler}
                    </h3>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--muted-foreground)] transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--primary)] mt-0.5" />
                  </div>

                  <div className="mt-1 flex items-center gap-1.5 broadsheet-sm text-[var(--muted-foreground)]">
                    <span
                      className={
                        isExact2021 || isVerifiedAllTimeSingle
                          ? "font-medium text-[var(--primary)]"
                          : ""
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

                  <div className="mt-3.5 flex items-baseline justify-between gap-2">
                    <span className="broadsheet-heading text-[var(--foreground)] tabular-nums">
                      {displayNumber}
                    </span>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 broadsheet-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)] tabular-nums"
                        >
                          {era === "2021-2026" &&
                          rivalry.exact2021To2026Balls !== null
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
                          const isHatched = rivalry.unverifiedBallVolume
                            ? true
                            : isVerifiedAllTimeSingle
                              ? false
                              : !isExact2021 && !seg.strictlyInWindow
                                ? true
                                : seg.balls === null;
                          const flexGrow =
                            seg.balls !== null
                              ? Math.max(6, seg.balls)
                              : Math.max(
                                  12,
                                  Math.round(
                                    (rivalry.documentedBalls || 60) /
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

                  <p className="mt-3 broadsheet-sm text-[var(--foreground)]/90 line-clamp-3">
                    {rivalry.storyHook}
                  </p>
                </div>

                {(rivalry.teammateTwist || rivalry.scoringSummary) && (
                  <div className="mt-4 pt-3 border-t border-[var(--border)]">
                    {rivalry.teammateTwist ? (
                      <p className="broadsheet-sm font-medium text-[var(--primary)] line-clamp-2">
                        Teammate twist: {rivalry.teammateTwist}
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
