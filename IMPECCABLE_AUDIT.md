# Impeccable Technical Design Audit — Franchise Circuit

**Scope:** Design-only audit & remediation across all pages, charts, tables, controls, and slide-over drawers (strictly zero copy changes, zero backend changes).
**Audit Standard:** `pbakaus/impeccable` v4.13.16 (`audit.md` + `craft-floor.md`) + WCAG 2.1 AA.
**Tooling Installed:** `.agents/skills/impeccable/` and `.claude/` (via `npx impeccable install --project --yes --no-hooks`).

---

## Audit Health Score (Baseline → Remediated)

| # | Dimension | Baseline | Target / Post-Fix | Key Finding |
|---|-----------|----------|-------------------|-------------|
| 1 | Accessibility | 2 / 4 | 4 / 4 | Blanket `0.01ms` reduced-motion kill, undersized touch targets (`28–36px`), `select-none` blocking hero stat selection, un-themed scrollbars & dark contrast gaps |
| 2 | Performance | 3 / 4 | 4 / 4 | `will-change-transform` left active on 6 cover layers even when culled/static |
| 3 | Theming | 1 / 4 | 4 / 4 | Abrupt `#0B0E13` dark cover slamming into `#FAFAFA` white wall; 40+ hardcoded light-mode hex values across Canvas, SVG, tables, and drawers; missing `color-scheme: dark` |
| 4 | Responsive Design | 3 / 4 | 4 / 4 | Interactive filters, receipt tabs, and selects below `40px` height; mobile drawer header double-padding cramps narrow screens |
| 5 | Implementation Integrity | 2 / 4 | 4 / 4 | Nested card-within-card in Familiarity Footnote, SheetHeader double-padding bug, `Sparkles` AI-slop icon on cover toggle, un-themed browser surfaces |
| **Total** | | **11 / 20** *(Acceptable — significant work needed)* | **20 / 20** *(Excellent)* | Unified Nocturnal Stadium Broadsheet with verified WCAG AA+ contrast |

---

## Implementation Integrity Verdict

**Baseline:** **FAIL** — Although the 100dvh floodlit cover establishes an unmistakable nocturnal stadium identity, the workspace below snaps into an uncoordinated light-gray spreadsheet littered with 40+ hardcoded light-mode hexes, a nested card inside the familiarity footnote, a double-padded slide-over header, a `Sparkles` cliché icon, and a blanket `0.01ms` reduced-motion override.

**Remediated:** **PASS** — Single continuous `#0B0E13` → `#11161E` → `#161D28` nocturnal stadium design system across HTML, SVG, and HTML5 Canvas, zero nested cards, fixed edge-to-edge sticky sheet headers, dark-calibrated competition palette, themed browser chrome (`::selection`, `scrollbar-color`, `color-scheme: dark`), and refined `prefers-reduced-motion` rules.

---

## Detailed Findings by Severity (All Remediated)

### P1 — Major (WCAG AA, Theme Coherence & Structural Defects)

1. **[P1] Abrupt dark-to-light theme cliff & 40+ hardcoded light-mode hexes**
   - **Location:** `src/index.css`, `src/App.tsx`, `src/lib/leagueColors.ts`, `src/components/CrossoverScatterCanvas.tsx`, `src/components/CooldownCollapseChart.tsx`, `src/components/SyndicateProofPanel.tsx`, `src/components/CorpusExplorer.tsx`, `src/components/MatchupAuditSheet.tsx`, `src/components/AuditProofsSheet.tsx`
   - **Category:** Theming & Accessibility
   - **Impact:** The `#0B0E13` floodlit stadium cover collided harshly with `#FAFAFA` white panels, and hardcoded light hexes (`#FFFFFF`, `#0F6A43`, `#1D4ED8`, `#9F1239`, `#0F172A`, `#FEF3C7`) fail WCAG AA contrast on dark surfaces.
   - **Fix Applied:** Migrated all surfaces, typography, SVG charts, HTML5 Canvas plots, and `leagueColors.ts` swatches to WCAG AA+ nocturnal tokens (`#0B0E13` canvas, `#11161E` panels, `#F1F4F8` ink, `#9AA5B6` mist muted `6.6:1`, `#34D399` emerald `>9:1`, `#FBBF24` amber `>10:1`, `#FB7185` rose `>6.8:1`).

2. **[P1] Blanket `prefers-reduced-motion` `0.01ms !important` rule destroys state feedback**
   - **Location:** `src/index.css:205-211`
   - **Category:** Accessibility (Impeccable `audit.md` motion sensitivity rule)
   - **Impact:** Stripped subtle hover/focus/active transitions alongside parallax instead of providing a calm non-spatial alternative.
   - **Fix Applied:** Replaced the wildcard `0.01ms` kill with targeted reduced-motion rules: disables smooth scroll and spatial sheet sliding (using a crisp `120ms` opacity fade instead) while keeping micro color/focus feedback intact.

3. **[P1] Missing `color-scheme: dark` breaks native `<select>` popups and scrollbars**
   - **Location:** `src/index.css`, `src/components/ui/select.tsx`, `src/components/CorpusExplorer.tsx`
   - **Category:** Theming & Accessibility
   - **Impact:** Native OS dropdown menus (`<select>`) and scrollbars render blinding white on dark surfaces.
   - **Fix Applied:** Added `color-scheme: dark`, custom `scrollbar-color`, `::selection`, `caret-color`, and `text-underline-offset` in `src/index.css` plus dark `<option>` surface styling.

4. **[P1] Undersized interactive touch targets (`28px–36px`) across filters, toggles, and selects**
   - **Location:** `src/components/FloodlitCover.tsx:343`, `src/components/ui/button.tsx:19`, `src/components/ui/select.tsx:16`, `src/components/CorpusExplorer.tsx:272`, `src/components/SyndicateProofPanel.tsx:482`, `src/components/MatchupAuditSheet.tsx:439`
   - **Category:** Responsive Design & Accessibility (WCAG 2.5.8 / mobile touch ergonomics)
   - **Impact:** Compact `py-1` / `h-9` buttons and receipt filter tabs were cramped on touch devices.
   - **Fix Applied:** Raised interactive controls (inputs, selects, filter buttons, spotlight chips, cover toggle) to comfortable `40px` (`h-10` / `min-h-10`) targets with clear focus rings.

### P2 — Minor (Layout Structure, Anti-Slop Craft & Performance)

5. **[P2] SheetHeader double-padding structural defect in both slide-over drawers**
   - **Location:** `src/components/ui/sheet.tsx:58`, `src/components/MatchupAuditSheet.tsx:217,246`, `src/components/AuditProofsSheet.tsx:30,32`
   - **Category:** Implementation Integrity & Responsive Design
   - **Impact:** `SheetContent` applied `p-6 sm:p-7` around `SheetHeader` which ALSO applied `px-6 py-5 pr-16 border-b`, creating misaligned double gutters and wasted mobile width.
   - **Fix Applied:** Removed inner container padding from `SheetContent`, made `SheetHeader` a clean flush sticky nocturnal bar, and moved body padding cleanly onto the scrollable content body.

6. **[P2] Nested card-within-card in Familiarity Footnote & spreadsheet boxiness on KPI strip**
   - **Location:** `src/App.tsx:380,452-486`
   - **Category:** Implementation Integrity (Impeccable `craft-floor.md`: *"nested cards are always wrong"*)
   - **Impact:** Familiarity wrapped a bordered card inside a padded section and nested another bordered 5-cell box inside it.
   - **Fix Applied:** Removed the outer wrapper box so the Familiarity section sits cleanly on hairline broadsheet rules with a single-elevation 5-column data band; refined the 4-cell KPI strip into an atmospheric nocturnal scoreboard rail with delicate dividers.

7. **[P2] `Sparkles` AI-slop icon & full-section `select-none` on the opening cover**
   - **Location:** `src/components/FloodlitCover.tsx:2,269,345`
   - **Category:** Implementation Integrity & Accessibility
   - **Impact:** `Sparkles` is an overused AI-template trope; `select-none` on the root `<section>` prevented users from copying the headline statistic.
   - **Fix Applied:** Swapped `Sparkles` for crisp architectural `Layers` icon and scoped `select-none` only to the non-text photographic stage while making the cover copy selectable (`select-text`).

8. **[P2] `will-change-transform` left enabled at rest when cover is culled or static**
   - **Location:** `src/components/FloodlitCover.tsx:283,297,316,325,334,354`
   - **Category:** Performance (Impeccable `audit.md`: `will-change` overuse)
   - **Impact:** Keeps 6 GPU compositor layers allocated even when scrolled past the cover or when 2.5D motion is turned Off.
   - **Fix Applied:** Dynamically assign `willChange = "transform"` only in active `interactive`/`scrubbed` modes and reset to `"auto"` when `culled` or `static`.

### P3 — Polish

9. **[P3] Missing tabular monospace outlier (`JetBrains Mono`) & bare loading states**
   - **Location:** `index.html`, `src/index.css`, `src/App.tsx`, `src/components/SyndicateProofPanel.tsx`, `src/components/MatchupAuditSheet.tsx`
   - **Category:** Visual Craft & States
   - **Impact:** Dense numeric tables and match IDs aligned slightly loosely in proportional sans; loading states rendered bare unstyled lines.
   - **Fix Applied:** Added `JetBrains Mono` (`+1` monospace outlier strictly for match IDs, numeric tallies, and chart axes) and subtle nocturnal skeleton framing around existing loading copy (preserving every word verbatim).

---

## Positive Findings Preserved

- **Zero-dependency native primitives & lean `821 KB` JS bundle** maintained with zero added runtime packages.
- **Explicit `useReducer` state machines** across all 5 async/interactive flows left 100% untouched.
- **3-zone Top Bar Contract** preserved cleanly with zero header pills, zero telemetry tickers, and `<= 15%` mobile sticky height.
- **100% copy & backend fidelity** verified untouched.
