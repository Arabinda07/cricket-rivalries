import { useState, useMemo } from "react";
import {
  FRANCHISE_EXPLOSION_TIMELINE,
  LEAGUE_BY_CODE,
  type EraMode,
} from "@/src/data/franchiseData";

interface FranchiseExplosionChartProps {
  era: EraMode;
}

export function FranchiseExplosionChart({ era }: FranchiseExplosionChartProps) {
  const [selectedYear, setSelectedYear] = useState<number>(2023);

  const activePoint = useMemo(
    () =>
      FRANCHISE_EXPLOSION_TIMELINE.find((p) => p.year === selectedYear) ??
      FRANCHISE_EXPLOSION_TIMELINE[FRANCHISE_EXPLOSION_TIMELINE.length - 1],
    [selectedYear]
  );

  // SVG step-area chart coordinates (960 x 260)
  const width = 960;
  const height = 256;
  const padLeft = 48;
  const padRight = 24;
  const padTop = 30;
  const padBottom = 40;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const maxLeagues = 12;

  const points = useMemo(() => {
    return FRANCHISE_EXPLOSION_TIMELINE.map((pt, idx) => {
      const x =
        padLeft +
        (idx / (FRANCHISE_EXPLOSION_TIMELINE.length - 1)) * plotW;
      const y = padTop + (1 - pt.activeCount / maxLeagues) * plotH;
      return { ...pt, x, y };
    });
  }, [plotW, plotH]);

  // Build crisp step line & area fill paths
  const { linePath, areaPath } = useMemo(() => {
    if (points.length === 0) return { linePath: "", areaPath: "" };
    const lineSegs: string[] = [`M ${points[0].x} ${points[0].y}`];
    for (let i = 1; i < points.length; i++) {
      lineSegs.push(`H ${points[i].x}`);
      lineSegs.push(`V ${points[i].y}`);
    }
    const lineStr = lineSegs.join(" ");
    const baseY = padTop + plotH;
    const areaStr = `${lineStr} L ${points[points.length - 1].x} ${baseY} L ${points[0].x} ${baseY} Z`;
    return { linePath: lineStr, areaPath: areaStr };
  }, [points, padTop, plotH]);

  const x2021 = points.find((p) => p.year === 2021)?.x ?? padLeft;
  const endX = points[points.length - 1]?.x ?? width - padRight;

  return (
    <section id="explosion" className="pt-6 pb-10 border-b border-[var(--border)]">
      <div className="max-w-2xl pb-6">
        <h2 className="broadsheet-heading text-[var(--foreground)]">
          From one league in 2008 to a year-round global circuit
        </h2>
        <p className="broadsheet-body text-[var(--muted-foreground)] mt-2">
          Active global Men's franchise leagues grew from the inaugural IPL in 2008 to a peak of 11 circuits in 2023-2024. Click or hover any year to inspect which leagues launched, folded, or reshaped player matchups.
        </p>
      </div>

      <div className="border border-[var(--border)] bg-[var(--card)]">
        {/* Top wave summary strip */}
        <div className="px-5 py-3 border-b border-[var(--border)] bg-[var(--secondary)]/60 flex flex-wrap items-center justify-between gap-3 broadsheet-sm">
          <span className="font-medium text-[var(--foreground)] tabular-nums">
            {activePoint.year}: {activePoint.activeCount}{" "}
            {activePoint.activeCount === 1
              ? "active franchise league"
              : "active franchise leagues"}{" "}
            · {activePoint.wave}
          </span>
          <span className="text-[var(--muted-foreground)]">
            {era === "2021-2026"
              ? "Shaded zone marks the active 2021-2026 audit window"
              : "Includes IPL, 9 active global leagues, CLT20, MSL, and GT20 Canada"}
          </span>
        </div>

        {/* SVG Step-Area Chart */}
        <div className="px-4 pt-5 pb-2 md:px-6 overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full min-w-[660px] h-auto select-none"
            role="img"
            aria-label="Step chart showing active global Men's franchise cricket leagues growing from 1 in 2008 to 11 in 2023-2024 and 10 in 2025-2026."
          >
            {/* Shaded 2021-2026 Hyper-Franchise window */}
            <rect
              x={x2021}
              y={padTop}
              width={endX - x2021}
              height={plotH}
              fill={era === "2021-2026" ? "#E9F3EE" : "#F3F7F5"}
              opacity={era === "2021-2026" ? 0.9 : 0.6}
            />
            <line
              x1={x2021}
              x2={x2021}
              y1={padTop}
              y2={padTop + plotH}
              stroke="#0F6A43"
              strokeDasharray="4 4"
              strokeWidth={1.2}
            />
            <text
              x={x2021 + 8}
              y={padTop + 15}
              fill="#0F6A43"
              fontSize="13"
              fontWeight="600"
              fontFamily="DM Sans, sans-serif"
            >
              2021-2026 multi-club boom
            </text>

            {/* Horizontal grid lines */}
            {[0, 3, 6, 9, 12].map((val) => {
              const y = padTop + (1 - val / maxLeagues) * plotH;
              return (
                <g key={val}>
                  <line
                    x1={padLeft}
                    x2={width - padRight}
                    y1={y}
                    y2={y}
                    stroke={val === 0 ? "#111315" : "#E2E5E9"}
                    strokeWidth={val === 0 ? 1.2 : 1}
                  />
                  <text
                    x={padLeft - 10}
                    y={y + 4}
                    textAnchor="end"
                    fill="#525866"
                    fontSize="13"
                    fontFamily="DM Sans, sans-serif"
                    className="tabular-nums"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {/* Area & step line */}
            <path d={areaPath} fill="#0F6A43" opacity={0.11} />
            <path
              d={linePath}
              fill="none"
              stroke="#111315"
              strokeWidth={2.2}
              strokeLinejoin="round"
            />

            {/* Interactive year points */}
            {points.map((pt) => {
              const isSelected = pt.year === selectedYear;
              const isMilestone =
                pt.launched.length > 0 || pt.retired.length > 0 || pt.year === 2026;
              const showYearLabel =
                pt.year === 2008 ||
                pt.year === 2009 ||
                pt.year === 2013 ||
                pt.year === 2016 ||
                pt.year === 2018 ||
                pt.year === 2021 ||
                pt.year === 2023 ||
                pt.year === 2026 ||
                isSelected;

              return (
                <g
                  key={pt.year}
                  className="cursor-pointer"
                  onMouseEnter={() => setSelectedYear(pt.year)}
                  onClick={() => setSelectedYear(pt.year)}
                >
                  <rect
                    x={pt.x - 20}
                    y={padTop}
                    width={40}
                    height={plotH + 34}
                    fill="transparent"
                  />
                  {isSelected && (
                    <line
                      x1={pt.x}
                      x2={pt.x}
                      y1={pt.y}
                      y2={padTop + plotH}
                      stroke="#0F6A43"
                      strokeWidth={1.5}
                      opacity={0.5}
                    />
                  )}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? 6.5 : isMilestone ? 4.5 : 3}
                    fill={
                      isSelected
                        ? "#0F6A43"
                        : isMilestone
                          ? "#111315"
                          : "#FFFFFF"
                    }
                    stroke={isSelected ? "#0F6A43" : "#111315"}
                    strokeWidth={1.8}
                  />
                  {isSelected && (
                    <text
                      x={pt.x}
                      y={pt.y - 12}
                      textAnchor="middle"
                      fill="#0F6A43"
                      fontSize="13"
                      fontWeight="700"
                      fontFamily="DM Sans, sans-serif"
                      className="tabular-nums"
                    >
                      {pt.activeCount}
                    </text>
                  )}
                  {showYearLabel && (
                    <text
                      x={pt.x}
                      y={padTop + plotH + 22}
                      textAnchor="middle"
                      fill={isSelected ? "#0F6A43" : "#525866"}
                      fontSize="13"
                      fontWeight={isSelected ? "700" : "500"}
                      fontFamily="DM Sans, sans-serif"
                      className="tabular-nums"
                    >
                      {pt.year}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected year milestone detail band */}
        <div className="border-t border-[var(--border)] px-5 py-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start bg-[var(--background)]/50">
          <div className="lg:col-span-7">
            <p className="broadsheet-body font-semibold text-[var(--foreground)]">
              {activePoint.year}: {activePoint.headline}
            </p>
            <p className="broadsheet-sm text-[var(--muted-foreground)] mt-1">
              {activePoint.detail}
            </p>
          </div>

          <div className="lg:col-span-5 lg:border-l lg:border-[var(--border)] lg:pl-5 space-y-1.5">
            <p className="broadsheet-sm font-medium text-[var(--foreground)] tabular-nums">
              Active circuits in {activePoint.year} ({activePoint.activeCount})
            </p>
            <p className="broadsheet-sm text-[var(--muted-foreground)] leading-relaxed">
              {activePoint.activeLeagues.map((code, idx) => {
                const isNew = activePoint.launched.includes(code);
                return (
                  <span key={code}>
                    <span
                      className={
                        isNew ? "font-semibold text-[var(--primary)]" : ""
                      }
                    >
                      {code}
                      {isNew ? " (debut)" : ""}
                    </span>
                    {idx < activePoint.activeLeagues.length - 1 ? " · " : ""}
                  </span>
                );
              })}
            </p>
            {activePoint.retired.length > 0 && (
              <p className="broadsheet-sm text-[#9F1239]">
                Final season:{" "}
                {activePoint.retired
                  .map((c) => LEAGUE_BY_CODE[c].name)
                  .join(", ")}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
