import { useState, useMemo } from "react";
import { motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import {
  LEAGUE_BY_CODE,
  RIVALRIES,
  TIER1_SPOTLIGHT_IDS,
  type RivalryRecord,
} from "@/src/data/franchiseData";

interface Tier1SpotlightProps {
  onSelectRivalry: (rivalry: RivalryRecord) => void;
}

export function Tier1Spotlight({ onSelectRivalry }: Tier1SpotlightProps) {
  const [activeId, setActiveId] = useState<string>(TIER1_SPOTLIGHT_IDS[0]);
  const [hoveredYear, setHoveredYear] = useState<number | null>(null);
  const [pooranLens, setPooranLens] = useState<"indexed" | "all-t20">("indexed");

  const spotlightPairs = useMemo(
    () =>
      TIER1_SPOTLIGHT_IDS.map((id) => RIVALRIES.find((r) => r.id === id)!).filter(
        Boolean
      ),
    []
  );

  const activePair = useMemo(
    () => spotlightPairs.find((r) => r.id === activeId) ?? spotlightPairs[0],
    [spotlightPairs, activeId]
  );

  const yearly = activePair.yearlySeries ?? [];
  const maxBalls = useMemo(
    () => Math.max(25, ...yearly.map((y) => y.balls)),
    [yearly]
  );

  const hoveredPoint = yearly.find((y) => y.year === hoveredYear) ?? null;

  return (
    <section id="timelines" className="py-12 border-b border-[var(--border)]">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6">
        <div className="max-w-2xl">
          <h2 className="broadsheet-heading text-[var(--foreground)]">
            How the same duels repeat year after year
          </h2>
          <p className="broadsheet-body text-[var(--muted-foreground)] mt-2">
            Only three high-volume franchise pairs expose clean 2021-2026 annual ball counts in public portals. Pick a rivalry to inspect its six-year pulse, jersey swaps, and 2026 teammate plot twists.
          </p>
        </div>

        <Tabs
          value={activeId}
          onValueChange={(val) => {
            setActiveId(val);
            setHoveredYear(null);
          }}
        >
          <TabsList aria-label="Choose verified 2021-2026 rivalry">
            {spotlightPairs.map((pair) => (
              <TabsTrigger key={pair.id} value={pair.id}>
                {pair.batter.split(" ").pop()} vs. {pair.bowler.split(" ").pop()}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {/* Single-elevation broadsheet two-column stage separated by crisp 1px rule */}
      <motion.div
        key={activePair.id}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="border border-[var(--border)] bg-[var(--card)] grid grid-cols-1 lg:grid-cols-12"
      >
        {/* Left column: Annual 2021-2026 delivery timeline */}
        <div className="lg:col-span-7 p-6 lg:border-r border-[var(--border)] flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-3 pb-4 border-b border-[var(--border)]">
              <div>
                <h3 className="broadsheet-heading text-[var(--foreground)]">
                  {activePair.batter} vs. {activePair.bowler}
                </h3>
                <p className="broadsheet-sm text-[var(--muted-foreground)] mt-1 tabular-nums">
                  {activePair.scoringSummary}
                </p>
              </div>
              <div className="text-left lg:text-right">
                <p className="broadsheet-heading text-[var(--primary)] tabular-nums">
                  {activePair.id === "pooran-narine" && pooranLens === "all-t20"
                    ? "168 balls"
                    : `${activePair.exact2021To2026Balls}${activePair.id === "pooran-narine" ? "+" : ""} balls`}
                </p>
                <p className="broadsheet-sm text-[var(--muted-foreground)] mt-1">
                  {activePair.id === "pooran-narine" && pooranLens === "all-t20"
                    ? "All-T20 record incl. MLC (+8 Super Over balls)"
                    : "Verified 2021-2026 franchise deliveries"}
                </p>
              </div>
            </div>

            {/* Pooran vs. Narine aggregator gap toggle */}
            {activePair.id === "pooran-narine" && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 py-2.5 px-3.5 rounded-md bg-[var(--secondary)]">
                <span className="broadsheet-sm font-medium text-[var(--foreground)]">
                  Compare aggregator scope
                </span>
                <div
                  role="radiogroup"
                  aria-label="Pooran vs. Narine data scope"
                  className="inline-flex items-center rounded-sm bg-[var(--card)] p-0.5 border border-[var(--border)]"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={pooranLens === "indexed"}
                    onClick={() => setPooranLens("indexed")}
                    className={`px-3 py-1 rounded-xs broadsheet-sm font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                      pooranLens === "indexed"
                        ? "bg-[var(--primary)] text-white"
                        : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                    }`}
                  >
                    CricketViz 2021-26 (67B)
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={pooranLens === "all-t20"}
                    onClick={() => setPooranLens("all-t20")}
                    className={`px-3 py-1 rounded-xs broadsheet-sm font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                      pooranLens === "all-t20"
                        ? "bg-[var(--primary)] text-white"
                        : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                    }`}
                  >
                    Cross-source all-T20 (168B)
                  </button>
                </div>
              </div>
            )}

            {/* Chart body */}
            {activePair.id === "pooran-narine" && pooranLens === "all-t20" ? (
              <div className="mt-6 space-y-4">
                <p className="broadsheet-body text-[var(--foreground)]">
                  Why public portals undercount Pooran vs. Narine: CricketViz indexes 119 career balls across four leagues (67 during 2021-2026), leaving a 49-ball gap against the 168-ball all-T20 tally reported in April 2026.
                </p>
                <div className="space-y-3 pt-1">
                  {[
                    {
                      label: "CricketViz indexed (2021-2026, excl. MLC & SO)",
                      value: 67,
                      max: 176,
                      color: "#0F6A43",
                      hatched: false,
                    },
                    {
                      label: "CricketViz all-years (2013-2026, 4 leagues)",
                      value: 119,
                      max: 176,
                      color: "#1D4ED8",
                      hatched: true,
                    },
                    {
                      label: "India Today all-T20 regulation (through Apr 2026)",
                      value: 168,
                      max: 176,
                      color: "#111315",
                      hatched: false,
                    },
                    {
                      label: "All-T20 including 8 Super Over deliveries",
                      value: 176,
                      max: 176,
                      color: "#B45309",
                      hatched: true,
                    },
                  ].map((row) => (
                    <div key={row.label} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 broadsheet-sm">
                        <span className="text-[var(--foreground)] font-medium">
                          {row.label}
                        </span>
                        <span className="tabular-nums font-semibold text-[var(--foreground)]">
                          {row.value} balls
                        </span>
                      </div>
                      <div className="h-3.5 w-full bg-[var(--secondary)] overflow-hidden rounded-xs">
                        <div
                          className="h-full transition-opacity duration-150"
                          style={{
                            width: `${(row.value / row.max) * 100}%`,
                            backgroundColor: row.color,
                            backgroundImage: row.hatched
                              ? "repeating-linear-gradient(-45deg, rgba(255,255,255,0.28) 0, rgba(255,255,255,0.28) 4px, transparent 4px, transparent 8px)"
                              : undefined,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <p className="broadsheet-sm text-[var(--muted-foreground)] pt-1">
                  Missing from CricketViz: Major League Cricket (MI New York vs. LA Knight Riders, 2024-2026), IPL 2026's 6th regulation ball, late-November 2026 ILT20 meetings, and Super Overs.
                </p>
              </div>
            ) : (
              <div className="mt-6">
                <div className="flex items-center justify-between gap-2 pb-2">
                  <span className="broadsheet-sm font-medium text-[var(--muted-foreground)]">
                    Annual franchise balls faced (2021-2026)
                  </span>
                  <span className="broadsheet-sm text-[var(--foreground)] tabular-nums">
                    {hoveredPoint
                      ? `${hoveredPoint.year}: ${hoveredPoint.balls} balls${hoveredPoint.note ? ` · ${hoveredPoint.note}` : ""}`
                      : "Hover a bar for annual context"}
                  </span>
                </div>

                {/* Custom crisp SVG vertical bar chart */}
                <svg
                  viewBox="0 0 560 220"
                  className="w-full h-auto select-none"
                  role="img"
                  aria-label={`Annual 2021 to 2026 delivery counts for ${activePair.batter} vs ${activePair.bowler}`}
                >
                  {/* Subtle horizontal gridlines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
                    const y = 180 - tick * 140;
                    const labelVal = Math.round(tick * maxBalls);
                    return (
                      <g key={tick}>
                        <line
                          x1={38}
                          x2={548}
                          y1={y}
                          y2={y}
                          stroke={tick === 0 ? "#111315" : "#E2E5E9"}
                          strokeWidth={tick === 0 ? 1.2 : 1}
                        />
                        <text
                          x={30}
                          y={y + 4}
                          textAnchor="end"
                          fill="#525866"
                          fontSize="13"
                          fontFamily="DM Sans, sans-serif"
                          className="tabular-nums"
                        >
                          {labelVal}
                        </text>
                      </g>
                    );
                  })}

                  {/* Bars */}
                  {yearly.map((pt, idx) => {
                    const slotWidth = (548 - 48) / yearly.length;
                    const barWidth = Math.min(48, slotWidth - 22);
                    const x = 48 + idx * slotWidth + (slotWidth - barWidth) / 2;
                    const barHeight = Math.max(
                      pt.balls === 0 ? 2 : 6,
                      (pt.balls / maxBalls) * 140
                    );
                    const y = 180 - barHeight;
                    const isPeak =
                      pt.balls === Math.max(...yearly.map((d) => d.balls)) &&
                      pt.balls > 0;
                    const isHovered = hoveredYear === pt.year;

                    return (
                      <g
                        key={pt.year}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredYear(pt.year)}
                        onMouseLeave={() => setHoveredYear(null)}
                      >
                        <rect
                          x={x - 10}
                          y={24}
                          width={barWidth + 20}
                          height={186}
                          fill="transparent"
                        />
                        <rect
                          x={x}
                          y={y}
                          width={barWidth}
                          height={barHeight}
                          rx={2}
                          fill={
                            pt.balls === 0
                              ? "#CBD5E1"
                              : isPeak || isHovered
                                ? "#0F6A43"
                                : "#111315"
                          }
                          style={{
                            opacity:
                              hoveredYear !== null && !isHovered ? 0.35 : 1,
                            transition:
                              "opacity 150ms cubic-bezier(0.22, 1, 0.36, 1), fill 150ms cubic-bezier(0.22, 1, 0.36, 1)",
                          }}
                        />
                        <text
                          x={x + barWidth / 2}
                          y={y - 8}
                          textAnchor="middle"
                          fill={isPeak || isHovered ? "#0F6A43" : "#111315"}
                          fontSize="13"
                          fontWeight="700"
                          fontFamily="DM Sans, sans-serif"
                          className="tabular-nums"
                        >
                          {pt.balls}
                        </text>
                        <text
                          x={x + barWidth / 2}
                          y={202}
                          textAnchor="middle"
                          fill="#525866"
                          fontSize="13"
                          fontWeight={isHovered ? "700" : "500"}
                          fontFamily="DM Sans, sans-serif"
                          className="tabular-nums"
                        >
                          {pt.year}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            )}
          </div>

          <div className="pt-4 mt-4 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
            <p className="broadsheet-sm text-[var(--muted-foreground)] max-w-lg">
              {activePair.caveat}
            </p>
            <button
              type="button"
              onClick={() => onSelectRivalry(activePair)}
              className="inline-flex items-center gap-1.5 broadsheet-sm font-semibold text-[var(--primary)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open full dossier
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Right column: Jersey-Swap Strip & 2026 Teammate Plot Twist */}
        <div className="lg:col-span-5 p-6 bg-[var(--background)]/50 flex flex-col justify-between">
          <div>
            <h4 className="broadsheet-body font-semibold text-[var(--foreground)] pb-3 border-b border-[var(--border)]">
              Jersey swaps across circuits
            </h4>

            <div className="divide-y divide-[var(--border)]">
              {(activePair.jerseyClashes ?? []).map((clash) => {
                const leagueMeta = LEAGUE_BY_CODE[clash.league];
                const isTeammates = clash.status === "teammates-2026";
                return (
                  <div key={`${clash.league}-${clash.seasons}`} className="py-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="inline-block w-2.5 h-2.5 rounded-xs shrink-0"
                          style={{ backgroundColor: leagueMeta.color }}
                          aria-hidden="true"
                        />
                        <span className="broadsheet-body font-semibold text-[var(--foreground)] truncate">
                          {clash.league}
                        </span>
                      </div>
                      <span
                        className={`broadsheet-sm shrink-0 ${
                          isTeammates
                            ? "font-semibold text-[var(--primary)]"
                            : "text-[var(--muted-foreground)]"
                        }`}
                      >
                        {clash.status === "verified-opponents"
                          ? "Verified opponents"
                          : clash.status === "teammates-2026"
                            ? "2026 teammates"
                            : "XI pending Cricsheet"}
                      </span>
                    </div>

                    {/* Visual jersey swatch bar */}
                    <div className="mt-2 flex items-center gap-2 broadsheet-sm text-[var(--foreground)]">
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <span
                          className="inline-block w-3 h-3 rounded-xs shrink-0 border border-black/10"
                          style={{ backgroundColor: clash.batterColor }}
                          aria-hidden="true"
                        />
                        <span className="font-medium truncate">
                          {clash.batterTeam}
                        </span>
                      </span>
                      <span className="text-[var(--muted-foreground)] shrink-0">
                        {isTeammates ? "shared dressing room" : "vs."}
                      </span>
                      {!isTeammates && (
                        <span className="inline-flex items-center gap-1.5 min-w-0">
                          <span
                            className="inline-block w-3 h-3 rounded-xs shrink-0 border border-black/10"
                            style={{ backgroundColor: clash.bowlerColor }}
                            aria-hidden="true"
                          />
                          <span className="font-medium truncate">
                            {clash.bowlerTeam}
                          </span>
                        </span>
                      )}
                    </div>

                    <p className="broadsheet-sm text-[var(--muted-foreground)] mt-1.5">
                      {clash.note}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {activePair.teammateTwist ? (
            <div className="mt-4 p-4 rounded-md bg-[var(--accent)] border border-[#c5e0d3]">
              <p className="broadsheet-sm font-semibold text-[var(--accent-foreground)]">
                2026 teammate plot twist
              </p>
              <p className="broadsheet-sm text-[var(--foreground)] mt-1">
                {activePair.teammateTwist}
              </p>
            </div>
          ) : (
            <div className="mt-4 p-4 rounded-md bg-[var(--secondary)]">
              <p className="broadsheet-sm font-semibold text-[var(--foreground)]">
                Pure opposition across three circuits
              </p>
              <p className="broadsheet-sm text-[var(--muted-foreground)] mt-1">
                Unlike Pooran/Narine or Babar/Shadab, Hope and Hosein stayed on opposite sides across CPL, ILT20, and PSL, pushing their 2021-2026 tally to 122 verified balls.
              </p>
            </div>
          )}
        </div>
      </motion.div>
    </section>
  );
}
