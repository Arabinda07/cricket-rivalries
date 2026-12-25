# Design System: Franchise Circuit

> **Single Source of Truth**: Every concrete token value (colors, chart palettes, font stacks, type scale, layout measures, radii, shadows, Hairline illustration tokens, and motion timings) lives exclusively in **`design-tokens.css`**.
> This document intentionally holds **no raw values**. Read this guide to understand *what* each token, style, and component is for; inspect or edit **`design-tokens.css`** whenever you need or change an actual value.

---

## 1. Aesthetic Direction & Non-Negotiable Principles

**North Star — "Warm-Paper & Warm-Charcoal Editorial Broadsheet"**

Franchise Circuit opens with a floodlit nocturnal stadium cover that transitions across a crisp hairline seam into a warm-paper editorial workspace by default, with an optional Warm Charcoal dark mode toggled from the masthead. Calm archival surfaces, elevated card sheets, hairline dividers, calibrated ink, and disciplined turf-emerald and amber signals let dense ball-by-ball cricket evidence read effortlessly across both light and low-light sessions.

### Core Rules
- **One Source of Truth**: Never hardcode raw color literals, shadows, or font-family strings inside components, stylesheets, or this document. Always consume CSS custom properties declared in `design-tokens.css` (both `:root` light defaults and `:root.dark` Warm Charcoal overrides, plus the runtime token resolver for HTML5 Canvas).
- **Color Allocation Discipline**: Dominant warm-paper (or warm-charcoal in dark mode) ground carries the reading field; subtle stone/graphite tracks and elevated card panels structure figures and tables; turf-emerald and calibrated amber accents are reserved strictly for high-intent actions and meaningful quantitative signals.
- **Zero Static Pill Clutter**: Never wrap passive metadata (counts, dates, countries, league tags) in rounded pill capsules. Render metadata as clean inline typography separated by commas, spaces, or hairline columns rather than stacked middot chains.
- **Whitespace Over Nested Boxes**: Avoid placing bordered cards inside bordered cards and prohibit thick left accent stripes. Separate chapters with generous vertical breathing room and single hairline rules.
- **No Hue-Only State Signaling**: Pair semantic signal colors with explicit text labels, icons, or quantitative values so meaning survives color-vision deficiency.
- **Enforced Before Commit**: Run `npm run lint` (TypeScript + design linter) before finalizing any UI edit.

---

## 2. Token Taxonomy (What Every Token Is For)

Inspect **`design-tokens.css`** for all live values. Use the semantic roles below when styling any element:

### Surfaces & Ink
| Token | Intended Role |
| :--- | :--- |
| `--background` | Root warm-paper ground and sticky masthead base. |
| `--foreground` | Primary headlines, emphasized numerals, and high-contrast charcoal ink. |
| `--card` / `--card-foreground` | Elevated paper panels, figure frames, tables, and slide-over drawers. |
| `--popover` / `--popover-foreground` | Floating menus and elevated interactive overlays. |
| `--secondary` / `--secondary-foreground` | Recessed stone toolbars, table headers, segmented tracks, and lead KPI shading. |
| `--surface-hover` | Interactive table row hover and button hover surface. |
| `--segment-active` | Crisp elevated active trigger fill inside recessed segmented control tracks. |
| `--muted` / `--muted-foreground` | Subdued surface tint and secondary explanatory prose, axis labels, and captions. |
| `--accent` / `--accent-foreground` | Subtle emerald-tinted highlight surface paired with high-contrast emerald ink. |

### Primary Actions, Borders & Focus
| Token | Intended Role |
| :--- | :--- |
| `--primary` | Turf-emerald accent for text highlights, active tab indicator bars, editorial links, and checkbox accents. |
| `--primary-hover` | Deeper (light) or brighter (dark) emerald ink shift applied on `.broadsheet-link` hover alongside a subtle `--accent` surface tint. |
| `--primary-fill` / `--primary-fill-hover` | Solid high-contrast emerald fill for primary CTA buttons and active filter buttons. |
| `--primary-foreground` | Light ink used exclusively on top of `--primary-fill`. |
| `--ring` | Keyboard `:focus-visible` outline color across every interactive control. |
| `--selection-bg` | Text selection highlight tint. |
| `--border` | Default hairline divider between sections, cards, and table rows. |
| `--border-hover` | Elevated neutral border on hovered interactive cards, outline buttons, and selects. |
| `--border-active` | Crisp border defining the active trigger inside a segmented control track. |
| `--input` | Accessible form field, native select, and outline button resting border. |

### Semantic Data Signals
| Token | Intended Role |
| :--- | :--- |
| `--signal-amber` | Cross-league surge figures, role-flip highlights within twelve months, and low-sample warnings. |
| `--signal-amber-surface` / `--signal-amber-border` | Quiet tinted banner surface and hairline edge for archival coverage notes. |
| `--signal-rose` | Negative batter deltas (runs below baseline) and error states. |
| `--signal-cobalt` | Mid-tier multi-league spread band and same-owner comparison series. |

### Opening Cover, Overlays & Shadows
| Token | Intended Role |
| :--- | :--- |
| `--cover-bg` / `--cover-foreground` / `--cover-accent` | Dedicated dark-photo backing, light cover headline/prose ink, and turf highlight over the opening stadium photograph. |
| `--cover-primary-fill` / `--cover-primary-fill-hover` / `--cover-primary-foreground` | Solid primary button fill and contrasting ink used strictly over the opening cover photo. |
| `--cover-glass-bg` / `--cover-glass-hover` | Translucent dark control fill over opening stadium photography. |
| `--cover-glass-border` / `--cover-glass-border-strong` | Hairline glass edge for cover controls and secondary hero buttons. |
| `--cover-scrim` / `--cover-veil-gradient` | Full-edge dark photographic contrast scrim and radial text backing keeping light cover typography and glass actions crisp all the way to the bottom edge. |
| `--overlay-backdrop` | Soft dimmed modal/drawer backdrop scrim behind slide-over sheets. |
| `--tooltip-bg` | High-contrast paper tooltip surface over scatter canvas. |
| `--shadow-sheet` / `--shadow-tooltip` | Soft neutral ambient elevation reserved strictly for floating overlays and drawers. |

### Data Visualization & Hairline Illustration Palettes
- **Chart Structural & Series Tokens (`--chart-*`)**: Govern paper plot backgrounds, subtle gridlines and axes, text halos, crosshairs, dot strokes, row hovers, and emerald/amber/cobalt/rose series fills and ribbons.
- **Competition Swatches (`--league-*`)**: Distinct light-paper and warm-charcoal categorical colors for all eleven franchise leagues plus T20I, ODI, and Test baselines.
- **Ownership Group Swatches (`--mco-*`)**: Distinct light-paper and warm-charcoal categorical colors for multi-club franchise ownership groups and independent franchises.
- **Hairline Figure Tokens (`--hairline-*`)**: Bind `@lucasmarkes/hairline` plates, lit highlights, silhouettes, receding strokes, and line weight directly to semantic surface tokens so empty/loading figures vanish seamlessly onto both warm-paper and warm-charcoal backgrounds.
- **SVG vs. Canvas Usage**: SVG charts consume `var(--chart-*)` and `var(--league-*)` directly in attributes. HTML5 Canvas charts resolve the exact same variables through the shared runtime CSS variable reader and flush cached tokens immediately on theme transitions.

### Typography, Layout, Radii & Motion
- **Font Families**: Two-font broadsheet pairing — `--font-display` (condensed editorial headlines, wordmark, and scoreboard figures) and `--font-sans` (explanatory prose, UI controls, and proportional tabular lining figures across tables and charts), with `--font-mono` reserved strictly for code contexts with ligatures disabled.
- **Helper Classes**: `.broadsheet-tab-title`, `.broadsheet-heading`, `.broadsheet-wordmark`, `.broadsheet-card-title`, `.broadsheet-subhead`, `.broadsheet-kpi-lead`, `.broadsheet-kpi`, `.broadsheet-kpi-drawer`, `.broadsheet-cover-lead`, `.broadsheet-body`, `.broadsheet-input`, `.broadsheet-sm`, `.broadsheet-caption`, `.broadsheet-link`, `.broadsheet-link-subtle`, `.measure-prose`, `.measure-card`, `.font-display`, `.font-data`, and `.tabular-nums`.
- **Layout, Radii & Motion**: Shared `--container-max` rail, calibrated `--measure-prose` / `--measure-card` reading caps, `--tracking-caps` all-caps spacing, subtle dark-mode body tracking compensation, `--radius` scale, and compositor-only transitions honoring `prefers-reduced-motion` (opacity cross-fades only without spatial travel).

---

## 3. Component Catalog & Contracts

### Navigation & Workspace Shell
- **Floodlit Opening Cover**: Full-viewport photographic cover using dedicated `--cover-*` tokens with a full-edge dark scrim so light copy and glass actions stay legible all the way to the hairline workspace seam.
- **Sticky Broadsheet Masthead**: Strict three-zone bar — single-line brand wordmark left, three single-line primary tabs center (with sliding `--primary` bottom indicator, URL hash sync, and roving keyboard navigation), and a compact theme toggle paired with `Audit and proofs` right.
- **Underline-Free Editorial Links (`.broadsheet-link`, `.broadsheet-link-subtle`)**: All inline text links and text actions omit text underlining and signal interactivity through a color shift (`--primary-hover` / `--primary`), subtle `--accent` background tint on hover, and visible `--ring` focus outline.
- **Unified Tab Entry & Editorial Headers**: Every primary tab opens at the same vertical rhythm with an asymmetric two-zone header (headline + prose left; workspace Era/Scope controls or cohort context right).

### Interactive UI Primitives
- **Button (`default`, `outline`, `ghost`)**: Single-line controls with accessible touch height, `--radius-md`, crisp press feedback via `--ease-out-quint`, and `--ring` focus outline.
- **Tabs & Segmented Controls (`TabsList` / `TabsTrigger`)**: Supports `underline` navigation tabs and recessed `segmented` tracks (`--secondary` track bordered by `--border` with a sliding `--segment-active` / `--border-active` indicator). Uses `tabs` ARIA semantics for real tabpanels and `radio` semantics for mode/filter switches, with roving focus and full Arrow/Home/End keyboard navigation.
- **Native Select & Search Inputs**: High-contrast `--input` resting edges, clear-query button inside search inputs, visible labels/ARIA descriptions, and inherited native menu polarity via `color-scheme`.
- **Slide-Over Sheets (`Sheet`, `MatchupAuditSheet`, `AuditProofsSheet`)**: Full-height `--card` drawer over soft `--overlay-backdrop` with `--shadow-sheet`, ESC/backdrop dismissal, focus trap and return, and tabbed internal views.
- **Hairline Empty & Loading Accents (`HairlineAccent`)**: Subordinate interactive isometric figures (`Plot`, `Loupe`, `Sieve`) synced to the active light or dark theme and reserved strictly for overview loading, empty matchup search results, and filtered-empty receipt drawers. Respects `prefers-reduced-motion` and shares a single idle-pausing animation loop.

---

## 4. Workflow & Enforcement

1. **Before Designing**: Read `DESIGN.md` to confirm token intent and component patterns, inspect `design-tokens.css` for exact token names, and review `AGENTS.md` for upstream repository guidance and license attribution.
2. **During Polishing**: Apply Hallmark Floor/Reflex/Finish rules, Astryx accessibility patterns, and Unslop nine-pass review discipline.
3. **Before Committing**: Promote any exploratory value into `design-tokens.css`, keep `DESIGN.md` strictly value-free, and run `npm run lint` to verify zero TypeScript, design-token, TasteLab config, or skill-sync violations.
