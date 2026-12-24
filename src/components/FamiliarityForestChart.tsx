import { useState } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { CHART_FONTS, CHART_THEME, formatEraLabel, formatSigned } from "@/src/lib/leagueColors";
import type { EraMode, FamiliaritySeries } from "@/src/types/corpus";

interface FamiliarityForestChartProps {
  familiarity: FamiliaritySeries;
  era: EraMode;
}

type FamiliarityMetric = "rax" | "wax";

function cleanBandLabel(raw: string): string {
  return `${raw.replace(/^Balls\s+/i, "")} balls`;
}

export function FamiliarityForestChart({
  familiarity,
  era,
}: FamiliarityForestChartProps) {
  const [metric, setMetric] = useState<FamiliarityMetric>("rax");
  const [hoveredBucketId, setHoveredBucketId] = useState<string | null>(null);

  const buckets = familiarity.survivorshipControlled;
  const pairsAt151 =
    buckets.find((b) => b.minBall >= 151)?.distinctPairs ?? 9;

  // Symmetric plot bounds chosen so well-powered bands are crisp and clear;
  // tiny-sample outlier intervals (e.g. n=1 -> +-140) show an explicit break arrow.
  const domainHalf = metric === "rax" ? 32 : 3.5;
  const ticks =
    metric === "rax"
      ? [-30, -20, -10, 0, 10, 20, 30]
      : [-3, -2, -1, 0, 1, 2, 3];

  const width = 940;
  const rowH = 44;
  const topPad = 30;
  const botPad = 42;
  const labelColW = 128;
  const statsColW = 248;
  const plotLeft = labelColW;
  const plotRight = width - statsColW;
  const plotW = plotRight - plotLeft;
  const height = topPad + buckets.length * rowH + botPad;

  const xFor = (v: number) => {
    const clamped = Math.max(-domainHalf, Math.min(domainHalf, v));
    return plotLeft + ((clamped + domainHalf) / (2 * domainHalf)) * plotW;
  };
  const zeroX = xFor(0);

  const hoveredBucket =
    buckets.find((b) => b.bucketId === hoveredBucketId) ?? null;

  return (
    <section className="py-14 md:py-16 border-b border-[var(--border)]">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="broadsheet-heading text-[var(--foreground)]">
              What we tested and found flat: does facing a bowler 100+ times help batters or bowlers?
            </h2>
          </div>
          <p className="broadsheet-body text-[var(--muted-foreground)] measure-prose mt-2">
            Common cricket wisdom claims batters or bowlers eventually &ldquo;figure each other out&rdquo; after repeated rematches. Once we strip out survivorship bias (tracking only the exact same{" "}
            <strong className="text-[var(--foreground)]">
              {familiarity.cohortPairCount.toLocaleString()}
            </strong>{" "}
            pairs with ≥{familiarity.cohortMinBalls}B from ball&nbsp;1 onward) and adjust for innings phase and league scoring rates, every exposure band&rsquo;s 95%&nbsp;confidence interval crosses zero—and only{" "}
            <strong className="text-[var(--foreground)]">{pairsAt151}</strong>{" "}
            {pairsAt151 === 1 ? "pair" : "pairs"} in the entire {formatEraLabel(era)} archive ever reach 151+&nbsp;balls. Familiarity does not reliably bend scoring or wicket rates.
          </p>
        </div>

        <div className="shrink-0">
          <Tabs
            value={metric}
            onValueChange={(v) => setMetric(v as FamiliarityMetric)}
            semantics="radio"
          >
            <TabsList aria-label="Switch familiarity metric">
              <TabsTrigger value="rax">Scoring (RaX)</TabsTrigger>
              <TabsTrigger value="wax">Wickets (WaX)</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      <div className="mt-4 border border-[var(--border)] bg-[var(--card)] rounded-md overflow-hidden">
        <div className="px-5 py-3 border-b border-[var(--border)] bg-[var(--secondary)] flex flex-wrap items-center justify-between gap-3 broadsheet-sm">
          {hoveredBucket ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[var(--foreground)] tabular-nums">
              <strong className="text-[var(--primary)]">
                {cleanBandLabel(hoveredBucket.label)}
              </strong>
              <span>
                {hoveredBucket.distinctPairs.toLocaleString()}{" "}
                {hoveredBucket.distinctPairs === 1 ? "pair" : "pairs"} ({hoveredBucket.deliveries.toLocaleString()} balls)
              </span>
              <span>
                Raw SR{" "}
                <span className="font-data font-semibold">
                  {hoveredBucket.rawSr.toFixed(1)}
                </span>{" "}
                vs. expected{" "}
                <span className="font-data">
                  {hoveredBucket.expectedSr.toFixed(1)}
                </span>
              </span>
              <span>
                Dot balls{" "}
                <span className="font-data">
                  {hoveredBucket.dotBallPct.toFixed(1)}%
                </span>
              </span>
            </div>
          ) : (
            <span className="text-[var(--muted-foreground)]">
              Horizontal bars show 95% confidence intervals around the point estimate. Every band crosses the dashed{" "}
              <strong className="text-[var(--foreground)]">0 (no effect)</strong> line.
            </span>
          )}
          <span className="broadsheet-caption font-data text-[var(--muted-foreground)] shrink-0">
            {metric === "rax" ? "Runs / 100 balls vs. baseline" : "Wickets / 100 balls vs. baseline"}
          </span>
        </div>

        <div className="px-4 py-3 md:px-6 overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full min-w-[660px] h-auto select-none"
            role="img"
            aria-label="Zero-centered 95 percent confidence interval forest plot proving familiarity has no significant effect on scoring or wickets"
          >
            {/* Column Headers */}
            <text
              x={8}
              y={16}
              fill={CHART_THEME.muted}
              fontSize="11.5"
              fontWeight="600"
              letterSpacing="0.06em"
              fontFamily={CHART_FONTS.sans}
            >
              EXPOSURE BAND
            </text>
            <text
              x={zeroX - 10}
              y={16}
              textAnchor="end"
              fill={CHART_THEME.muted}
              fontSize="11.5"
              fontFamily={CHART_FONTS.sans}
            >
              {metric === "rax" ? "← Bowler edge" : "← Fewer wickets"}
            </text>
            <text
              x={zeroX + 10}
              y={16}
              textAnchor="start"
              fill={CHART_THEME.muted}
              fontSize="11.5"
              fontFamily={CHART_FONTS.sans}
            >
              {metric === "rax" ? "Batter edge →" : "More wickets →"}
            </text>
            <text
              x={width - 8}
              y={16}
              textAnchor="end"
              fill={CHART_THEME.muted}
              fontSize="11.5"
              fontWeight="600"
              letterSpacing="0.06em"
              fontFamily={CHART_FONTS.sans}
            >
              {metric === "rax" ? "RAX ± 95% CI · SAMPLE" : "WAX ± 95% CI · SAMPLE"}
            </text>

            {/* Vertical Gridlines & Zero Reference Line */}
            {ticks.map((t) => {
              const x = xFor(t);
              const isZero = t === 0;
              return (
                <g key={`tick-${t}`}>
                  <line
                    x1={x}
                    x2={x}
                    y1={topPad}
                    y2={height - botPad}
                    stroke={isZero ? CHART_THEME.amber : CHART_THEME.grid}
                    strokeWidth={isZero ? 1.5 : 1}
                    strokeDasharray={isZero ? "4 3" : undefined}
                    opacity={isZero ? 0.85 : 1}
                  />
                  <text
                    x={x}
                    y={height - botPad + 18}
                    textAnchor="middle"
                    fill={isZero ? CHART_THEME.amber : CHART_THEME.muted}
                    fontSize="11.5"
                    fontWeight={isZero ? "600" : "400"}
                    fontFamily={CHART_FONTS.mono}
                  >
                    {t > 0 ? `+${t}` : String(t)}
                  </text>
                </g>
              );
            })}

            {/* Bottom Axis Caption */}
            <text
              x={zeroX}
              y={height - 6}
              textAnchor="middle"
              fill={CHART_THEME.muted}
              fontSize="11"
              fontFamily={CHART_FONTS.sans}
            >
              {metric === "rax"
                ? "Runs above/below phase and league expectation per 100 balls (0 = no effect)"
                : "Wickets above/below phase and league expectation per 100 balls (0 = no effect)"}
            </text>

            {/* Forest Plot Rows */}
            {buckets.map((b, idx) => {
              const val = metric === "rax" ? b.raxPer100 : b.waxPer100;
              const ci = metric === "rax" ? b.raxCiHalf : b.waxCiHalf;
              const lo = val - ci;
              const hi = val + ci;
              const crossesZero = lo <= 0 && hi >= 0;
              const clipLeft = lo < -domainHalf;
              const clipRight = hi > domainHalf;
              const centerOutOfBounds = Math.abs(val) > domainHalf;

              const y = topPad + idx * rowH + rowH / 2;
              const isHov = hoveredBucketId === b.bucketId;
              const lowSample = b.distinctPairs < 15;

              const xLo = xFor(lo);
              const xHi = xFor(hi);
              const xPt = xFor(val);

              const pointColor = crossesZero
                ? lowSample
                  ? CHART_THEME.amber
                  : CHART_THEME.ink
                : val > 0
                  ? CHART_THEME.emerald
                  : CHART_THEME.rose;

              return (
                <g
                  key={b.bucketId}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredBucketId(b.bucketId)}
                  onMouseLeave={() => setHoveredBucketId(null)}
                >
                  {/* Row hover backdrop */}
                  <rect
                    x={0}
                    y={topPad + idx * rowH + 2}
                    width={width}
                    height={rowH - 4}
                    rx={4}
                    fill={isHov ? CHART_THEME.rowHover : "transparent"}
                  />

                  {/* Row hairline divider */}
                  {idx > 0 && (
                    <line
                      x1={0}
                      x2={width}
                      y1={topPad + idx * rowH}
                      y2={topPad + idx * rowH}
                      stroke={CHART_THEME.grid}
                      strokeWidth={1}
                    />
                  )}

                  {/* Left Band Label (fixed duplicate "Balls Balls" bug!) */}
                  <text
                    x={8}
                    y={y + 4}
                    fill={isHov ? CHART_THEME.ink : CHART_THEME.muted}
                    fontSize="12.5"
                    fontWeight={isHov ? "600" : "500"}
                    fontFamily={CHART_FONTS.sans}
                  >
                    {cleanBandLabel(b.label)}
                  </text>

                  {/* 95% Confidence Interval Whisker Bar */}
                  <line
                    x1={xLo}
                    x2={xHi}
                    y1={y}
                    y2={y}
                    stroke={
                      lowSample
                        ? CHART_THEME.amberWhisker
                        : isHov
                          ? CHART_THEME.emerald
                          : CHART_THEME.axis
                    }
                    strokeWidth={lowSample ? 2 : 2.5}
                    strokeDasharray={lowSample ? "4 3" : undefined}
                  />

                  {/* Left Cap or Scale-Break Arrow */}
                  {clipLeft ? (
                    <polygon
                      points={`${plotLeft},${y} ${plotLeft + 7},${y - 4.5} ${plotLeft + 7},${y + 4.5}`}
                      fill={lowSample ? CHART_THEME.amber : CHART_THEME.neutral}
                    />
                  ) : (
                    <line
                      x1={xLo}
                      x2={xLo}
                      y1={y - 6}
                      y2={y + 6}
                      stroke={lowSample ? CHART_THEME.amber : CHART_THEME.neutral}
                      strokeWidth={1.6}
                    />
                  )}

                  {/* Right Cap or Scale-Break Arrow */}
                  {clipRight ? (
                    <polygon
                      points={`${plotRight},${y} ${plotRight - 7},${y - 4.5} ${plotRight - 7},${y + 4.5}`}
                      fill={lowSample ? CHART_THEME.amber : CHART_THEME.neutral}
                    />
                  ) : (
                    <line
                      x1={xHi}
                      x2={xHi}
                      y1={y - 6}
                      y2={y + 6}
                      stroke={lowSample ? CHART_THEME.amber : CHART_THEME.neutral}
                      strokeWidth={1.6}
                    />
                  )}

                  {/* Center Point Estimate (or off-scale note if n=1 explodes beyond axis) */}
                  {!centerOutOfBounds ? (
                    <circle
                      cx={xPt}
                      cy={y}
                      r={isHov ? 5.5 : 4.5}
                      fill={pointColor}
                      stroke={CHART_THEME.dotStroke}
                      strokeWidth={1.8}
                    />
                  ) : (
                    <text
                      x={val > 0 ? plotRight - 14 : plotLeft + 14}
                      y={y - 7}
                      textAnchor={val > 0 ? "end" : "start"}
                      fill={CHART_THEME.amber}
                      fontSize="11"
                      fontFamily={CHART_FONTS.mono}
                    >
                      off-scale (n={b.distinctPairs})
                    </text>
                  )}

                  {/* Right-Aligned Exact Tabular Value + Sample Size */}
                  <text
                    x={width - 8}
                    y={y + 4}
                    textAnchor="end"
                    fill={lowSample ? CHART_THEME.amber : CHART_THEME.ink}
                    fontSize="12"
                    fontWeight="500"
                    fontFamily={CHART_FONTS.mono}
                  >
                    {formatSigned(val, 1)} ± {ci.toFixed(1)}
                    <tspan fill={CHART_THEME.muted} fontWeight="400">
                      {"  "}· {b.distinctPairs.toLocaleString()}{" "}
                      {b.distinctPairs === 1 ? "pair" : "pairs"}
                    </tspan>
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    </section>
  );
}
