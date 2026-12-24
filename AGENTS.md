# AGENTS.md — Franchise Circuit

Canonical repository guidance for people and coding agents working on **Franchise Circuit**.

## Single-Source Design System
- Every concrete visual value (colors, shadows, fonts, radii, chart swatches, Hairline illustration tokens, and motion timing) lives exclusively in `design-tokens.css`.
- `DESIGN.md` documents semantic intent and component contracts and must remain strictly value-free.
- Always run `npm run lint` (`tsc --noEmit && tsx scripts/design-lint.ts`) after UI changes.
- Keep `data/corpus.sqlite` and `public/overview.json` synchronized via `npm run ingest` / `npm run verify` when touching corpus logic.
- Footer copyright line must remain `© 2026 Arabinda` (with nonbreaking space after `©`) linked to `https://arabinda07.github.io/`.
- Visible year ranges intentionally standardize on en dashes (`–`) per Matthew Butterick’s *Practical Typography* (taking precedence over Hallmark’s Gate 19 en-dash flag).

---

## External Design & Accessibility Repositories

All four repositories below were inspected for documentation, source guidance, license terms, security posture, and runtime compatibility before integration:

### 1. Hallmark
- **URL**: https://github.com/Nutlope/hallmark
- **Version / License**: v2.0.0 · **MIT License** (`Copyright (c) 2026 Hallmark contributors`)
- **Compatibility & Security**: Zero-dependency Node 18+ static checker (`skills/hallmark/scripts/sloplint.mjs`). Rendered browser mode (`--render`) requires headless Chrome/Puppeteer, which are not installed in this container.
- **How It Was Used**:
  - Applied Floor/Reflex/Finish guidance across typography, containment (no card-inside-card, no thick left stripes), scrollbar-safe cover layout, honest copy, and zero-default-Tailwind-swatch discipline (`design-tokens.css`).
  - Added the Hallmark header stamp and pre-emit critique comment at line 1 of `src/index.css` (Gate 20).
  - Ran `sloplint.mjs src --scope app --genre editorial --json` before and after changes, fixing all Floor static failures (`Gate 19` en-dashes, `Gate 20` CSS stamp, `Gate 34` `100vw` scrollbar overflow, `Gate 63` stacked middle-dot strings), `Gate 49` long clickable labels, `Gate 74` stock `#64748b` swatch, and `F2` ASCII ellipses.
  - **Not run**: `sloplint --render` (headless Chromium/Playwright unavailable in this runtime environment).

### 2. Astryx
- **URL**: https://github.com/meta/astryx
- **Version / License**: `@astryxdesign/core` v0.7.34 (Beta) · **MIT License** (`Copyright (c) 2026 Meta Platforms, Inc.`)
- **Compatibility & Security**: Compatible with React 19 (`react >=19.0.0`), **but not installed** because it is currently in Beta, requires `@stylexjs/stylex ^0.19.0` as a peer dependency, ships its own parallel CSS reset/token system that risks colliding with our strict `design-tokens.css` / `scripts/design-lint.ts` single-source contract, and overlaps with our existing accessible Radix Dialog and local primitives. (Note: `@astryxdesign/vega` and `@astryxdesign/charts` are `0.0.0-bootstrap.0` placeholders and were not installed.)
- **How It Was Used**:
  - Adopted documented design specifications directly on our existing Radix and local UI primitives:
    - `docs/families/navigation-destinations.md` — roving `tabIndex`, Arrow/Home/End keys, active indicator, and URL hash sync in `src/components/ui/tabs.tsx` and `src/App.tsx`.
    - `docs/families/input-fields.md` — explicit ARIA labels, accessible clear-search button (`X`), 14px+ input floor, and clear focus rings in `src/components/CorpusExplorer.tsx`.
    - `docs/families/overlay-dismissal.md` — Escape/backdrop dismissal, focus trapping/return, and clear drawer header structure via `@radix-ui/react-dialog` in `src/components/ui/sheet.tsx`.
    - `docs/design/reduced-motion.md` (`DR1`) — opacity-only cross-fade ≤ 200ms with zero spatial travel, scaling, or springing under `prefers-reduced-motion` in `src/index.css` (cited in source comment).
    - `docs/design/non-text-contrast.md` (`DR1–DR6`) — verified ≥ 3:1 non-text contrast for form borders (`--input` at 3.51:1) and distinct hover/focus table row states.

### 3. Hairline
- **URL**: https://github.com/lucasmarkes/hairline
- **Version / License**: `@lucasmarkes/hairline` v0.5.1 · **MIT License** (`Copyright (c) 2026 Lucas Marques`)
- **Compatibility & Security**: Zero runtime dependencies, ESM only, optional peer `react >=18` (compatible with React `^19.0.1`). Every figure shares one global `requestAnimationFrame` loop that stops when offscreen or at rest, renders with an accessible `label`/`aria-label`, and automatically honors `prefers-reduced-motion`.
- **How It Was Used**:
  - Installed `@lucasmarkes/hairline` via npm and wrapped three domain-appropriate subordinate figures in `src/components/HairlineAccent.tsx` (with MIT attribution comment and URL):
    - `Plot` — overview loading state in `src/App.tsx` (`surface="background"`, `play`).
    - `Loupe` — empty search/filter state in `src/components/CorpusExplorer.tsx`.
    - `Sieve` — filtered-empty match receipt state in `src/components/MatchupAuditSheet.tsx`.
  - Themed exclusively via `--hairline-plate`, `--hairline-hi`, `--hairline-edge`, `--hairline-mid`, `--hairline-lo`, and `--hairline-stroke` declared in `design-tokens.css` so plates vanish seamlessly onto warm paper.

### 4. Unslop
- **URL**: https://github.com/heydamir/unslop
- **Author & License**: Damir Sokolovsky (`@heydamir`) · **Creative Commons Attribution 4.0 International (CC-BY-4.0)** — attribution required and provided here and in adapted comments.
- **Compatibility & Security**: Documentation/audit skill (`skills/unslop/SKILL.md`, `references/signs.md`); zero runtime packages installed. Video/story rendering script (`scripts/story.mjs`) requires Playwright + ffmpeg, which are not installed and were not run.
- **How It Was Used**:
  - Executed the nine-pass review (*Spacing → Color → Icons → Copy → Type → Layout → Details → Visuals → Motion*) across the warm-paper broadsheet:
    - **Spacing**: Aligned spacing tokens and container rhythm on the 4px scale.
    - **Color**: Replaced nocturnal slate with a single warm-paper neutral ramp (`--background`, `--card`, `--secondary`) and one darkened turf-emerald accent (`--primary`), removing pure absolutes and preserving 60/30/10 restraint.
    - **Icons**: Kept Lucide line icons exclusively as functional affordances (`Search`, `X`, `ArrowUpRight`, `Download`, `ExternalLink`, `Info`).
    - **Copy**: Shortened placeholders (`Search players or pairs`), removed trailing ellipsis ASCII (`...` → `…`), used sentence case for status values (`Pass` / `Fail` instead of `PASS` / `FAIL`), and kept real Cricsheet data untouched.
    - **Type**: Preserved Franchise Circuit's `Barlow Condensed` + `DM Sans` + `JetBrains Mono` identity, removed negative tracking on small text (`--tracking-body: 0em`), enforced `tabular-nums`, and avoided uppercase micro-labels.
    - **Layout / Details / Visuals / Motion**: Separated directory cards cleanly with concise action buttons, kept single-level hairline containment, distinguished table header/hover/focus states, added subordinate Hairline accents only to empty/loading states, and kept transitions compositor-only with one curve (`--ease-out-quint`).

---

## Verification Honesty Policy
- Always report exactly which checks actually ran (e.g., `npm run lint`, `vite build`, Hallmark static `sloplint.mjs`, programmatic WCAG contrast math, HTTP endpoint probes).
- Never claim a rendered browser check (desktop/narrow screenshots, `sloplint --render`, Playwright) passed if no headless browser is installed in the environment.
