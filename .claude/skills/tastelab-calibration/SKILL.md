---
name: tastelab-calibration
description: Interactive browser calibration skill using PostHog TasteLab MCP for Franchise Circuit. Guides agents to calibrate layout direction, motion feel, and UI copy with the user in a token-styled browser tab before writing React code.
---

# TasteLab Visual, Motion & Copy Calibration

Use this skill **before** writing production React or CSS for open-ended layouts, new data visualizations, motion choreography, or editorial copy exploration whenever the TasteLab MCP server (`create_round` / `get_feedback`) is connected.

## Mandatory Pre-Read (Do This First)

1. **Read `DESIGN.md`** to align every sketch with Franchise Circuit's Nocturnal Stadium Broadsheet aesthetic, surface discipline, and zero-pill metadata rules.
2. **Inspect `design-tokens.css`** for exact CSS custom property names. `.tastelab/tastelab.toml` automatically injects `design-tokens.css` and the app's Google Fonts stylesheet into every sandboxed TasteLab iframe—**never** duplicate raw hex colors, `rgba()` strings, or raw font-family literals inside sketch HTML or `.tastelab/tastelab.toml`.

## Designing High-Signal Calibration Rounds

1. **Diverge Before Converging (4–6 Items Recommended)**:
   - On open-ended surfaces (new views, chart modes, drawers, or onboarding), combine 1–2 `question` items with 3–4 *structurally different* concepts—never 5 slight variations of the same card.
   - Use `question` items purposefully:
     - `text`: ask for visual references, anti-references, or framing goals.
     - `single_select` / `multi_select`: surface genuine trade-offs with concise options.
     - `spectrum`: calibrate a 1-to-5 axis (for example, `Dense analytical ledger` ↔ `Airy editorial broadsheet`).
     - `sketch`: give the user a canvas to draw a rough layout or annotate a pasted screenshot; inspect the returned PNG visually before sketching further.
2. **Write Token-Native Sketches (`ui`, `animation`, `pair`)**:
   - Style every HTML/CSS/JS sketch using Franchise Circuit's live CSS custom properties: `--background`, `--card`, `--secondary`, `--surface-hover`, `--foreground`, `--muted-foreground`, `--primary`, `--primary-fill`, `--primary-foreground`, `--border`, `--radius`, `--font-display`, `--font-sans`, `--font-mono`, `--chart-*`, `--league-*`, `--duration-*`, and `--ease-out-quint`.
   - Add `data-copy-slot="<slot_id>"` (and `data-copy-label="<Label>"`) on headlines, subheads, chart titles, and CTA labels so the reviewer can edit copy inline and return exact `before -> after` diffs.
   - Use `pair` items for direct A/B comparisons (such as compact vs. spacious table rhythm or alternative chart encodings) and `url` items (`http://localhost:3000`) when comparing proposed changes against the running app.
3. **Respect Broadsheet Restraint Even in Sketches**:
   - Keep sketches free of static metadata pills, nested bordered cards, `border-l-4` stripes, decorative `animate-pulse` dots, and off-system light/white backgrounds.
   - Pair numeric samples with `.tabular-nums` (`font-variant-numeric: tabular-nums`) and `var(--font-mono)` so typography reads identically to production.
4. **Respond Cleanly to Calibration Feedback**:
   - Wait for `create_round` to return verdicts (`accept`, `maybe`, `reject`), `direction` (`on_track`, `refine`, `rethink`), notes, copy diffs, question answers, and any user-drawn PNGs. If a client timeout interrupts `create_round`, recover with `get_feedback(round_id)`.
   - If feedback returns `direction: "rethink"` or rejects most concepts, **do not** tweak the same layout. Run a short reset round with targeted questions, a sketch canvas, or genuinely orthogonal layouts.

## Handoff

Once a direction is accepted in TasteLab, carry the winning layout, motion feel, and exact copy diffs straight into **`design-system`** to build the React implementation, followed by **`design-polish`** and **`design-lock-in`**.
