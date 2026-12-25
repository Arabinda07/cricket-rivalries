import { useEffect, useMemo, useRef, useState } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import {
  CHART_FONTS,
  CHART_THEME,
  effectiveLeagueColor,
  formatEraLabel,
  resolveCssToken,
} from "@/src/lib/leagueColors";
import { useTheme } from "@/src/lib/theme";
import type {
  CrossoverScatterPoint,
  EraMode,
  ScopeMode,
} from "@/src/types/corpus";

interface CrossoverScatterCanvasProps {
  points: CrossoverScatterPoint[];
  era: EraMode;
  scope: ScopeMode;
  onSelectPair: (batterId: string, bowlerId: string) => void;
}

type FormatCompareMode = "t20" | "all-intl";
type SpreadTier = "all" | "single" | "mid" | "high" | "global";

interface AxisScale {
  (v: number): number;
  domainMax: number;
  kind: "linear" | "symlog";
}

interface PlottedDot {
  idx: number;
  point: CrossoverScatterPoint;
  zone: "strip" | "main";
  cx: number;
  cy: number;
  r: number;
  color: string;
  tier: Exclude<SpreadTier, "all">;
}

interface PlacedLabelBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

interface ResolvedLabel {
  text: string;
  tx: number;
  ty: number;
  align: CanvasTextAlign;
  cx: number;
  cy: number;
  zone: "strip" | "main";
}

function createLinearScale(
  domainMax: number,
  rangeStart: number,
  rangeEnd: number
): AxisScale {
  const safeMax = Math.max(1, domainMax);
  const span = rangeEnd - rangeStart;
  const fn = ((v: number) =>
    rangeStart + (Math.max(0, v) / safeMax) * span) as AxisScale;
  fn.domainMax = safeMax;
  fn.kind = "linear";
  return fn;
}

function createSymlogScale(
  domainMax: number,
  rangeStart: number,
  rangeEnd: number,
  constant = 20
): AxisScale {
  const safeMax = Math.max(1, domainMax);
  const logMax = Math.log1p(safeMax / constant);
  const span = rangeEnd - rangeStart;
  const fn = ((v: number) => {
    const t = Math.log1p(Math.max(0, v) / constant) / logMax;
    return rangeStart + t * span;
  }) as AxisScale;
  fn.domainMax = safeMax;
  fn.kind = "symlog";
  return fn;
}

function spreadTierFor(eff: number): Exclude<SpreadTier, "all"> {
  if (eff >= 3.2) return "global";
  if (eff >= 2.2) return "high";
  if (eff >= 1.4) return "mid";
  return "single";
}

function deterministicUnit(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

function overlaps(a: PlacedLabelBox, b: PlacedLabelBox, pad = 4): boolean {
  return !(
    a.x2 + pad < b.x1 ||
    a.x1 - pad > b.x2 ||
    a.y2 + pad < b.y1 ||
    a.y1 - pad > b.y2
  );
}

function shortSurname(full: string): string {
  const parts = full.trim().split(/\s+/);
  return parts[parts.length - 1] ?? full;
}

function niceLinearStep(maxVal: number, targetTicks = 5): number[] {
  const rawStep = maxVal / targetTicks;
  const mag = Math.pow(10, Math.floor(Math.log10(Math.max(1, rawStep))));
  const norm = rawStep / mag;
  const step = norm <= 1 ? 1 * mag : norm <= 2 ? 2 * mag : norm <= 5 ? 5 * mag : 10 * mag;
  const ticks: number[] = [];
  for (let v = 0; v <= maxVal + 0.001; v += step) {
    ticks.push(Math.round(v));
  }
  return ticks;
}

const LEGEND_TIERS: { id: Exclude<SpreadTier, "all">; label: string; color: string }[] = [
  { id: "single", label: "1 league", color: CHART_THEME.neutral },
  { id: "mid", label: "1.4–2.1", color: CHART_THEME.cobalt },
  { id: "high", label: "2.2–3.1", color: CHART_THEME.emerald },
  { id: "global", label: "3.2+ global", color: CHART_THEME.amber },
];

export function CrossoverScatterCanvas({
  points,
  era,
  scope,
  onSelectPair,
}: CrossoverScatterCanvasProps) {
  const { theme } = useTheme();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [width, setWidth] = useState(1060);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [formatMode, setFormatMode] = useState<FormatCompareMode>("t20");
  const [activeTier, setActiveTier] = useState<SpreadTier>("all");

  const height = 490;
  const padLeft = 62;
  const padRight = 24;
  const padTop = 44;
  const padBottom = 52;

  const isCompact = width < 640;
  const stripW = isCompact ? Math.max(76, Math.round(width * 0.2)) : Math.min(168, Math.max(118, Math.round(width * 0.165)));
  const laneGap = isCompact ? 14 : 24;
  const stripLeft = padLeft;
  const stripRight = stripLeft + stripW;
  const mainLeft = stripRight + laneGap;
  const mainRight = width - padRight;
  const plotBottom = height - padBottom;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver((entries) => {
      const next = Math.floor(entries[0]?.contentRect.width ?? 1060);
      if (next >= 320) setWidth(next);
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Dedicated backing-store resize effect: avoids reallocating GPU canvas buffer on hover
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
  }, [width, height]);

  const filtered = useMemo(() => {
    return scope === "cross-national"
      ? points.filter((p) => p.isCrossNational)
      : points;
  }, [points, scope]);

  const getIntlBalls = (p: CrossoverScatterPoint) =>
    formatMode === "t20" ? p.intlT20IBalls : p.intlBalls;

  const { zeroPairs, bothPairs } = useMemo(() => {
    const zero: CrossoverScatterPoint[] = [];
    const both: CrossoverScatterPoint[] = [];
    for (const p of filtered) {
      if ((formatMode === "t20" ? p.intlT20IBalls : p.intlBalls) === 0) {
        zero.push(p);
      } else {
        both.push(p);
      }
    }
    return { zeroPairs: zero, bothPairs: both };
  }, [filtered, formatMode]);

  const { xScale, yScale, useSymlogX, useSymlogY } = useMemo(() => {
    const actualMaxFr = Math.max(40, ...filtered.map((p) => p.franchiseBalls));
    const actualMaxIn = Math.max(
      20,
      ...bothPairs.map((p) => (formatMode === "t20" ? p.intlT20IBalls : p.intlBalls))
    );

    const symlogX = formatMode === "all-intl" && actualMaxIn > 120;
    const symlogY = actualMaxFr > 260;

    // Fit tightly to real data bounds with clean breathing room
    const xDomainMax = symlogX
      ? Math.ceil((actualMaxIn * 1.1) / 50) * 50
      : Math.ceil((actualMaxIn * 1.15) / 10) * 10;
    const yDomainMax = Math.ceil((actualMaxFr * 1.1) / 20) * 20;

    return {
      xScale: symlogX
        ? createSymlogScale(xDomainMax, mainLeft, mainRight, 25)
        : createLinearScale(xDomainMax, mainLeft, mainRight),
      yScale: symlogY
        ? createSymlogScale(yDomainMax, plotBottom, padTop, 25)
        : createLinearScale(yDomainMax, plotBottom, padTop),
      useSymlogX: symlogX,
      useSymlogY: symlogY,
    };
  }, [filtered, bothPairs, mainLeft, mainRight, plotBottom, padTop, formatMode]);

  // Compute coordinates for both lanes using deterministic beeswarm packing on the 0B strip
  const dots = useMemo<PlottedDot[]>(() => {
    const result: PlottedDot[] = [];
    const stripCenter = (stripLeft + stripRight) / 2;
    const maxStripHalf = Math.max(18, stripW * 0.42);

    // Deterministic beeswarm packing in the 0-international marginal strip
    const placedStrip: { x: number; y: number; r: number }[] = [];
    const sortedZero = [...zeroPairs].sort(
      (a, b) => b.franchiseBalls - a.franchiseBalls || b.effectiveLeagues - a.effectiveLeagues
    );

    let runningIdx = 0;
    for (const p of sortedZero) {
      const r =
        p.effectiveLeagues >= 3.2
          ? 5.0
          : p.effectiveLeagues >= 2.2
            ? 4.2
            : p.franchiseBalls >= 80
              ? 3.8
              : 2.9;
      const cy = yScale(p.franchiseBalls);
      const prefDir = deterministicUnit(`${p.batterId}|${p.bowlerId}`) > 0.5 ? 1 : -1;

      let chosenX = stripCenter;
      const step = 3.2;
      const maxSteps = Math.floor(maxStripHalf / step);
      let placed = false;

      for (let s = 0; s <= maxSteps && !placed; s++) {
        const offsets = s === 0 ? [0] : [s * step * prefDir, -s * step * prefDir];
        for (const off of offsets) {
          const candX = stripCenter + off;
          let collides = false;
          for (let k = placedStrip.length - 1; k >= 0; k--) {
            const other = placedStrip[k];
            const dy = other.y - cy;
            if (Math.abs(dy) > other.r + r + 1.5) continue;
            const dx = other.x - candX;
            const minDist = other.r + r + 1.2;
            if (dx * dx + dy * dy < minDist * minDist) {
              collides = true;
              break;
            }
          }
          if (!collides) {
            chosenX = candX;
            placed = true;
            break;
          }
        }
      }

      if (!placed) {
        const jitter = (deterministicUnit(`${p.bowlerId}:${p.batterId}`) - 0.5) * 2 * maxStripHalf;
        chosenX = stripCenter + jitter;
      }

      placedStrip.push({ x: chosenX, y: cy, r });
      result.push({
        idx: runningIdx++,
        point: p,
        zone: "strip",
        cx: chosenX,
        cy,
        r,
        color: effectiveLeagueColor(p.effectiveLeagues),
        tier: spreadTierFor(p.effectiveLeagues),
      });
    }

    // Main plot dots (pairs that actually faced each other in both formats)
    for (const p of bothPairs) {
      const r =
        p.effectiveLeagues >= 3.2
          ? 5.6
          : p.effectiveLeagues >= 2.2
            ? 4.7
            : p.franchiseBalls >= 80
              ? 4.3
              : 3.4;
      const intl = formatMode === "t20" ? p.intlT20IBalls : p.intlBalls;
      result.push({
        idx: runningIdx++,
        point: p,
        zone: "main",
        cx: xScale(intl),
        cy: yScale(p.franchiseBalls),
        r,
        color: effectiveLeagueColor(p.effectiveLeagues),
        tier: spreadTierFor(p.effectiveLeagues),
      });
    }

    return result;
  }, [zeroPairs, bothPairs, stripLeft, stripRight, stripW, xScale, yScale, formatMode]);

  const drawOrder = useMemo(() => {
    return [...dots].sort((a, b) => a.point.effectiveLeagues - b.point.effectiveLeagues);
  }, [dots]);

  // Select diverse collision-free landmark callouts (up to 6 in main plot + 2 top franchise-only)
  const landmarkIds = useMemo(() => {
    const chosen = new Set<string>();
    const addKey = (p: CrossoverScatterPoint | undefined) => {
      if (p) chosen.add(`${p.batterId}|${p.bowlerId}`);
    };
    const getX = (p: CrossoverScatterPoint) =>
      formatMode === "t20" ? p.intlT20IBalls : p.intlBalls;

    // Top 2 franchise-only rivalries in strip
    const topStrip = [...zeroPairs].sort(
      (a, b) => b.franchiseBalls - a.franchiseBalls || b.effectiveLeagues - a.effectiveLeagues
    );
    addKey(topStrip[0]);
    if (topStrip[1] && Math.abs(topStrip[0].franchiseBalls - topStrip[1].franchiseBalls) > 12) {
      addKey(topStrip[1]);
    }

    // Main plot landmarks: highest franchise, highest global spread, highest international, top flips
    const byFr = [...bothPairs].sort((a, b) => b.franchiseBalls - a.franchiseBalls);
    addKey(byFr[0]);
    addKey(byFr[1]);

    const byEff = [...bothPairs].sort((a, b) => b.effectiveLeagues - a.effectiveLeagues);
    addKey(byEff[0]);
    addKey(byEff[1]);

    const byIntl = [...bothPairs].sort((a, b) => getX(b) - getX(a));
    addKey(byIntl[0]);

    const byFlips = [...bothPairs].sort(
      (a, b) => b.roleFlips12m - a.roleFlips12m || b.franchiseBalls - a.franchiseBalls
    );
    addKey(byFlips[0]);

    return chosen;
  }, [zeroPairs, bothPairs, formatMode]);

  const resolvedLabels = useMemo<ResolvedLabel[]>(() => {
    const placed: PlacedLabelBox[] = [];
    const results: ResolvedLabel[] = [];
    const candidates = [
      { dx: 10, dy: 4, align: "left" as const },
      { dx: -10, dy: 4, align: "right" as const },
      { dx: 0, dy: -11, align: "center" as const },
      { dx: 0, dy: 17, align: "center" as const },
      { dx: 10, dy: -10, align: "left" as const },
      { dx: -10, dy: -10, align: "right" as const },
    ];

    const targets = dots
      .filter((d) => landmarkIds.has(`${d.point.batterId}|${d.point.bowlerId}`))
      .sort((a, b) => b.point.franchiseBalls - a.point.franchiseBalls);

    for (const item of targets) {
      const label = `${shortSurname(item.point.batterName)} vs. ${shortSurname(item.point.bowlerName)}`;
      const tw = label.length * 6.9;
      const th = 14;
      const minX = item.zone === "strip" ? stripLeft + 4 : mainLeft + 6;
      const maxX = item.zone === "strip" ? mainRight - 6 : mainRight - 6;

      for (const cand of candidates) {
        if (item.zone === "strip" && cand.align === "right") continue;
        const tx = item.cx + cand.dx;
        const ty = item.cy + cand.dy;
        const x1 =
          cand.align === "left"
            ? tx
            : cand.align === "right"
              ? tx - tw
              : tx - tw / 2;
        const box: PlacedLabelBox = {
          x1,
          y1: ty - th + 3,
          x2: x1 + tw,
          y2: ty + 3,
        };
        if (
          box.x1 < minX ||
          box.x2 > maxX ||
          box.y1 < padTop + 18 ||
          box.y2 > plotBottom - 18
        ) {
          continue;
        }
        if (placed.some((p) => overlaps(box, p, 5))) continue;
        placed.push(box);
        results.push({
          text: label,
          tx,
          ty,
          align: cand.align,
          cx: item.cx,
          cy: item.cy,
          zone: item.zone,
        });
        break;
      }
    }
    return results;
  }, [dots, landmarkIds, stripLeft, mainLeft, mainRight, padTop, plotBottom]);

  // Paint Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Resolve live CSS custom properties from design-tokens.css for Canvas 2D
    const cSurface = resolveCssToken(CHART_THEME.surface);
    const cStripBg = resolveCssToken(CHART_THEME.stripBg);
    const cGrid = resolveCssToken(CHART_THEME.grid);
    const cAxis = resolveCssToken(CHART_THEME.axis);
    const cInk = resolveCssToken(CHART_THEME.ink);
    const cMuted = resolveCssToken(CHART_THEME.muted);
    const cEmerald = resolveCssToken(CHART_THEME.emerald);
    const cEmeraldTint = resolveCssToken(CHART_THEME.emeraldTint);
    const cCrosshair = resolveCssToken(CHART_THEME.crosshair);
    const cLabelHalo = resolveCssToken(CHART_THEME.labelHalo);
    const cDotStroke = resolveCssToken(CHART_THEME.dotStroke);
    const cDotStrokeHover = resolveCssToken(CHART_THEME.dotStrokeHover);
    const fSans = resolveCssToken(CHART_FONTS.sans);
    const fMono = resolveCssToken(CHART_FONTS.mono);

    ctx.fillStyle = cSurface;
    ctx.fillRect(0, 0, width, height);

    const xTicks = useSymlogX
      ? [0, 20, 50, 100, 250, 500, 1000].filter((t) => t <= xScale.domainMax)
      : niceLinearStep(xScale.domainMax, isCompact ? 4 : 6);
    const yTicks = useSymlogY
      ? [0, 25, 50, 100, 200, 300].filter((t) => t <= yScale.domainMax)
      : niceLinearStep(yScale.domainMax, 5);

    // 1. Marginal 0-International Strip Backdrop
    ctx.fillStyle = cStripBg;
    ctx.fillRect(stripLeft, padTop, stripW, plotBottom - padTop);

    ctx.strokeStyle = cGrid;
    ctx.lineWidth = 1;
    ctx.strokeRect(
      Math.round(stripLeft) + 0.5,
      Math.round(padTop) + 0.5,
      Math.round(stripW),
      Math.round(plotBottom - padTop)
    );

    // Lane Headers above plot
    ctx.font = `600 11.5px ${fSans}`;
    ctx.fillStyle = cMuted;
    ctx.textAlign = "center";
    ctx.fillText(
      formatMode === "t20"
        ? `0B T20I (${zeroPairs.length})`
        : `0B Intl (${zeroPairs.length})`,
      stripLeft + stripW / 2,
      padTop - 22
    );
    ctx.font = `400 11px ${fSans}`;
    ctx.fillStyle = cAxis;
    ctx.fillText("Franchise-only lane", stripLeft + stripW / 2, padTop - 8);

    ctx.font = `600 11.5px ${fSans}`;
    ctx.fillStyle = cInk;
    ctx.textAlign = "left";
    ctx.fillText(
      formatMode === "t20"
        ? `Met in both Franchise T20 and T20I (${bothPairs.length} plotted pairs)`
        : `Met in both Franchise and International (${bothPairs.length} plotted pairs)`,
      mainLeft + 2,
      padTop - 22
    );
    ctx.font = `400 11px ${fSans}`;
    ctx.fillStyle = cMuted;
    ctx.fillText(
      useSymlogX
        ? "Symlog X-axis · Dashed curve marks equal balls (y = x)"
        : "True proportional scale · Dashed line marks equal balls (y = x)",
      mainLeft + 2,
      padTop - 8
    );

    // Horizontal gridlines spanning both lanes for shared Y alignment
    ctx.strokeStyle = cGrid;
    ctx.lineWidth = 1;
    for (const t of yTicks) {
      const y = Math.round(yScale(t)) + 0.5;
      ctx.beginPath();
      ctx.moveTo(stripLeft, y);
      ctx.lineTo(stripRight, y);
      ctx.moveTo(mainLeft, y);
      ctx.lineTo(mainRight, y);
      ctx.stroke();
    }

    // 2. Main Plot Clipped Layer
    ctx.save();
    ctx.beginPath();
    ctx.rect(mainLeft, padTop, mainRight - mainLeft, plotBottom - padTop);
    ctx.clip();

    // Subtle Franchise-Dominated upper-left polygon above y = x
    const diagMax = Math.min(xScale.domainMax, yScale.domainMax);
    const diagSteps = useSymlogX || useSymlogY ? 56 : 1;
    ctx.beginPath();
    ctx.moveTo(mainLeft, padTop);
    for (let i = 0; i <= diagSteps; i++) {
      const v = (i / diagSteps) * diagMax;
      ctx.lineTo(xScale(v), yScale(v));
    }
    if (xScale.domainMax < yScale.domainMax) {
      ctx.lineTo(mainRight, yScale(xScale.domainMax));
      ctx.lineTo(mainRight, padTop);
    } else {
      ctx.lineTo(xScale(yScale.domainMax), padTop);
    }
    ctx.closePath();
    ctx.fillStyle = cEmeraldTint;
    ctx.fill();

    // Vertical gridlines in main plot
    ctx.strokeStyle = cGrid;
    ctx.lineWidth = 1;
    for (const t of xTicks) {
      const x = Math.round(xScale(t)) + 0.5;
      ctx.beginPath();
      ctx.moveTo(x, padTop);
      ctx.lineTo(x, plotBottom);
      ctx.stroke();
    }

    // Parity Diagonal (y = x)
    ctx.save();
    ctx.strokeStyle = cEmerald;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    for (let i = 0; i <= diagSteps; i++) {
      const v = (i / diagSteps) * diagMax;
      const dx = xScale(v);
      const dy = yScale(v);
      if (i === 0) ctx.moveTo(dx, dy);
      else ctx.lineTo(dx, dy);
    }
    ctx.stroke();
    ctx.restore();

    // Parity Label inside main plot (all-caps tracked +6% per Butterick Rule #11)
    ctx.font = `600 11.5px ${fSans}`;
    const ctxWithSpacing = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
    if ("letterSpacing" in ctxWithSpacing) {
      ctxWithSpacing.letterSpacing = "0.06em";
    }
    ctx.fillStyle = cEmerald;
    ctx.textAlign = "left";
    ctx.fillText(
      formatMode === "t20" ? "MORE FRANCHISE T20 BALLS" : "MORE FRANCHISE BALLS",
      mainLeft + 10,
      padTop + 18
    );

    ctx.fillStyle = cMuted;
    ctx.textAlign = "right";
    ctx.fillText(
      formatMode === "t20" ? "MORE T20I BALLS" : "MORE INTERNATIONAL BALLS",
      mainRight - 10,
      plotBottom - 12
    );
    if ("letterSpacing" in ctxWithSpacing) {
      ctxWithSpacing.letterSpacing = "0px";
    }

    ctx.restore();

    // 3. Draw all dots across BOTH lanes
    for (const d of drawOrder) {
      const isHov = d.idx === hoveredIdx;
      const isLandmark = landmarkIds.has(`${d.point.batterId}|${d.point.bowlerId}`);
      const matchesTier = activeTier === "all" || d.tier === activeTier;

      ctx.beginPath();
      ctx.arc(
        d.cx,
        d.cy,
        isHov ? Math.max(7.2, d.r + 2) : isLandmark && matchesTier ? Math.max(4.8, d.r) : d.r,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = resolveCssToken(d.color);
      if (hoveredIdx !== null) {
        ctx.globalAlpha = isHov ? 1 : matchesTier ? 0.2 : 0.08;
      } else if (!matchesTier) {
        ctx.globalAlpha = 0.12;
      } else {
        ctx.globalAlpha = isLandmark ? 0.98 : d.point.effectiveLeagues >= 2.2 ? 0.88 : 0.65;
      }
      ctx.fill();

      if ((isLandmark && matchesTier) || isHov) {
        ctx.globalAlpha = 1;
        ctx.strokeStyle = isHov ? cDotStrokeHover : cDotStroke;
        ctx.lineWidth = isHov ? 2.2 : 1.4;
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // 4. Crosshairs for hovered point
    if (hoveredIdx !== null && dots[hoveredIdx]) {
      const h = dots[hoveredIdx];
      ctx.save();
      ctx.strokeStyle = cCrosshair;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      // Horizontal guide straight to Y-axis
      ctx.moveTo(stripLeft, h.cy);
      ctx.lineTo(h.cx, h.cy);
      if (h.zone === "main") {
        ctx.moveTo(h.cx, h.cy);
        ctx.lineTo(h.cx, plotBottom);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 5. Landmark labels (only when activeTier is "all" or hovered is null)
    if (activeTier === "all") {
      ctx.font = `600 11.5px ${fSans}`;
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = cLabelHalo;
      ctx.lineJoin = "round";
      ctx.fillStyle = cInk;
      for (const lbl of resolvedLabels) {
        ctx.textAlign = lbl.align;
        ctx.strokeText(lbl.text, lbl.tx, lbl.ty);
        ctx.fillText(lbl.text, lbl.tx, lbl.ty);
      }
    }

    // 6. Axes frames
    ctx.strokeStyle = cAxis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    // Shared Y-axis on strip left
    ctx.moveTo(stripLeft, padTop);
    ctx.lineTo(stripLeft, plotBottom);
    ctx.lineTo(stripRight, plotBottom);
    // Main plot L-axis
    ctx.moveTo(mainLeft, padTop);
    ctx.lineTo(mainLeft, plotBottom);
    ctx.lineTo(mainRight, plotBottom);
    ctx.stroke();

    // Tick labels
    ctx.fillStyle = cMuted;
    ctx.font = `500 11.5px ${fMono}`;
    ctx.textAlign = "right";
    for (const t of yTicks) {
      ctx.fillText(String(t), stripLeft - 10, yScale(t) + 4);
    }

    ctx.textAlign = "center";
    ctx.fillText("0", stripLeft + stripW / 2, plotBottom + 19);
    for (const t of xTicks) {
      if (t === 0 && !useSymlogX) continue;
      ctx.fillText(String(t), xScale(t), plotBottom + 19);
    }

    // Axis titles
    ctx.fillStyle = cInk;
    ctx.font = `600 12px ${fSans}`;
    ctx.textAlign = "center";
    ctx.fillText(
      formatMode === "t20"
        ? "T20 International balls faced"
        : useSymlogX
          ? "All international balls faced (Tests + ODIs + T20Is · symlog)"
          : "All international balls faced (Tests + ODIs + T20Is)",
      mainLeft + (mainRight - mainLeft) / 2,
      height - 10
    );

    ctx.save();
    ctx.translate(18, padTop + (plotBottom - padTop) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "center";
    ctx.fillText("Franchise T20 balls faced (11 leagues)", 0, 0);
    ctx.restore();
  }, [
    dots,
    drawOrder,
    resolvedLabels,
    hoveredIdx,
    activeTier,
    width,
    height,
    stripLeft,
    stripRight,
    stripW,
    mainLeft,
    mainRight,
    padTop,
    plotBottom,
    xScale,
    yScale,
    useSymlogX,
    useSymlogY,
    isCompact,
    landmarkIds,
    zeroPairs.length,
    bothPairs.length,
    formatMode,
    theme,
  ]);

  const hoveredDot = hoveredIdx !== null ? dots[hoveredIdx] ?? null : null;

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || dots.length === 0) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    const inStrip =
      mx >= stripLeft - 6 && mx <= stripRight + 6 && my >= padTop - 6 && my <= plotBottom + 6;
    const inMain =
      mx >= mainLeft - 6 && mx <= mainRight + 6 && my >= padTop - 6 && my <= plotBottom + 6;

    if (!inStrip && !inMain) {
      if (hoveredIdx !== null) setHoveredIdx(null);
      return;
    }

    let bestIdx = -1;
    let bestDistSq = 24 * 24;
    for (let i = 0; i < dots.length; i++) {
      const d = dots[i];
      if (activeTier !== "all" && d.tier !== activeTier) continue;
      const dx = d.cx - mx;
      const dy = d.cy - my;
      const dSq = dx * dx + dy * dy;
      if (dSq <= bestDistSq) {
        bestDistSq = dSq;
        bestIdx = i;
      }
    }
    const nextIdx = bestIdx >= 0 ? bestIdx : null;
    if (nextIdx !== hoveredIdx) {
      setHoveredIdx(nextIdx);
    }
  };

  const handleClick = () => {
    if (hoveredDot) {
      onSelectPair(hoveredDot.point.batterId, hoveredDot.point.bowlerId);
    }
  };

  const bothPlayedFrDom = useMemo(
    () => bothPairs.filter((p) => p.franchiseBalls > getIntlBalls(p)).length,
    [bothPairs, formatMode]
  );

  // Floating tooltip position clamped cleanly inside container
  const tooltipStyle = useMemo(() => {
    if (!hoveredDot) return null;
    const tipW = 268;
    const tipH = 128;
    const placeLeft = hoveredDot.cx + 16 + tipW > width - 8;
    const left = Math.max(
      8,
      Math.min(width - tipW - 8, placeLeft ? hoveredDot.cx - tipW - 14 : hoveredDot.cx + 14)
    );
    const top = Math.max(
      12,
      Math.min(height - tipH - 12, hoveredDot.cy - tipH / 2)
    );
    return { left, top, width: tipW };
  }, [hoveredDot, width, height]);

  return (
    <div className="border border-[var(--border)] bg-[var(--card)] rounded-md overflow-hidden">
      {/* Top Format Switch & Interactive Spread Filter Bar */}
      <div className="px-5 py-3.5 border-b border-[var(--border)] bg-[var(--card)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="broadsheet-sm font-medium text-[var(--foreground)]">
            Compare against:
          </span>
          <Tabs
            value={formatMode}
            onValueChange={(v) => {
              setFormatMode(v as FormatCompareMode);
              setHoveredIdx(null);
            }}
            semantics="radio"
          >
            <TabsList aria-label="Switch international benchmark format">
              <TabsTrigger value="t20">T20 vs. T20I</TabsTrigger>
              <TabsTrigger value="all-intl">All international</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <div
          className="flex flex-wrap items-center gap-1.5 broadsheet-sm"
          role="group"
          aria-label="Filter scatter plot by leagues spread"
        >
          <span className="text-[var(--muted-foreground)] font-medium mr-1">
            Leagues spread:
          </span>
          {LEGEND_TIERS.map((tier) => {
            const isSelected = activeTier === tier.id;
            return (
              <button
                key={tier.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  setActiveTier((prev) => (prev === tier.id ? "all" : tier.id));
                  setHoveredIdx(null);
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border broadsheet-caption transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? "bg-[var(--surface-hover)] border-[var(--primary)] text-[var(--foreground)] font-semibold"
                    : activeTier !== "all"
                      ? "bg-transparent border-transparent text-[var(--muted-foreground)]/60 hover:text-[var(--foreground)]"
                      : "bg-transparent border-transparent text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: tier.color }}
                />
                {tier.label}
              </button>
            );
          })}
          {activeTier !== "all" && (
            <button
              type="button"
              onClick={() => setActiveTier("all")}
              className="broadsheet-caption broadsheet-link ml-1 cursor-pointer"
            >
              Show all
            </button>
          )}
        </div>
      </div>

      {/* Summary Context Strip */}
      <div className="px-5 py-3 border-b border-[var(--border)] bg-[var(--secondary)] flex flex-wrap items-center justify-between gap-3 min-h-[44px]">
        <p className="broadsheet-sm text-[var(--foreground)] tabular-nums">
          Top {filtered.length.toLocaleString()}&nbsp;plotted rivalries ({formatEraLabel(era)}):{" "}
          <strong className="text-[var(--primary)]">
            {bothPairs.length > 0
              ? `${((bothPlayedFrDom / bothPairs.length) * 100).toFixed(1)}%`
              : "0%"}
          </strong>{" "}
          of the {bothPairs.length.toLocaleString()}&nbsp;pairs who met in both sit above the parity line ·{" "}
          <span className="text-[var(--muted-foreground)]">
            {zeroPairs.length.toLocaleString()}&nbsp;more exist exclusively on the franchise circuit (left lane).
          </span>
        </p>
        <span className="broadsheet-caption text-[var(--muted-foreground)] shrink-0">
          Hover any dot · Click for match receipt
        </span>
      </div>

      <div ref={containerRef} className="relative w-full overflow-hidden px-2 pt-2 pb-1">
        <canvas
          ref={canvasRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoveredIdx(null)}
          onClick={handleClick}
          className={hoveredDot ? "cursor-pointer block" : "cursor-crosshair block"}
          role="img"
          aria-label="Split marginal strip and scatter plot comparing Franchise Balls Faced against International Balls Faced across real Cricsheet rivalries"
        />

        {/* Floating Clamped Broadsheet Tooltip */}
        {hoveredDot && tooltipStyle && (
          <div
            className="pointer-events-none absolute z-20 rounded-md border border-[var(--border-hover)] bg-[var(--tooltip-bg)] px-3.5 py-2.5 shadow-[var(--shadow-tooltip)]"
            style={{
              left: `${tooltipStyle.left}px`,
              top: `${tooltipStyle.top}px`,
              width: `${tooltipStyle.width}px`,
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="broadsheet-sm font-semibold text-[var(--foreground)]">
                {hoveredDot.point.batterName} vs. {hoveredDot.point.bowlerName}
              </p>
              <span
                className="mt-1 h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: hoveredDot.color }}
              />
            </div>

            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[var(--border)] pt-2 font-data broadsheet-caption">
              <div>
                <span className="block broadsheet-caption font-sans text-[var(--muted-foreground)]">
                  Franchise T20
                </span>
                <span className="font-semibold text-[var(--primary)]">
                  {hoveredDot.point.franchiseBalls}B
                </span>
              </div>
              <div>
                <span className="block broadsheet-caption font-sans text-[var(--muted-foreground)]">
                  {formatMode === "t20" ? "T20I (All Intl)" : "All Intl (T20I)"}
                </span>
                <span className="font-semibold text-[var(--foreground)]">
                  {formatMode === "t20"
                    ? `${hoveredDot.point.intlT20IBalls}B (${hoveredDot.point.intlBalls}B)`
                    : `${hoveredDot.point.intlBalls}B (${hoveredDot.point.intlT20IBalls}B)`}
                </span>
              </div>
            </div>

            <p className="mt-1.5 broadsheet-caption text-[var(--muted-foreground)] tabular-nums truncate">
              {hoveredDot.point.leagues.slice(0, 4).join(", ")}
              {hoveredDot.point.leagues.length > 4
                ? ` +${hoveredDot.point.leagues.length - 4}`
                : ""}
            </p>
            <div className="mt-1.5 flex items-center justify-between broadsheet-caption font-data text-[var(--muted-foreground)] border-t border-[var(--border)]/70 pt-1.5">
              <span>
                SR {hoveredDot.point.rawSr.toFixed(1)}, {hoveredDot.point.dismissals}W,{" "}
                {hoveredDot.point.effectiveLeagues.toFixed(2)} lg
              </span>
              <span className="font-sans text-[var(--primary)] font-medium">
                Click receipt →
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
