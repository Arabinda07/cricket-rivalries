---
name: design-system
description: First-draft design skill for Franchise Circuit. Prompts agents to read DESIGN.md and design-tokens.css before designing or editing UI, enforcing strong first-draft hierarchy, token-only styling, and editorial restraint.
---

# Design System & First-Draft Craft

Use this skill **before** designing a new view, component, chart, or layout change.

## Mandatory Pre-Read (Do This First)

1. **Read `DESIGN.md`** to understand the Nocturnal Stadium Broadsheet identity, what every semantic token is for, and which component patterns already exist.
2. **Inspect `design-tokens.css`** whenever you need to verify exact CSS custom property names (`--background`, `--card`, `--primary`, `--chart-*`, `--league-*`, `--mco-*`). Never guess or invent token names, and never hardcode raw color, shadow, or font values.
3. **Calibrate First When Open-Ended**: If the layout, motion choreography, or editorial copy is open-ended and TasteLab MCP is connected, run **`tastelab-calibration`** first to align direction in the browser before writing React code.

## First-Draft Rules (Make Draft 1 Look Intentional)

1. **One Dominant Anchor Per Screen**: Establish a single primary focal point (headline, lead figure, or primary visualization) and demote supporting metrics and controls clearly beneath it. Avoid equal-weight grids where everything shouts at once.
2. **60–30–10 Surface Discipline**: Let `--background` hold the canvas, `--card` and `--secondary` frame data panels and toolbars, and reserve `--primary` / `--primary-fill` / `--signal-amber` strictly for high-intent actions and meaningful quantitative signals.
3. **Asymmetric Broadsheet Rhythm**: Pair an asymmetric editorial header (headline + prose capped to `--measure-prose` on the left, controls anchored cleanly on the right) with generous macro chapter separation and tighter heading-to-figure coupling.
4. **Reuse Existing Primitives First**: Reach for `Button`, `Tabs` / `TabsList` / `TabsTrigger`, `NativeSelect`, `Sheet`, and `Separator` before writing one-off interactive markup.
5. **Zero-Pill Metadata & Zero Nested Cards**: Never wrap passive metadata (dates, counts, nations, league labels) in pill badges, never nest bordered cards inside bordered cards, and never add thick left accent stripes (`border-l-4`).
6. **Single-Line Controls & Tabular Data**: Keep nav links, tab triggers, and buttons on a single line (`whitespace-nowrap shrink-0`), and apply `.font-data` or `.tabular-nums` to every numeric metric, table column, and chart axis.
7. **Token-Only Styling Across HTML, SVG, and Canvas**:
   - HTML & Tailwind classes: use `var(--token)` custom properties (never raw `#hex`, `rgba()`, or raw Tailwind palette colors like `bg-slate-900` / `text-emerald-400`).
   - SVG attributes (`fill`, `stroke`, `fontFamily`): reference `var(--chart-*)`, `var(--league-*)`, `var(--font-sans)`, or `var(--font-mono)` directly.
   - HTML5 Canvas 2D: resolve CSS custom properties from `design-tokens.css` via the shared runtime token helper in `src/lib/leagueColors.ts`.
8. **Respect Copy & Scope Boundaries**: Keep all copy grounded in factual domain data; never introduce decorative status dots (`animate-pulse`), sparkle icons, or fake telemetry banners.

## Handoff

Once the first draft works end-to-end, run the **`design-polish`** skill to tighten visual craft, then **`design-lock-in`** before committing.
