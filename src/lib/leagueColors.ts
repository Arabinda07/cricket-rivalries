import type {
  CompetitionCode,
  ConglomerateId,
  EraMode,
  MatchReceiptRow,
} from "@/src/types/corpus";

/**
 * Shared nocturnal chart & data-visualization tokens referencing design-tokens.css
 * (the single source of truth). SVG and HTML elements use these `var(--...)` strings
 * directly; HTML5 Canvas 2D resolves them at runtime via `resolveCssToken`.
 */
export const CHART_THEME = {
  surface: "var(--chart-surface)",
  surfaceSubtle: "var(--chart-surface-subtle)",
  stripBg: "var(--chart-strip-bg)",
  grid: "var(--chart-grid)",
  axis: "var(--chart-axis)",
  ink: "var(--chart-ink)",
  muted: "var(--chart-muted)",
  neutral: "var(--chart-neutral)",
  emerald: "var(--chart-emerald)",
  emeraldTint: "var(--chart-emerald-tint)",
  emeraldRail: "var(--chart-emerald-rail)",
  emeraldBar: "var(--chart-emerald-bar)",
  emeraldArea: "var(--chart-emerald-area)",
  emeraldBand: "var(--chart-emerald-band)",
  amber: "var(--chart-amber)",
  amberWhisker: "var(--chart-amber-whisker)",
  amberBadgeBg: "var(--chart-amber-badge-bg)",
  cobalt: "var(--chart-cobalt)",
  rose: "var(--chart-rose)",
  slateBar: "var(--chart-slate-bar)",
  slateTrack: "var(--chart-slate-track)",
  ciBand: "var(--chart-ci-band)",
  iqrBand: "var(--chart-iqr-band)",
  ciMean: "var(--chart-ci-mean)",
  opponentRail: "var(--chart-opponent-rail)",
  connectorMuted: "var(--chart-connector-muted)",
  labelHalo: "var(--chart-label-halo)",
  crosshair: "var(--chart-crosshair)",
  dotStroke: "var(--chart-dot-stroke)",
  dotStrokeHover: "var(--chart-dot-stroke-hover)",
  rowHover: "var(--chart-row-hover)",
} as const;

export const CHART_FONTS = {
  sans: "var(--font-sans)",
  /** Proportional tabular lining figures (IBM Plex Sans native fixed-width 0–9) for chart axes & annotations. */
  mono: "var(--font-sans)",
  display: "var(--font-display)",
} as const;

export const COMPETITION_COLORS: Record<CompetitionCode, string> = {
  IPL: "var(--league-ipl)",
  CPL: "var(--league-cpl)",
  PSL: "var(--league-psl)",
  BBL: "var(--league-bbl)",
  BPL: "var(--league-bpl)",
  LPL: "var(--league-lpl)",
  SA20: "var(--league-sa20)",
  ILT20: "var(--league-ilt20)",
  MLC: "var(--league-mlc)",
  "The Hundred": "var(--league-hundred)",
  MSL: "var(--league-msl)",
  T20I: "var(--league-t20i)",
  ODI: "var(--league-odi)",
  Test: "var(--league-test)",
};

export const CONGLOMERATE_DISPLAY: Record<
  ConglomerateId,
  { label: string; color: string }
> = {
  MI: { label: "MI / Reliance", color: "var(--mco-mi)" },
  KKR: { label: "Knight Riders", color: "var(--mco-kkr)" },
  CSK: { label: "Super Kings", color: "var(--mco-csk)" },
  CAPITALS: { label: "Capitals", color: "var(--mco-capitals)" },
  ROYALS: { label: "Royals", color: "var(--mco-royals)" },
  SUN: { label: "Sun Group", color: "var(--mco-sun)" },
  RPSG: { label: "RPSG", color: "var(--mco-rpsg)" },
  PUNJAB: { label: "Punjab / KPH", color: "var(--mco-punjab)" },
  INDEPENDENT: { label: "Independent", color: "var(--mco-independent)" },
};

const cssTokenCache = new Map<string, string>();

/**
 * Clears cached computed CSS custom properties so HTML5 Canvas 2D contexts
 * pick up fresh values immediately after a light/dark theme transition.
 */
export function clearCssTokenCache(): void {
  cssTokenCache.clear();
}

/**
 * Resolves a CSS custom property reference (e.g. `var(--chart-emerald)` or `--chart-emerald`)
 * into its live computed value from `design-tokens.css` for HTML5 Canvas 2D contexts.
 */
export function resolveCssToken(tokenOrVar: string): string {
  const match = tokenOrVar.match(/^var\(\s*(--[a-z0-9-]+)\s*\)$/i);
  const propName = match ? match[1] : tokenOrVar.startsWith("--") ? tokenOrVar : null;
  if (!propName) return tokenOrVar;

  const cached = cssTokenCache.get(propName);
  if (cached) return cached;

  if (typeof window === "undefined" || typeof document === "undefined") {
    return tokenOrVar;
  }

  const resolved = window
    .getComputedStyle(document.documentElement)
    .getPropertyValue(propName)
    .trim();

  if (resolved) {
    cssTokenCache.set(propName, resolved);
    return resolved;
  }
  return tokenOrVar;
}

export function effectiveLeagueColor(eff: number): string {
  if (eff >= 3.2) return CHART_THEME.amber;
  if (eff >= 2.2) return CHART_THEME.emerald;
  if (eff >= 1.4) return CHART_THEME.cobalt;
  return CHART_THEME.neutral;
}

export function formatSigned(val: number, decimals = 1): string {
  const fixed = Math.abs(val).toFixed(decimals);
  if (val > 0) return `+${fixed}`;
  if (val < 0) return `−${fixed}`;
  return fixed;
}

export function formatEraLabel(era: EraMode): string {
  return era.replace("-", "–");
}

export function espcricinfoMatchUrl(matchId: string): string | null {
  if (!/^[0-9]+$/.test(matchId)) return null;
  return `https://www.espncricinfo.com/ci/engine/match/${matchId}.html`;
}

export function buildReceiptCsv(
  batterName: string,
  bowlerName: string,
  receipts: MatchReceiptRow[]
): string {
  const headers = [
    "match_id",
    "date",
    "competition",
    "is_franchise",
    "role",
    "batter",
    "batter_team",
    "bowler",
    "bowler_team",
    "venue",
    "legal_balls",
    "wides",
    "noballs",
    "super_over_balls",
    "batter_runs",
    "dismissals",
    "dismissal_kinds",
    "espncricinfo_url",
  ];
  const escapeCsv = (val: string | number | boolean | null) => {
    let s = String(val ?? "");
    if (/^[=+\-@\t\r]/.test(s)) {
      s = `'${s}`;
    }
    if (s.includes(",") || s.includes('"') || s.includes("\n")) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const lines = [headers.join(",")];
  for (const r of receipts) {
    lines.push(
      [
        r.matchId,
        r.date,
        r.competition,
        r.isFranchise,
        r.role,
        batterName,
        r.batterTeam,
        bowlerName,
        r.bowlerTeam,
        r.venue,
        r.legalBalls,
        r.wides,
        r.noballs,
        r.superOverBalls,
        r.batterRuns,
        r.dismissals,
        r.dismissalKinds,
        espcricinfoMatchUrl(r.matchId) ?? "",
      ]
        .map(escapeCsv)
        .join(",")
    );
  }
  return lines.join("\n");
}
