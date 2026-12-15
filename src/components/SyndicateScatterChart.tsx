import { useState, useMemo } from "react";
import { RIVALRIES, type RivalryRecord } from "@/src/data/franchiseData";

interface SyndicateScatterChartProps {
  onSelectRivalry: (rivalry: RivalryRecord) => void;
}

export function SyndicateScatterChart({
  onSelectRivalry,
}: SyndicateScatterChartProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  // Deterministic horizontal offsets when multiple rivalries share exact (leaguesCount, documentedBalls) vicinity
  const plottedPoints = useMemo(() => {
    const width = 920;
    const height = 340;
    const padLeft = 64;
    const padRight = 44;
    const padTop = 34;
    const padBottom = 46;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    // X maps 1..5 leagues cleanly; Y maps 50..150 balls
    const minY = 50;
    const maxY = 150;

    // Group by leagueCount to apply small deterministic horizontal spacing for close y values
    const byLeague = new Map<number, RivalryRecord[]>();
    RIVALRIES.forEach((r) => {
      const list = byLeague.get(r.leaguesCount) ?? [];
      list.push(r);
      byLeague.set(r.leaguesCount, list);
    });

    const offsets = new Map<string, number>();
    byLeague.forEach((list) => {
      const sorted = [...list].sort((a, b) => b.documentedBalls - a.documentedBalls);
      sorted.forEach((item, idx) => {
        if (idx === 0) {
          offsets.set(item.id, 0);
          return;
        }
        const prev = sorted[idx - 1];
        if (Math.abs(prev.documentedBalls - item.documentedBalls) <= 6) {
          const prevOffset = offsets.get(prev.id) ?? 0;
          offsets.set(item.id, prevOffset <= 0 ? 18 : -18);
        } else {
          offsets.set(item.id, 0);
        }
      });
    });

    return RIVALRIES.map((r) => {
      const baseX = padLeft + ((r.leaguesCount - 1) / 4) * plotW;
      const x = Math.max(padLeft + 8, Math.min(width - padRight - 8, baseX + (offsets.get(r.id) ?? 0)));
      const clampedBalls = Math.max(minY, Math.min(maxY, r.documentedBalls));
      const y = padTop + (1 - (clampedBalls - minY) / (maxY - minY)) * plotH;
      return { rivalry: r, x, y };
    });
  }, []);

  const hoveredRivalry =
    plottedPoints.find((p) => p.rivalry.id === hoveredId)?.rivalry ?? null;

  // Select non-overlapping callout labels to display at rest
  const labeledIds = new Set([
    "pooran-narine",
    "pollard-narine",
    "hope-hosein",
    "babar-shadab",
    "rohit-narine",
    "rizwan-shaheen",
    "pooran-chase",
    "dekock-rabada",
    "pooran-raza",
  ]);

  return (
    <section id="forces" className="py-12 border-b border-[var(--border)]">
      <div className="max-w-2xl pb-6">
        <h2 className="broadsheet-heading text-[var(--foreground)]">
          Global syndicate loops versus six-team cauldrons
        </h2>
        <p className="broadsheet-body text-[var(--muted-foreground)] mt-2">
          Two opposing structures create cricket's repeat matchups: compact domestic leagues that force relentless rematches on the left, and multi-continent ownership blocs chasing the same pairs across four or five tournaments on the right.
        </p>
      </div>

      <div className="border border-[var(--border)] bg-[var(--card)]">
        {/* Top live readout */}
        <div className="px-5 py-3 border-b border-[var(--border)] bg-[var(--secondary)]/60 flex flex-wrap items-center justify-between gap-3">
          <p className="broadsheet-sm text-[var(--foreground)] tabular-nums">
            {hoveredRivalry
              ? `${hoveredRivalry.batter} vs. ${hoveredRivalry.bowler}: ${hoveredRivalry.volumeHeadline} across ${hoveredRivalry.leaguesCount} ${hoveredRivalry.leaguesCount === 1 ? "league" : "leagues"} (${hoveredRivalry.leagues.map((l) => l.league).join(", ")}). Click dot for details.`
              : "Hover or click any of the 18 audited rivalries below to inspect how league count drives delivery volume."}
          </p>
          <div className="flex items-center gap-4 broadsheet-sm text-[var(--muted-foreground)] shrink-0">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-3 h-3 rounded-full bg-[#0F6A43]" />
              Exact 2021-26 split
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-3 h-3 rounded-full border-2 border-[#111315] bg-white" />
              Includes pre-2021 span
            </span>
          </div>
        </div>

        <div className="p-4 md:p-6 overflow-x-auto">
          <svg
            viewBox="0 0 920 340"
            className="w-full min-w-[640px] h-auto select-none"
            role="img"
            aria-label="Scatter plot comparing franchise leagues crossed against documented franchise delivery volume across 18 audited rivalries."
          >
            {/* Subtle zone background tint for multi-league right half */}
            <rect
              x={272}
              y={34}
              width={604}
              height={260}
              fill="#F3F7F5"
              opacity={0.7}
            />

            {/* Zone editorial labels */}
            <text
              x={74}
              y={54}
              fill="#525866"
              fontSize="13"
              fontWeight="600"
              fontFamily="DM Sans, sans-serif"
            >
              Single-league cauldrons (PSL, CPL, IPL)
            </text>
            <text
              x={864}
              y={54}
              textAnchor="end"
              fill="#0F6A43"
              fontSize="13"
              fontWeight="600"
              fontFamily="DM Sans, sans-serif"
            >
              Multi-league franchise nomads (2-5 leagues)
            </text>

            {/* Horizontal grid lines */}
            {[60, 80, 100, 120, 140].map((val) => {
              const y = 34 + (1 - (val - 50) / 100) * 260;
              return (
                <g key={val}>
                  <line
                    x1={64}
                    x2={876}
                    y1={y}
                    y2={y}
                    stroke="#E2E5E9"
                    strokeWidth={1}
                  />
                  <text
                    x={52}
                    y={y + 4}
                    textAnchor="end"
                    fill="#525866"
                    fontSize="13"
                    fontFamily="DM Sans, sans-serif"
                    className="tabular-nums"
                  >
                    {val}B
                  </text>
                </g>
              );
            })}

            {/* Vertical league columns (1..5) */}
            {[1, 2, 3, 4, 5].map((lg) => {
              const x = 64 + ((lg - 1) / 4) * (920 - 64 - 44);
              return (
                <g key={lg}>
                  <line
                    x1={x}
                    x2={x}
                    y1={34}
                    y2={294}
                    stroke={lg === 2 ? "#CBD5E1" : "#ECEFF3"}
                    strokeDasharray={lg === 2 ? "4 4" : undefined}
                    strokeWidth={1}
                  />
                  <text
                    x={x}
                    y={316}
                    textAnchor="middle"
                    fill="#111315"
                    fontSize="13"
                    fontWeight="600"
                    fontFamily="DM Sans, sans-serif"
                    className="tabular-nums"
                  >
                    {lg} {lg === 1 ? "league" : "leagues"}
                  </text>
                </g>
              );
            })}

            {/* Axis baseline */}
            <line
              x1={64}
              x2={876}
              y1={294}
              y2={294}
              stroke="#111315"
              strokeWidth={1.2}
            />

            {/* Plotted rivalry dots */}
            {plottedPoints.map(({ rivalry, x, y }) => {
              const isTier1 = rivalry.tier === "exact-2021-2026";
              const isHovered = hoveredId === rivalry.id;
              const dimmed = hoveredId !== null && !isHovered;
              const showLabel = isHovered || labeledIds.has(rivalry.id);
              const labelAnchor =
                rivalry.leaguesCount >= 5
                  ? "end"
                  : rivalry.leaguesCount === 1
                    ? "start"
                    : "start";
              const labelDx = labelAnchor === "end" ? -12 : 12;

              return (
                <g
                  key={rivalry.id}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredId(rivalry.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => onSelectRivalry(rivalry)}
                  style={{
                    opacity: dimmed ? 0.28 : 1,
                    transition: "opacity 150ms cubic-bezier(0.22, 1, 0.36, 1)",
                  }}
                >
                  <circle cx={x} cy={y} r={16} fill="transparent" />
                  <circle
                    cx={x}
                    cy={y}
                    r={isHovered ? 8.5 : isTier1 ? 7 : 6}
                    fill={isTier1 ? "#0F6A43" : "#FFFFFF"}
                    stroke={isTier1 ? "#0F6A43" : "#111315"}
                    strokeWidth={isTier1 ? 2 : 2.2}
                    style={{
                      transition: "r 150ms cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                  />
                  {showLabel && (
                    <text
                      x={x + labelDx}
                      y={y + 4}
                      textAnchor={labelAnchor}
                      fill={isHovered || isTier1 ? "#111315" : "#404652"}
                      fontSize="13"
                      fontWeight={isHovered || isTier1 ? "700" : "500"}
                      fontFamily="DM Sans, sans-serif"
                    >
                      {rivalry.batter.split(" ").pop()} vs.{" "}
                      {rivalry.bowler.split(" ").pop()}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Concise structural takeaways row */}
        <div className="grid grid-cols-1 md:grid-cols-3 border-t border-[var(--border)] divide-y md:divide-y-0 md:divide-x divide-[var(--border)]">
          <div className="p-5">
            <p className="broadsheet-body font-semibold text-[var(--foreground)]">
              MI vs. Knight Riders proxy war
            </p>
            <p className="broadsheet-sm text-[var(--muted-foreground)] mt-1">
              Mumbai Indians sister franchises (MI, MI Emirates, MI New York) repeatedly match Pooran and Pollard against Narine's Knight Riders across five leagues.
            </p>
          </div>
          <div className="p-5">
            <p className="broadsheet-body font-semibold text-[var(--foreground)]">
              Playoff & six-team density
            </p>
            <p className="broadsheet-sm text-[var(--muted-foreground)] mt-1">
              Six-team round-robins fuel PSL and CPL repetition, while IPL 2026 playoff rematches handed Kohli 37 balls vs. Rabada (SR 237.8) and 21 vs. Rashid in one spring.
            </p>
          </div>
          <div className="p-5">
            <p className="broadsheet-body font-semibold text-[var(--foreground)]">
              Teammate convergence caps totals
            </p>
            <p className="broadsheet-sm text-[var(--muted-foreground)] mt-1">
              In 2026 alone, Pooran and Narine joined forces at TKR, Babar and Shadab shared the Desert Vipers dressing room, and Pooran played alongside Rashid at MI Emirates.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
