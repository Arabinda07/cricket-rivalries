---
name: design-lock-in
description: Lock-in and pre-commit verification skill for Franchise Circuit. Turns exploratory design edits into clean, canonical design-tokens.css entries, keeps DESIGN.md strictly value-free, and runs npm run lint before handoff.
---

# Design Lock-In & Pre-Commit Ship Flow

Use this skill whenever the user says a design is approved ("lock it in", "ship this", "looks good") or before finishing any UI change.

## Step 1 — Eliminate Stray Exploratory Values
1. Scan every modified `.tsx`, `.ts`, and `.css` file for temporary hex colors, `rgba()` strings, raw Tailwind palette classes (`bg-slate-*`, `text-emerald-*`, `bg-white`, `text-black`), inline shadows, or raw font-family strings.
2. Replace every instance with an existing semantic token from **`design-tokens.css`**.
3. If an intentionally new visual value is genuinely required:
   - Add it to the appropriate numbered section of **`design-tokens.css`** with a clear semantic name (describe *purpose*, never the raw color name, unless it belongs to the categorical `--chart-*` / `--league-*` / `--mco-*` palette).
   - Never duplicate that value anywhere else in the codebase.

## Step 2 — Keep `DESIGN.md` Synced & Strictly Value-Free
1. If you introduced a new token family, semantic role, or reusable UI component pattern, document *what it is for* and *when to use it* in **`DESIGN.md`**.
2. **Never paste raw values** (hex codes, `rgb()`, `rgba()`, pixel/rem numbers, or timing literals) into **`DESIGN.md`**. Always point readers to **`design-tokens.css`** for values.

## Step 3 — Sync Skills (If Skill Rules Changed)
- If you refined any design skill rule during lock-in, keep `.agents/skills/` and `.claude/skills/` byte-identical so every coding agent follows the same contract.

## Step 4 — Run Pre-Commit Verification Gates
Run the full lint and build gates before concluding:
1. `npm run lint` — verifies TypeScript (`tsc --noEmit`) **and** all automated design lint rules (`no-raw-colors`, `no-values-in-design-md`, `no-undefined-tokens`, `no-off-system-utilities`, `no-cyclic-tokens`, `tastelab-config-sync`, `skills-contract-sync`).
2. `npm run build` — verifies `design-tokens.css` and all application assets compile cleanly into the production bundle.
3. Keep `.tastelab/tastelab.toml` free of duplicated color values—every visual value belongs exclusively in **`design-tokens.css`**.

Never mark a design task locked in while any design-lint or TypeScript violation remains.
