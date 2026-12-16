# Design System: Franchise Circuit

> **Single Source of Truth**: Every concrete token value (colors, chart palettes, font stacks, type scale, layout measures, radii, shadows, and motion timings) lives exclusively in **`design-tokens.css`**.
> This document intentionally holds **no raw values**. Read this guide to understand *what* each token, style, and component is for; inspect or edit **`design-tokens.css`** whenever you need or change an actual value.

---

## 1. Aesthetic Direction & Non-Negotiable Principles

**North Star — "Under Floodlights: The Nocturnal Stadium Broadsheet"**

Franchise Circuit transitions directly from a floodlit nocturnal stadium cover into a calm, archival sports broadsheet. Deep cool obsidian ground, layered slate surfaces, crisp structural hairlines, and restrained emerald and amber signals let dense ball-by-ball cricket evidence take center stage.

### Core Rules
- **One Source of Truth**: Never hardcode raw color literals, shadows, or font-family strings inside components, stylesheets, or this document. Always consume CSS custom properties declared in `design-tokens.css` (or the runtime token resolver for HTML5 Canvas).
- **60–30–10 Surface Discipline**: Dominant dark ground carries the reading field; subdued slate panels frame data figures and tables; floodlight emerald and sodium amber accents are reserved strictly for high-intent actions and meaningful quantitative signals.
- **Zero Static Pill Clutter**: Never wrap passive metadata (counts, dates, countries, league tags) in rounded pill capsules. Render metadata as clean inline typography separated by middots (`·`) or slashes (`/`).
- **Whitespace Over Nested Boxes**: Avoid placing bordered cards inside bordered cards and prohibit thick left accent stripes. Separate chapters with generous vertical breathing room and single hairline rules.
- **No Hue-Only State Signaling**: Pair semantic signal colors with explicit text labels, icons, or quantitative values so meaning survives color-vision deficiency.
- **Enforced Before Commit**: Run `npm run lint` (TypeScript + design linter) before finalizing any UI edit.

---

## 2. Token Taxonomy (What Every Token Is For)

Inspect **`design-tokens.css`** for all live values. Use the semantic roles below when styling any element:

### Surfaces & Ink
| Token | Intended Role |
| :--- | :--- |
| `--background` | Root page ground, cover canvas, and sticky masthead base. |
| `--foreground` | Primary headlines, emphasized numerals, and high-contrast ink. |
| `--card` / `--card-foreground` | Primary data panels, figure frames, tables, and slide-over drawers. |
| `--popover` / `--popover-foreground` | Floating menus and elevated interactive overlays. |
| `--secondary` / `--secondary-foreground` | Recessed toolbars, table headers, segmented tracks, and lead KPI shading. |
| `--surface-hover` | Interactive table row hover, button hover, and active segmented trigger fill. |
| `--muted` / `--muted-foreground` | Subdued surface tint and secondary explanatory prose, axis labels, and captions. |
| `--accent` / `--accent-foreground` | Subtle tinted highlight surface paired with luminous emerald ink. |

### Primary Actions, Borders & Focus
| Token | Intended Role |
| :--- | :--- |
| `--primary` | Luminous emerald accent for text highlights, active tab underlines, links, and checkbox accents. |
| `--primary-fill` / `--primary-fill-hover` | Solid high-contrast emerald fill for primary CTA buttons and active filter buttons. |
| `--primary-foreground` | Deep contrasting ink used exclusively on top of `--primary-fill`. |
| `--ring` | Keyboard `:focus-visible` outline color across every interactive control. |
| `--selection-bg` | Text selection highlight tint. |
| `--border` | Default hairline divider between sections, cards, and table rows. |
| `--border-hover` | Subtle elevated border on hovered interactive cards, outline buttons, and selects. |
| `--border-active` | Crisp border defining the active trigger inside a segmented control track. |
| `--input` | Form field, native select, and outline button resting border. |

### Semantic Data Signals
| Token | Intended Role |
| :--- | :--- |
| `--signal-amber` | Cross-league surge figures, role-flip highlights within twelve months, and low-sample warnings. |
| `--signal-amber-surface` / `--signal-amber-border` | Quiet tinted banner surface and hairline edge for archival coverage notes. |
| `--signal-rose` | Negative batter deltas (runs below baseline) and error states. |
| `--signal-cobalt` | Mid-tier multi-league spread band and same-owner comparison series. |

### Atmospheric Overlays, Cover Glass & Shadows
| Token | Intended Role |
| :--- | :--- |
| `--overlay-backdrop` | Dimmed modal/drawer backdrop scrim behind slide-over sheets. |
| `--cover-glass-bg` / `--cover-glass-hover` | Translucent dark control fill over opening stadium photography. |
| `--cover-glass-border` / `--cover-glass-border-strong` | Hairline glass edge for cover controls and secondary hero buttons. |
| `--cover-scrim` / `--cover-veil-gradient` | Photographic contrast scrim and copy readability veil on the opening cover. |
| `--tooltip-bg` | High-contrast floating scatter-plot tooltip surface. |
| `--shadow-sheet` / `--shadow-tooltip` | Ambient dark elevation reserved strictly for floating overlays and drawers. |

### Data Visualization Palettes (`--chart-*`, `--league-*`, `--mco-*`)
- **Chart Structural & Series Tokens (`--chart-*`)**: Govern plot backgrounds (`--chart-surface`, `--chart-surface-subtle`, `--chart-strip-bg`), gridlines and axes (`--chart-grid`, `--chart-axis`), text and halos (`--chart-ink`, `--chart-muted`, `--chart-label-halo`, `--chart-crosshair`), dot strokes (`--chart-dot-stroke`, `--chart-dot-stroke-hover`), row hover (`--chart-row-hover`), emerald/amber/cobalt/rose series fills and area tints, and confidence-interval / interquartile ribbons (`--chart-ci-band`, `--chart-ci-mean`, `--chart-iqr-band`).
- **Competition Swatches (`--league-*`)**: Distinct dark-safe categorical colors for all eleven franchise leagues plus T20I, ODI, and Test baselines.
- **Ownership Group Swatches (`--mco-*`)**: Distinct categorical colors for the multi-club franchise ownership groups and independent franchises.
- **SVG vs. Canvas Usage**: SVG charts consume `var(--chart-*)` and `var(--league-*)` directly in attributes. HTML5 Canvas charts resolve the exact same variables through the shared runtime CSS variable reader so Canvas stays synced with `design-tokens.css`.

### Typography, Layout, Radii & Motion
- **Font Families**: `--font-display` (condensed editorial headlines, wordmark, and scoreboard figures), `--font-sans` (explanatory prose and UI controls), and `--font-mono` (strictly tabular figures, match IDs, and axis ticks).
- **Type Scale & Helper Classes**:
  - `.font-display` + `--text-cover` / `--text-kpi-lead` / `--text-kpi` / `--text-wordmark` for monumental cover display and scoreboard figures.
  - `.broadsheet-tab-title` (`--text-display`, `--leading-display`, `--tracking-display`) for unified chapter-opening headlines across every primary tab.
  - `.broadsheet-heading` (`--text-heading`, `--leading-heading`, `--tracking-heading`) for secondary section titles and slide-over sheet titles.
  - `.broadsheet-body` (`--text-body`, `--leading-body`, `--tracking-body`) for investigative prose, capped to `--measure-prose` for comfortable eye tracking.
  - `.broadsheet-sm` (`--text-sm`, `--leading-sm`) for controls, metadata, captions, and tables.
  - `.font-data` / `.tabular-nums` for vertical numeric alignment across every table and readout.
- **Layout & Rhythm**: `--container-max` sets the shared broadsheet rail from cover copy through masthead, workspace tabs, and footer; `--space-*` tokens define the editorial rhythm from micro control gaps to macro chapter breaks.
- **Radii & Motion**: Architectural broadsheet radii (`--radius` default alongside `--radius-xs` through `--radius-lg`) and crisp compositor-only transitions (`--duration-fast`, `--duration-sheet-in`, `--duration-sheet-out`, `--ease-out-quint`), respecting `prefers-reduced-motion`.

---

## 3. Component Catalog & Contracts

### Navigation & Workspace Shell
- **Floodlit Opening Cover**: Full-viewport photographic cover using `--cover-scrim`, `--cover-veil-gradient`, and `--cover-glass-*` controls. Its editorial copy rail aligns to `--container-max` so scrolling into the masthead holds one unbroken left edge.
- **Sticky Broadsheet Masthead**: Strict three-zone bar — single-line brand wordmark left, three single-line primary tabs center (with sliding `--primary` bottom indicator, URL hash sync, and roving keyboard navigation), and one outline `Audit & proofs` action right. Mobile anchors a compact tab rail inside the sticky header well within the mobile sticky budget.
- **Unified Tab Entry & Editorial Headers**: Every primary tab opens at the same top vertical rhythm with an asymmetric two-zone header (headline + prose capped to `--measure-prose` on the left; workspace Era/Scope controls or quiet cohort context right-aligned on desktop).

### Interactive UI Primitives
- **Button (`default`, `outline`, `ghost`)**: Single-line controls with accessible touch height, `--radius-md`, crisp press feedback via `--ease-out-quint`, and `--ring` focus outline. Use `default` (`--primary-fill` / `--primary-foreground`) for the single primary action in a region; `outline` (`--card` / `--input` / `--border-hover`) for secondary triggers; `ghost` for quiet inline actions.
- **Tabs & Segmented Controls (`TabsList` / `TabsTrigger`)**: Supports both `underline` navigation tabs and recessed `segmented` tracks (`--secondary` track bordered by `--border` with a sliding `--surface-hover` / `--border-active` indicator driven by `--duration-fast` and `--ease-out-quint`). Uses `tabs` ARIA semantics for real tabpanels (primary navigation and Audit & Proofs drawer) and `radio` semantics for mode/filter switches (Era, Scope, chart metrics, receipt filters), with roving focus and full arrow/Home/End keyboard navigation.
- **Native Select (`NativeSelect`)**: Uses `--card` surface, `--input` border, `--surface-hover` + `--border-hover` hover state, and inherits native dark menus via `color-scheme: dark`.
- **Slide-Over Sheets (`Sheet`, `MatchupAuditSheet`, `AuditProofsSheet`)**: Full-height `--card` drawer over `--overlay-backdrop` with `--shadow-sheet`, sticky flush header (with segmented section tabs in `AuditProofsSheet`), and generous internal section spacing.
- **Separator (`Separator`)**: Hairline `--border` divider separating major drawer or narrative blocks.

### Data Figures & Ledgers
- **Asymmetric Quantitative Scoreboard**: Hairline grid giving wider spatial prominence and larger `--text-kpi-lead` scale to the headline thesis metric while three supporting metrics sit calmly beside it.
- **Split-Lane Scatter, Two-Panel Timeline, Forest Plot & Stint Timeline**: Single consolidated toolbar above the plot where controls exist, crisp hairline frame (`--border` on `--card`), live hover/pin inspection readout, and zero hardcoded colors.
- **Data Tables**: Sticky `--secondary` column headers, right-aligned `.font-data` numeric columns with generous horizontal gutters, inline proportional micro-bars powered by `--chart-*` tokens, and keyboard-focusable rows highlighting with `--surface-hover`.

---

## 4. Workflow & Enforcement

1. **Optional Interactive Calibration**: For open-ended layouts, chart variations, animations, or copy exploration, use TasteLab (`tastelab-calibration` skill). `.tastelab/tastelab.toml` injects `design-tokens.css` directly into every preview iframe—never duplicate raw values into TasteLab config.
2. **Before Designing**: Read `DESIGN.md` to confirm token intent and component patterns, then inspect `design-tokens.css` for exact token names.
3. **During Polishing**: Check spacing math, optical alignment along `--container-max`, tabular alignment, complete interactive states, and zero visual chrome bloat.
4. **Before Committing**: Promote any exploratory value into `design-tokens.css`, keep `DESIGN.md` strictly value-free, and run `npm run lint` to verify zero TypeScript, design-token, TasteLab config, or skill-sync violations.
