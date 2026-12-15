import { useState, useMemo } from "react";
import {
  RIVALRIES,
  type EraMode,
  type RivalryRecord,
} from "@/src/data/franchiseData";

interface SyndicateScatterChartProps {
  era: EraMode;
  onSelectRivalry: (rivalry: RivalryRecord) => void;
}

interface LabelPlacement {
  dx: number;
  dy: number;
  anchor: "start" | "end" | "middle";
}

interface RectBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

function boxesOverlap(a: RectBox, b: RectBox, pad = 4): boolean {
  return !(
    a.x2 + pad < b.x1 ||
    a.x1 - pad > b.x2 ||
    a.y2 + pad < b.y1 ||
    a.y1 - pad > b.y2
  );
}

export function SyndicateScatterChart({
  era,
  onSelectRivalry,
}: SyndicateScatterChartProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const eligibleRivalries = useMemo(() => {
    const base =
      era === "2021-2026"
        ? RIVALRIES.filter((r) => r.eraScope === "both")
        : RIVALRIES;
    return base.filter((r) => !r.unverifiedBallVolume);
  }, [era]);

  const minY = 50;
  const maxY = era === "2008-2026" ? 220 : 150;
  const yTicks =
    era === "2008-2026"
      ? [60, 100, 140, 180, 210]
      : [60, 80, 100, 120, 140];

  const width = 940;
  const height = 380;
  const padLeft = 64;
  const padRight = 48;
  const padTop = 44;
  const padBottom = 48;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const labeledIds = useMemo(
    () =>
      new Set(
        era === "2008-2026"
          ? [
              "gayle-narine",
              "kohli-jadeja",
              "dhoni-malinga",
              "rohit-narine",
              "pooran-narine",
              "pollard-narine",
              "hope-hosein",
              "babar-shadab",
              "pollard-bravo",
              "pooran-raza",
            ]
          : [
              "pooran-narine",
              "pollard-narine",
              "hope-hosein",
              "babar-shadab",
              "rohit-narine",
              "rizwan-shaheen",
              "pooran-chase",
              "dekock-rabada",
              "pooran-raza",
            ]
      ),
    [era]
  );

  // Compute collision-free dot positions AND collision-free static label placements
  const plottedPoints = useMemo(() => {
    const byLeague = new Map<number, RivalryRecord[]>();
    eligibleRivalries.forEach((r) => {
      const list = byLeague.get(r.leaguesCount) ?? [];
      list.push(r);
      byLeague.set(r.leaguesCount, list);
    });

    // Spread dots horizontally when they share a league column and sit within 8 balls vertically
    const xOffsetMap = new Map<string, number>();
    byLeague.forEach((list) => {
      const sorted = [...list].sort(
        (a, b) => b.documentedBalls - a.documentedBalls
      );
      const clusters: RivalryRecord[][] = [];
      sorted.forEach((item) => {
        const lastCluster = clusters[clusters.length - 1];
        if (
          lastCluster &&
          Math.abs(
            lastCluster[lastCluster.length - 1].documentedBalls -
              item.documentedBalls
          ) <= 6
        ) {
          lastCluster.push(item);
        } else {
          clusters.push([item]);
        }
      });

      clusters.forEach((cluster) => {
        if (cluster.length === 1) {
          xOffsetMap.set(cluster[0].id, 0);
          return;
        }
        const spacing = 22;
        const startOffset = -((cluster.length - 1) * spacing) / 2;
        cluster.forEach((item, idx) => {
          xOffsetMap.set(item.id, startOffset + idx * spacing);
        });
      });
    });

    const rawPoints = eligibleRivalries.map((r) => {
      const baseX = padLeft + ((r.leaguesCount - 1) / 4) * plotW;
      const rawOffset = xOffsetMap.get(r.id) ?? 0;
      const x = Math.max(
        padLeft + 10,
        Math.min(width - padRight - 10, baseX + rawOffset)
      );
      const clampedBalls = Math.max(minY, Math.min(maxY, r.documentedBalls));
      const y = padTop + (1 - (clampedBalls - minY) / (maxY - minY)) * plotH;
      const shortLabel = `${r.batter.split(" ").pop()} vs. ${r.bowler.split(" ").pop()}`;
      return { rivalry: r, x, y, rawOffset, shortLabel };
    });

    // Reserve bounding boxes around all dots so labels never cover neighboring circles
    const occupied: RectBox[] = rawPoints.map((p) => ({
      x1: p.x - 9,
      y1: p.y - 9,
      x2: p.x + 9,
      y2: p.y + 9,
    }));

    // Assign collision-free placements for labeled points in priority order
    const placementMap = new Map<string, LabelPlacement | null>();
    const labelTargets = rawPoints.filter((p) => labeledIds.has(p.rivalry.id));

    labelTargets.forEach((pt) => {
      const estW = pt.shortLabel.length * 7.2 + 8;
      const estH = 16;

      // Prefer outward direction for side-by-side clustered pairs (e.g. Hope vs. Hosein left, Babar vs. Shadab right)
      const preferLeft =
        pt.rivalry.leaguesCount >= 4 || pt.rawOffset < 0;

      const candidates: LabelPlacement[] = preferLeft
        ? [
            { dx: -13, dy: 4, anchor: "end" },
            { dx: 13, dy: 4, anchor: "start" },
            { dx: 0, dy: -13, anchor: "middle" },
            { dx: 0, dy: 21, anchor: "middle" },
            { dx: -13, dy: -11, anchor: "end" },
            { dx: 13, dy: -11, anchor: "start" },
          ]
        : [
            { dx: 13, dy: 4, anchor: "start" },
            { dx: -13, dy: 4, anchor: "end" },
            { dx: 0, dy: -13, anchor: "middle" },
            { dx: 0, dy: 21, anchor: "middle" },
            { dx: 13, dy: -11, anchor: "start" },
            { dx: -13, dy: -11, anchor: "end" },
          ];

      let chosen: LabelPlacement | null = null;
      for (const cand of candidates) {
        const tx = pt.x + cand.dx;
        const ty = pt.y + cand.dy;
        const x1 =
          cand.anchor === "start"
            ? tx
            : cand.anchor === "end"
              ? tx - estW
              : tx - estW / 2;
        const x2 = x1 + estW;
        const y1 = ty - estH + 3;
        const y2 = ty + 3;

        // Keep strictly inside chart bounds
        if (x1 < padLeft + 2 || x2 > width - padRight + 28) continue;
        if (y1 < padTop + 16 || y2 > padTop + plotH - 2) continue;

        const box: RectBox = { x1, y1, x2, y2 };
        const collides = occupied.some((occ) => boxesOverlap(box, occ, 3));
        if (!collides) {
          chosen = cand;
          occupied.push(box);
          break;
        }
      }

      placementMap.set(pt.rivalry.id, chosen);
    });

    return rawPoints.map((pt) => ({
      ...pt,
      staticPlacement: placementMap.get(pt.rivalry.id) ?? null,
    }));
  }, [eligibleRivalries, minY, maxY, labeledIds, plotW, plotH]);

  const hoveredPoint =
    plottedPoints.find((p) => p.rivalry.id === hoveredId) ?? null;

  return (
    <section id="forces" className="py-10">
      <div className="max-w-2xl pb-6">
        <h2 className="broadsheet-heading text-[var(--foreground)]">
          Global syndicate loops versus single-league cauldrons
        </h2>
        <p className="broadsheet-body text-[var(--muted-foreground)] mt-2">
          {era === "2008-2026"
            ? "Across 19 seasons, IPL lifers tower along the single-league wall on the left (up to 160 balls), while early pioneers like Chris Gayle vs. Sunil Narine (206 balls across 4 circuits) and modern 5-league nomads stretch across the right."
            : "Two opposing structures create cricket's repeat matchups: compact domestic leagues that force relentless rematches on the left, and multi-continent ownership blocs chasing the same pairs across four or five tournaments on the right."}
        </p>
      </div>

      <div className="border border-[var(--border)] bg-[var(--card)]">
        <div className="px-5 py-3 border-b border-[var(--border)] bg-[var(--secondary)]/60 flex flex-wrap items-center justify-between gap-3">
          <p className="broadsheet-sm text-[var(--foreground)] tabular-nums">
            {hoveredPoint
              ? `${hoveredPoint.rivalry.batter} vs. ${hoveredPoint.rivalry.bowler}: ${hoveredPoint.rivalry.volumeHeadline} across ${hoveredPoint.rivalry.leaguesCount} ${hoveredPoint.rivalry.leaguesCount === 1 ? "league" : "leagues"} (${hoveredPoint.rivalry.leagues.map((l) => l.league).join(", ")}). Click dot for details.`
              : `Hover or click any of the ${eligibleRivalries.length} ball-counted rivalries below to inspect how league count drives delivery volume.`}
          </p>
          <div className="flex items-center gap-4 broadsheet-sm text-[var(--muted-foreground)] shrink-0">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-3 h-3 rounded-full bg-[#0F6A43]" />
              {era === "2008-2026"
                ? "Exact 2021-26 or Gayle-Narine peak"
                : "Exact 2021-26 split"}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-3 h-3 rounded-full border-2 border-[#111315] bg-white" />
              All-time / pre-2021 span
            </span>
          </div>
        </div>

        <div className="p-4 md:p-6 overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full min-w-[660px] h-auto select-none"
            role="img"
            aria-label="Scatter plot comparing franchise leagues crossed against documented franchise delivery volume."
          >
            <rect
              x={278}
              y={padTop}
              width={width - padRight - 278}
              height={plotH}
              fill="#F3F7F5"
              opacity={0.7}
            />

            <text
              x={padLeft + 10}
              y={padTop - 12}
              fill="#525866"
              fontSize="13"
              fontWeight="600"
              fontFamily="DM Sans, sans-serif"
            >
              Single-league cauldrons & IPL lifers
            </text>
            <text
              x={width - padRight}
              y={padTop - 12}
              textAnchor="end"
              fill="#0F6A43"
              fontSize="13"
              fontWeight="600"
              fontFamily="DM Sans, sans-serif"
            >
              Multi-league globetrotters (2-5 leagues)
            </text>

            {yTicks.map((val) => {
              const y = padTop + (1 - (val - minY) / (maxY - minY)) * plotH;
              return (
                <g key={val}>
                  <line
                    x1={padLeft}
                    x2={width - padRight}
                    y1={y}
                    y2={y}
                    stroke="#E2E5E9"
                    strokeWidth={1}
                  />
                  <text
                    x={padLeft - 12}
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

            {[1, 2, 3, 4, 5].map((lg) => {
              const x = padLeft + ((lg - 1) / 4) * plotW;
              return (
                <g key={lg}>
                  <line
                    x1={x}
                    x2={x}
                    y1={padTop}
                    y2={padTop + plotH}
                    stroke={lg === 2 ? "#CBD5E1" : "#ECEFF3"}
                    strokeDasharray={lg === 2 ? "4 4" : undefined}
                    strokeWidth={1}
                  />
                  <text
                    x={x}
                    y={padTop + plotH + 24}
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

            <line
              x1={padLeft}
              x2={width - padRight}
              y1={padTop + plotH}
              y2={padTop + plotH}
              stroke="#111315"
              strokeWidth={1.2}
            />

            {/* Layer 1: All plotted dots */}
            {plottedPoints.map(({ rivalry, x, y }) => {
              const isSolidAccent =
                rivalry.tier === "exact-2021-2026" ||
                (era === "2008-2026" && rivalry.id === "gayle-narine");
              const isHovered = hoveredId === rivalry.id;
              const dimmed = hoveredId !== null && !isHovered;

              return (
                <g
                  key={rivalry.id}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredId(rivalry.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => onSelectRivalry(rivalry)}
                  style={{
                    opacity: dimmed ? 0.25 : 1,
                    transition: "opacity 150ms cubic-bezier(0.22, 1, 0.36, 1)",
                  }}
                >
                  <circle cx={x} cy={y} r={14} fill="transparent" />
                  <circle
                    cx={x}
                    cy={y}
                    r={isHovered ? 8.5 : isSolidAccent ? 7 : 6}
                    fill={isSolidAccent ? "#0F6A43" : "#FFFFFF"}
                    stroke={isSolidAccent ? "#0F6A43" : "#111315"}
                    strokeWidth={isSolidAccent ? 2 : 2.2}
                  />
                </g>
              );
            })}

            {/* Layer 2: Collision-free static labels (rendered above all dots with crisp white halo) */}
            <g className="pointer-events-none">
              {plottedPoints.map(
                ({ rivalry, x, y, shortLabel, staticPlacement }) => {
                  const isHovered = hoveredId === rivalry.id;
                  if (hoveredId !== null && !isHovered) return null;

                  const placement = isHovered
                    ? staticPlacement ?? {
                        dx: rivalry.leaguesCount >= 4 ? -13 : 13,
                        dy: 4,
                        anchor:
                          rivalry.leaguesCount >= 4
                            ? ("end" as const)
                            : ("start" as const),
                      }
                    : staticPlacement;

                  if (!placement) return null;

                  const isSolidAccent =
                    rivalry.tier === "exact-2021-2026" ||
                    (era === "2008-2026" && rivalry.id === "gayle-narine");

                  return (
                    <text
                      key={`label-${rivalry.id}`}
                      x={x + placement.dx}
                      y={y + placement.dy}
                      textAnchor={placement.anchor}
                      fill={isHovered || isSolidAccent ? "#111315" : "#374151"}
                      fontSize="13"
                      fontWeight={isHovered || isSolidAccent ? "700" : "500"}
                      fontFamily="DM Sans, sans-serif"
                      stroke="#FFFFFF"
                      strokeWidth={4}
                      paintOrder="stroke"
                      strokeLinejoin="round"
                    >
                      {shortLabel}
                    </text>
                  );
                }
              )}
            </g>
          </svg>
        </div>

        {era === "2008-2026" && (
          <div className="px-5 py-2.5 border-t border-[var(--border)] bg-[var(--background)]/50 broadsheet-sm text-[var(--muted-foreground)]">
            Note: Chris Gayle vs. Dwayne Bravo (7 T20 dismissals across 5 leagues) is omitted from the ball-volume axis because an isolated franchise-only ball count is not published publicly.
          </div>
        )}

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
              18 springs of IPL lifers
            </p>
            <p className="broadsheet-sm text-[var(--muted-foreground)] mt-1">
              Because Indian internationals play solely in the IPL, national teammates like Kohli vs. Jadeja (160B) and Kohli vs. Ashwin (149B) built massive rivalries inside one tournament.
            </p>
          </div>
          <div className="p-5">
            <p className="broadsheet-body font-semibold text-[var(--foreground)]">
              Teammate flips from 2009 to 2026
            </p>
            <p className="broadsheet-sm text-[var(--muted-foreground)] mt-1">
              Pollard and Bravo started it in 2009 CLT20 before clashing in MI vs. CSK; in 2026, Pooran & Narine teamed up at TKR while Babar & Shadab united at Desert Vipers.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
