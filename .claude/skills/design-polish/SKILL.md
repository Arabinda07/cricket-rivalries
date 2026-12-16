---
name: design-polish
description: Refinement and visual critique skill for Franchise Circuit. Guides agents through an optical, spatial, accessibility, and chrome-reduction polish pass after a working draft exists, grounded in DESIGN.md.
---

# Design Polish & Visual Critique

Use this skill **after** a layout or component works functionally and **before** locking tokens in. Always verify decisions against **`DESIGN.md`**.

## 1. Cut Redundant Chrome First
- Check every chart, table, and tab header for stacked utility bars. Consolidate controls into **one** calm bar above the figure; move contextual summaries below the visual as quiet editorial captions.
- Verify top tab entry padding is identical across all primary tabs so switching tabs causes zero vertical jump.
- Remove any decorative icons, static pills, or redundant subtitles that repeat what the headline or data already communicates.

## 2. Audit Spatial Rhythm & Optical Alignment
- **Shared Broadsheet Rail**: Confirm cover copy, sticky masthead, main sections, and footer align along `--container-max` with matching horizontal gutters.
- **Outer ≥ Inner Padding**: Container padding must always be greater than or equal to inner child gaps; never crowd numeric table columns or chart edges.
- **Heading-to-Figure Coupling**: Leave noticeably more breathing room *above* a chapter heading than *between* the heading and its chart or table.
- **Readable Prose Measure**: Ensure explanatory paragraphs stay constrained near `--measure-prose` and headings use `text-wrap: balance` to prevent single-word orphans.

## 3. Verify Complete Interactive & Responsive States
- **Interactive Parity**: Inspect resting, hover (`--surface-hover` / `--border-hover`), active press (`active:scale-[0.98]`), keyboard `:focus-visible` (`--ring`), and disabled states on every clickable control.
- **Data States**: Confirm loading skeletons, empty-filter states, and error recovery actions all inherit nocturnal `--card` / `--secondary` surfaces with zero white flashes.
- **Touch & Reduced Motion**: Keep interactive targets comfortable on mobile, avoid sticky headers exceeding mobile viewport budgets, and ensure `prefers-reduced-motion` settles cleanly without broken visibility.

## 4. Check Data-Visualization Craft
- Every chart must remain crisp and legible over `--chart-surface`: check axis tick alignment (`.font-data` / `--font-mono`), label halos (`--chart-label-halo`) preventing collision, and clear legend/hover parity.
- Ensure no critical semantic state relies on hue alone—pair `--primary`, `--signal-amber`, and `--signal-rose` with explicit text, signs, or numeric units.

## Handoff

- If two micro-interactions, spacing rhythms, or copy phrasings remain close calls and TasteLab MCP is connected, run a quick **`tastelab-calibration`** `pair` or `copy` round before deciding.
- When visual hierarchy, spacing, and interactive states feel effortless, run **`design-lock-in`** to promote any new values to `design-tokens.css` and pass all lint checks.
