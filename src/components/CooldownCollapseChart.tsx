import { useMemo, useState } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { CHART_FONTS, CHART_THEME } from "@/src/lib/leagueColors";
import type { CooldownYearPoint, EraMode } from "@/src/types/corpus";

interface CooldownCollapseChartProps {
  timeline: CooldownYearPoint[];
  era: EraMode;
}

export function CooldownCollapseChart({
  timeline,
  era,
}: CooldownCollapseChartProps) {
  const [mode, setMode] = useState<"rematches" | "share">("rematches");
  const [selectedYear, setSelectedYear] = useState<number>(2025);

  // Always preserve the full 2008-2026 historical arc so the 87x surge is never erased.
  // When era === "2021-2026", highlight the Modern Era window visually on the chart.
  const activePoint =
    timeline.find((p) => p.year === selectedYear) ?? timeline[timeline.length - 1];

  const width = 980;
  const padLeft = 64;
  const padRight = 28;
  const plotW = width - padLeft - padRight;

  // Synchronized 2-panel vertical geometry (zero dual-axis collision)
  const topPanelTop = 34;
  const topPanelH = 172;
  const topPanelBottom = topPanelTop + topPanelH;

  const panelGap = 46;
  const botPanelTop = topPanelBottom + panelGap;
  const botPanelH = 128;
  const botPanelBottom = botPanelTop + botPanelH;
  const totalHeight = botPanelBottom + 36;

  const n = Math.max(1, timeline.length);
  const slotW = plotW / n;
  const barW = Math.min(28, Math.max(12, slotW * 0.62));
  const xCenter = (idx: number) => padLeft + (idx + 0.5) * slotW;

  const maxRematches = 2000;
  const maxDays = 420;
  const maxBalls = useMemo(() => {
    const peak = Math.max(
      10000,
      ...timeline.map(
        (p) => p.crossNationalFranchiseBalls + p.crossNationalT20IBalls
      )
    );
    return Math.ceil(peak / 10000) * 10000;
  }, [timeline]);

  const yRematch = (v: number) =>
    topPanelTop + (1 - Math.min(maxRematches, v) / maxRematches) * topPanelH;
  const yBall = (v: number) =>
    topPanelTop + (1 - Math.min(maxBalls, v) / maxBalls) * topPanelH;
  const yDays = (days: number) =>
    botPanelTop + (1 - Math.min(maxDays, days) / maxDays) * botPanelH;
  const yShare = (pct: number) =>
    botPanelTop + (1 - Math.min(100, Math.max(0, pct)) / 100) * botPanelH;

  const modernStartIdx = timeline.findIndex((p) => p.year >= 2021);
  const modernBandX =
    modernStartIdx >= 0 ? padLeft + modernStartIdx * slotW : padLeft;
  const modernBandW =
    modernStartIdx >= 0 ? (timeline.length - modernStartIdx) * slotW : 0;

  const { annualLine, crossLeagueLine, iqrPolygon, shareLine, shareArea } =
    useMemo(() => {
      const annSegs: string[] = [];
      const xlSegs: string[] = [];
      const shareSegs: string[] = [];
      const iqrUpper: string[] = [];
      const iqrLower: string[] = [];

      timeline.forEach((pt, i) => {
        const cx = xCenter(i);
        if (pt.medianCooldownDays !== null) {
          annSegs.push(
            `${annSegs.length === 0 ? "M" : "L"} ${cx.toFixed(1)} ${yDays(pt.medianCooldownDays).toFixed(1)}`
          );
        }
        if (pt.crossLeagueMedianDays !== null) {
          xlSegs.push(
            `${xlSegs.length === 0 ? "M" : "L"} ${cx.toFixed(1)} ${yDays(pt.crossLeagueMedianDays).toFixed(1)}`
          );
        }
        if (pt.p25CooldownDays !== null && pt.p75CooldownDays !== null) {
          iqrUpper.push(`${cx.toFixed(1)},${yDays(pt.p75CooldownDays).toFixed(1)}`);
          iqrLower.unshift(`${cx.toFixed(1)},${yDays(pt.p25CooldownDays).toFixed(1)}`);
        }
        shareSegs.push(
          `${shareSegs.length === 0 ? "M" : "L"} ${cx.toFixed(1)} ${yShare(pt.franchiseShareOfT20Pct).toFixed(1)}`
        );
      });

      const firstX = xCenter(0).toFixed(1);
      const lastX = xCenter(timeline.length - 1).toFixed(1);
      const shareBaseY = yShare(0).toFixed(1);

      return {
        annualLine: annSegs.join(" "),
        crossLeagueLine: xlSegs.join(" "),
        iqrPolygon:
          iqrUpper.length >= 2 ? [...iqrUpper, ...iqrLower].join(" ") : "",
        shareLine: shareSegs.join(" "),
        shareArea:
          shareSegs.length >= 2
            ? `${shareSegs.join(" ")} L ${lastX} ${shareBaseY} L ${firstX} ${shareBaseY} Z`
            : "",
      };
    }, [timeline, slotW]);

  const activeIdx = timeline.findIndex((p) => p.year === activePoint?.year);
  const activeCx = activeIdx >= 0 ? xCenter(activeIdx) : null;

  const idx2011 = timeline.findIndex((p) => p.year === 2011);
  const idx2023 = timeline.findIndex((p) => p.year === 2023);
  const idx2025 = timeline.findIndex((p) => p.year === 2025);

  return (
    <section className="py-14 md:py-16 border-b border-[var(--border)]">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6">
        <div className="measure-prose">
          <h2 className="broadsheet-heading text-[var(--foreground)]">
            {mode === "rematches"
              ? "Cross-league rematches surged 87× while annual waits stayed flat"
              : "Cross-national franchise volume versus T20 Internationals"}
          </h2>
          <p className="broadsheet-body text-[var(--muted-foreground)] mt-2">
            {mode === "rematches"
              ? "Single-league rivalries still wait roughly a full year (~357\u00a0days) to meet again. What actually changed is volume: rematches across different leagues jumped from 21 in\u00a02011 to 1,830 in\u00a02025, repeating every 169 to 237\u00a0days."
              : "Comparing cross-national franchise deliveries directly against T20I deliveries between players on the franchise circuit each calendar year, paired with the franchise share curve below."}
          </p>
        </div>

        <Tabs
          value={mode}
          onValueChange={(v) => setMode(v as "rematches" | "share")}
          semantics="radio"
        >
          <TabsList aria-label="Switch timeline metric">
            <TabsTrigger value="rematches">Cross-league rematches</TabsTrigger>
            <TabsTrigger value="share">T20 volume &amp; share</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="border border-[var(--border)] bg-[var(--card)] rounded-md overflow-hidden">
        {/* Live Synchronized Year Readout */}
        <div className="px-5 py-3.5 border-b border-[var(--border)] bg-[var(--secondary)] flex flex-wrap items-center justify-between gap-3 broadsheet-sm">
          {activePoint && (
            <span className="font-medium text-[var(--foreground)] tabular-nums">
              <span className="font-data font-semibold text-[var(--primary)]">
                {activePoint.year}
              </span>{" "}
              ({activePoint.activeLeagues} active leagues):{" "}
              {mode === "rematches" ? (
                <>
                  <strong className="text-[var(--foreground)]">
                    {activePoint.crossLeagueRematches.toLocaleString()} cross-league rematches
                  </strong>
                  {activePoint.crossLeagueMedianDays !== null
                    ? ` · ${activePoint.crossLeagueMedianDays}d cross-league median vs. ${activePoint.medianCooldownDays ?? "—"}d single-league`
                    : " · Pre-multi-league baseline"}
                </>
              ) : (
                <>
                  <strong className="text-[var(--primary)]">
                    {activePoint.franchiseShareOfT20Pct}% franchise share
                  </strong>{" "}
                  · {activePoint.crossNationalFranchiseBalls.toLocaleString()}B franchise vs.{" "}
                  {activePoint.crossNationalT20IBalls.toLocaleString()}B T20I
                </>
              )}
            </span>
          )}

          <div className="flex flex-wrap items-center gap-4 text-[var(--muted-foreground)] broadsheet-caption">
            {mode === "rematches" ? (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-[var(--chart-emerald-bar)] inline-block rounded-[2px]" />
                  Rematches/yr
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-0.5 bg-[var(--chart-emerald)] inline-block" />
                  Cross-league wait
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-0.5 border-t-2 border-dashed border-[var(--chart-muted)] inline-block" />
                  Same-league wait (IQR shaded)
                </span>
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-[var(--chart-emerald-bar)] inline-block rounded-[2px]" />
                  Franchise balls
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-[var(--chart-slate-bar)] inline-block rounded-[2px]" />
                  T20I balls
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-0.5 bg-[var(--chart-emerald)] inline-block" />
                  Franchise share %
                </span>
              </>
            )}
          </div>
        </div>

        <div className="px-4 pt-4 pb-2 md:px-6 overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${totalHeight}`}
            className="w-full min-w-[680px] h-auto select-none"
            role="img"
            aria-label="Synchronized two-panel 2008 to 2026 timeline of cross-league rematch volume and median wait days"
          >
            {/* Modern Era (2021-2026) subtle highlight bracket when active */}
            {era === "2021-2026" && modernBandW > 0 && (
              <g>
                <rect
                  x={modernBandX}
                  y={topPanelTop - 4}
                  width={modernBandW}
                  height={topPanelH + 4}
                  fill={CHART_THEME.emeraldBand}
                />
                <rect
                  x={modernBandX}
                  y={botPanelTop - 4}
                  width={modernBandW}
                  height={botPanelH + 4}
                  fill={CHART_THEME.emeraldBand}
                />
                <line
                  x1={modernBandX}
                  x2={modernBandX}
                  y1={topPanelTop - 4}
                  y2={botPanelBottom}
                  stroke={CHART_THEME.emeraldRail}
                  strokeDasharray="3 3"
                />
                <text
                  x={modernBandX + 6}
                  y={topPanelTop + 10}
                  fill={CHART_THEME.emerald}
                  fontSize="11"
                  fontWeight="600"
                  letterSpacing="0.06em"
                  fontFamily={CHART_FONTS.sans}
                  opacity={0.9}
                >
                  MODERN ERA (2021–2026)
                </text>
              </g>
            )}

            {/* === TOP PANEL HEADER === */}
            <text
              x={padLeft}
              y={16}
              fill={CHART_THEME.ink}
              fontSize="12"
              fontWeight="600"
              fontFamily={CHART_FONTS.sans}
            >
              {mode === "rematches"
                ? "1. Annual cross-league rematches (count)"
                : "1. Cross-national T20 volume (legal balls per year)"}
            </text>

            {/* Top Panel Y Gridlines & Ticks */}
            {mode === "rematches"
              ? [0, 500, 1000, 1500, 2000].map((v) => {
                  const y = yRematch(v);
                  return (
                    <g key={`top-rem-${v}`}>
                      <line
                        x1={padLeft}
                        x2={width - padRight}
                        y1={y}
                        y2={y}
                        stroke={v === 0 ? CHART_THEME.axis : CHART_THEME.grid}
                        strokeWidth={v === 0 ? 1.2 : 1}
                      />
                      <text
                        x={padLeft - 10}
                        y={y + 4}
                        textAnchor="end"
                        fill={CHART_THEME.muted}
                        fontSize="11.5"
                        fontFamily={CHART_FONTS.mono}
                      >
                        {v === 0 ? "0" : v.toLocaleString()}
                      </text>
                    </g>
                  );
                })
              : [0, 0.25, 0.5, 0.75, 1].map((frac) => {
                  const val = frac * maxBalls;
                  const y = yBall(val);
                  return (
                    <g key={`top-ball-${frac}`}>
                      <line
                        x1={padLeft}
                        x2={width - padRight}
                        y1={y}
                        y2={y}
                        stroke={frac === 0 ? CHART_THEME.axis : CHART_THEME.grid}
                        strokeWidth={frac === 0 ? 1.2 : 1}
                      />
                      <text
                        x={padLeft - 10}
                        y={y + 4}
                        textAnchor="end"
                        fill={CHART_THEME.muted}
                        fontSize="11.5"
                        fontFamily={CHART_FONTS.mono}
                      >
                        {Math.round(val / 1000)}k
                      </text>
                    </g>
                  );
                })}

            {/* Top Panel Bars (strictly padded inside xCenter, zero clipping) */}
            {timeline.map((pt, i) => {
              const cx = xCenter(i);
              const isSelected = pt.year === activePoint?.year;
              const dimmed = era === "2021-2026" && pt.year < 2021 && !isSelected;

              if (mode === "rematches") {
                const h = (pt.crossLeagueRematches / maxRematches) * topPanelH;
                return (
                  <rect
                    key={`bar-${pt.year}`}
                    x={cx - barW / 2}
                    y={topPanelBottom - h}
                    width={barW}
                    height={Math.max(0, h)}
                    fill={isSelected ? CHART_THEME.emerald : CHART_THEME.emeraldBar}
                    opacity={isSelected ? 1 : dimmed ? 0.45 : 0.82}
                    rx={2}
                  />
                );
              }

              const frH = (pt.crossNationalFranchiseBalls / maxBalls) * topPanelH;
              const t20H = (pt.crossNationalT20IBalls / maxBalls) * topPanelH;
              return (
                <g key={`stack-${pt.year}`}>
                  <rect
                    x={cx - barW / 2}
                    y={topPanelBottom - frH}
                    width={barW}
                    height={frH}
                    fill={isSelected ? CHART_THEME.emerald : CHART_THEME.emeraldBar}
                    opacity={isSelected ? 1 : dimmed ? 0.5 : 0.86}
                  />
                  <rect
                    x={cx - barW / 2}
                    y={topPanelBottom - frH - t20H}
                    width={barW}
                    height={t20H}
                    fill={CHART_THEME.slateBar}
                    opacity={isSelected ? 0.95 : dimmed ? 0.45 : 0.78}
                    rx={1.5}
                  />
                </g>
              );
            })}

            {/* Direct Milestone Callouts in Rematches Mode */}
            {mode === "rematches" && (
              <g fontFamily={CHART_FONTS.mono} fontSize="11">
                {idx2011 >= 0 && (
                  <g>
                    <line
                      x1={xCenter(idx2011)}
                      x2={xCenter(idx2011)}
                      y1={yRematch(timeline[idx2011].crossLeagueRematches) - 4}
                      y2={yRematch(timeline[idx2011].crossLeagueRematches) - 24}
                      stroke={CHART_THEME.muted}
                      strokeWidth={1}
                    />
                    <text
                      x={xCenter(idx2011)}
                      y={yRematch(timeline[idx2011].crossLeagueRematches) - 28}
                      textAnchor="middle"
                      fill={CHART_THEME.muted}
                    >
                      2011: {timeline[idx2011].crossLeagueRematches}
                    </text>
                  </g>
                )}
                {idx2023 >= 0 && (
                  <g>
                    <text
                      x={xCenter(idx2023) - 6}
                      y={yRematch(timeline[idx2023].crossLeagueRematches) - 10}
                      textAnchor="end"
                      fill={CHART_THEME.amber}
                      fontWeight="600"
                    >
                      SA20 / ILT20 / MLC → {timeline[idx2023].crossLeagueRematches.toLocaleString()}
                    </text>
                  </g>
                )}
                {idx2025 >= 0 && (
                  <text
                    x={xCenter(idx2025)}
                    y={yRematch(timeline[idx2025].crossLeagueRematches) - 8}
                    textAnchor="middle"
                    fill={CHART_THEME.emerald}
                    fontWeight="600"
                  >
                    {timeline[idx2025].crossLeagueRematches.toLocaleString()}
                  </text>
                )}
              </g>
            )}

            {/* === BOTTOM PANEL HEADER === */}
            <text
              x={padLeft}
              y={botPanelTop - 14}
              fill={CHART_THEME.ink}
              fontSize="12"
              fontWeight="600"
              fontFamily={CHART_FONTS.sans}
            >
              {mode === "rematches"
                ? "2. Median days between repeat meetings (annual cycle stays flat near 357d)"
                : "2. Franchise share of cross-national T20 deliveries (%)"}
            </text>

            {/* Bottom Panel Y Gridlines & Series */}
            {mode === "rematches" ? (
              <>
                {[0, 180, 365].map((d) => {
                  const y = yDays(d);
                  return (
                    <g key={`bot-day-${d}`}>
                      <line
                        x1={padLeft}
                        x2={width - padRight}
                        y1={y}
                        y2={y}
                        stroke={d === 0 ? CHART_THEME.axis : CHART_THEME.grid}
                        strokeWidth={d === 0 ? 1.2 : 1}
                        strokeDasharray={d === 365 ? "2 3" : undefined}
                      />
                      <text
                        x={padLeft - 10}
                        y={y + 4}
                        textAnchor="end"
                        fill={CHART_THEME.muted}
                        fontSize="11.5"
                        fontFamily={CHART_FONTS.mono}
                      >
                        {d === 365 ? "365d" : `${d}d`}
                      </text>
                    </g>
                  );
                })}

                {/* Interquartile Range (p25–p75) Ribbon */}
                {iqrPolygon && (
                  <polygon
                    points={iqrPolygon}
                    fill={CHART_THEME.iqrBand}
                  />
                )}

                <path
                  d={annualLine}
                  fill="none"
                  stroke={CHART_THEME.muted}
                  strokeWidth={1.8}
                  strokeDasharray="4 3"
                />
                <path
                  d={crossLeagueLine}
                  fill="none"
                  stroke={CHART_THEME.emerald}
                  strokeWidth={2.4}
                  strokeLinejoin="round"
                />

                {/* Direct end-of-line series labels */}
                <text
                  x={width - padRight - 2}
                  y={yDays(timeline[timeline.length - 1]?.medianCooldownDays ?? 356) - 7}
                  textAnchor="end"
                  fill={CHART_THEME.muted}
                  fontSize="11"
                  fontWeight="600"
                  fontFamily={CHART_FONTS.sans}
                >
                  Same-league (~357d)
                </text>
                <text
                  x={width - padRight - 2}
                  y={yDays(timeline[timeline.length - 1]?.crossLeagueMedianDays ?? 218) + 15}
                  textAnchor="end"
                  fill={CHART_THEME.emerald}
                  fontSize="11"
                  fontWeight="600"
                  fontFamily={CHART_FONTS.sans}
                >
                  Cross-league (~218d)
                </text>
              </>
            ) : (
              <>
                {[0, 50, 100].map((pct) => {
                  const y = yShare(pct);
                  return (
                    <g key={`bot-share-${pct}`}>
                      <line
                        x1={padLeft}
                        x2={width - padRight}
                        y1={y}
                        y2={y}
                        stroke={
                          pct === 50
                            ? CHART_THEME.amber
                            : pct === 0
                              ? CHART_THEME.axis
                              : CHART_THEME.grid
                        }
                        strokeWidth={pct === 0 ? 1.2 : 1}
                        strokeDasharray={pct === 50 ? "4 3" : undefined}
                        opacity={pct === 50 ? 0.65 : 1}
                      />
                      <text
                        x={padLeft - 10}
                        y={y + 4}
                        textAnchor="end"
                        fill={pct === 50 ? CHART_THEME.amber : CHART_THEME.muted}
                        fontSize="11.5"
                        fontFamily={CHART_FONTS.mono}
                      >
                        {pct}%
                      </text>
                    </g>
                  );
                })}
                {shareArea && (
                  <path d={shareArea} fill={CHART_THEME.emeraldArea} />
                )}
                <path
                  d={shareLine}
                  fill="none"
                  stroke={CHART_THEME.emerald}
                  strokeWidth={2.4}
                  strokeLinejoin="round"
                />
                <text
                  x={padLeft + 6}
                  y={yShare(50) - 5}
                  fill={CHART_THEME.amber}
                  fontSize="11"
                  fontWeight="600"
                  fontFamily={CHART_FONTS.sans}
                  opacity={0.85}
                >
                  50% parity line
                </text>
              </>
            )}

            {/* Synchronized Vertical Hover Crosshair */}
            {activeCx !== null && (
              <line
                x1={activeCx}
                x2={activeCx}
                y1={topPanelTop}
                y2={botPanelBottom}
                stroke={CHART_THEME.crosshair}
                strokeWidth={1}
                strokeDasharray="2 2"
                pointerEvents="none"
              />
            )}

            {/* Interactive Year Columns & Nodes */}
            {timeline.map((pt, i) => {
              const cx = xCenter(i);
              const isSelected = pt.year === activePoint?.year;
              const showLabel =
                pt.year % 2 === 0 || pt.year === 2025 || isSelected;

              return (
                <g
                  key={`col-${pt.year}`}
                  className="cursor-pointer"
                  onMouseEnter={() => setSelectedYear(pt.year)}
                  onClick={() => setSelectedYear(pt.year)}
                >
                  <rect
                    x={cx - slotW / 2}
                    y={topPanelTop}
                    width={slotW}
                    height={botPanelBottom - topPanelTop + 30}
                    fill="transparent"
                  />

                  {mode === "rematches" && pt.crossLeagueMedianDays !== null && (
                    <circle
                      cx={cx}
                      cy={yDays(pt.crossLeagueMedianDays)}
                      r={isSelected ? 5.2 : 3.2}
                      fill={isSelected ? CHART_THEME.emerald : CHART_THEME.surface}
                      stroke={CHART_THEME.emerald}
                      strokeWidth={2}
                    />
                  )}

                  {mode === "share" && (
                    <circle
                      cx={cx}
                      cy={yShare(pt.franchiseShareOfT20Pct)}
                      r={isSelected ? 5.2 : 3.2}
                      fill={isSelected ? CHART_THEME.emerald : CHART_THEME.surface}
                      stroke={CHART_THEME.emerald}
                      strokeWidth={2}
                    />
                  )}

                  {showLabel && (
                    <text
                      x={cx}
                      y={botPanelBottom + 22}
                      textAnchor="middle"
                      fill={isSelected ? CHART_THEME.emerald : CHART_THEME.muted}
                      fontSize="11.5"
                      fontWeight={isSelected ? "600" : "400"}
                      fontFamily={CHART_FONTS.mono}
                    >
                      {pt.year}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    </section>
  );
}
