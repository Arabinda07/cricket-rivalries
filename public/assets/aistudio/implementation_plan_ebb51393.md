# Franchise Circuit: Ruthless Simplification & Primary-Data Truth Upgrade

This plan removes 4,500+ lines of dead legacy code, fixes four verified data and accounting bugs exposed by our corpus audit, and refocuses **Franchise Circuit** into a crisp **1-screen floodlit stadium cover** flowing directly into **3 plain-English interactive tabs** backed by 100%-reconciled Cricsheet ball-by-ball match receipts.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> All three product and editorial decisions from our review are locked in below. Review the simplification targets and data-integrity guarantees before clicking **Proceed**.

- **Confirmed Decision 1 (Structure & Arrival)**: **Option 2 — 1-screen floodlit cover + 3 clean tabs** (`The Proof`, `Rivals & Teammates`, `Matchup Lookup`). Eliminates the 340vh dark parallax scroll detour while keeping the signature Z-sandwiched floodlit stadium title card and batter silhouette as an immediate, full-viewport opening (`100dvh`) with direct buttons to jump straight into the proof or rivalry lookup.
- **Confirmed Decision 2 (Honest Headline Proof)**: Lead with **apples-to-apples T20 (80.5% of dual-format pairs played more Franchise T20 than T20I balls in 2021–2026)** alongside the honest **both-format share (43.9% all-time / 54.7% since 2021)**—ending the selection-bias trap where 53% of the old "73.6%" pool had zero international deliveries.
- **Confirmed Decision 3 (Familiarity Analysis)**: Fold the statistically flat familiarity finding (every survivorship-controlled scoring band crosses zero, with only 9 pairs past 150 balls) into a **compact plain-English footnote card** at the bottom of `The Proof` instead of maintaining a 481-line primary tab.

---

## 1. Core Problems Being Eliminated (Before → After)

| Dimension | Current State (Measured) | Target After Upgrade |
| :--- | :--- | :--- |
| **Codebase footprint** | **13,130 lines** (31 files; 4,526 dead lines) | **~5,400 lines** (~16 clean files; **~59% cut**) |
| **Initial data download** | **2.44 MB** verbose `overview.json` | **~420 KB** compact payload (**~83% smaller**) |
| **Opening image weight** | **4.1 MB** (6 parallax assets + 1.87 MB unused raw JPGs) | **~950 KB** (2 cover assets; zero unused raw JPGs) |
| **Teammate receipt audit** | **9,511 pairs** mismatch summary vs. receipts | **0 mismatches** across all **107,010 pairs** |
| **Afghanistan coverage** | **0** players tagged Afghanistan (`Rashid Khan` = ICC World XI, `Nabi` = Uncapped) | **0** mislabeled stars + explicit Cricsheet coverage note |
| **Navigation & clarity** | 340vh scroll detour + 4 jargon-heavy tabs | 1-screen floodlit cover + **3 plain-English tabs** |

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Immediate Arrival (1-Screen Floodlit Cover — `100dvh`)**:
   - Opens directly on the floodlit stadium night photograph, monumental Z-sandwiched `FRANCHISE CIRCUIT` display title, and transparent RGBA batter silhouette with subtle mouse-driven depth (disabled on touch devices and under `prefers-reduced-motion: reduce`).
   - Zero scroll-jacking, zero 3-screen detour, zero header chrome cluttering the opening frame.
   - Two clear actions anchored cleanly in the lower-left dark margin: **`Read the proof`** (scrolls smoothly to the live broadsheet) and **`Look up a rivalry`** (opens directly on Tab 3 search).
2. **Seamless Transition into the 3-Tab Sports Broadsheet**:
   - **Sticky 3-Zone Masthead** (docked cleanly inside the live workspace): `Franchise Circuit` wordmark (returns to top) · **`The Proof`** / **`Rivals & Teammates`** / **`Matchup Lookup`** · **`Audit & proofs`**.
   - **Tab 1 — `The Proof`**:
     - *Honest Headline & 4-Cell Quantitative Strip*: Shows the verified **80.5% apples-to-apples T20 share (2021–2026)**, **both-format all-cricket share (43.9% all-time / 54.7% recent)**, **87x cross-league rematch surge (21 → 1,830)**, and **12,736 pairs flipping rivals ↔ teammates within 12 months**.
     - *Interactive Crossover Scatter*: Adds a clean **`T20 vs. T20I (apples-to-apples)` / `All formats (Tests + ODIs + T20Is)`** toggle directly above the Canvas Voronoi scatter plot, with every dot clickable to inspect match-ID receipts.
     - *Honest 87x Rematch Surge Chart*: Replaces the misleading "cooldown collapse" framing with what the raw data actually shows—annual single-league waits stayed flat (~357 days), while cross-league rematches surged **87x** from **21** in 2011 to **1,830** in 2025.
     - *Compact Familiarity Footnote Card*: A concise 1-card summary showing that across 565 survivorship-controlled repeat pairs, familiarity produces no statistically reliable shift in scoring rate (all 95% bands cross zero).
   - **Tab 2 — `Rivals & Teammates`**:
     - *Multi-Club Ownership Proof*: Translates statistical outputs into plain English ("observed rate vs. random-roster chance across 1,000 shuffles") and explicitly states the active player-pair denominator so every total reconciles transparently.
     - *Interactive Teammates ↔ Opponents Flip Timeline*: Retains the crisp dual-track role-flip timeline for the 10 spotlight pairs, fetching each pair's full chronological match history on demand instead of bloating the initial page payload.
   - **Tab 3 — `Matchup Lookup`**:
     - *Instant Full-Corpus Search*: Search all **107,010 indexed pairs** with plain-English headers (`Leagues spread`, `Runs vs. avg`, `12-month flips`, `Franchise vs. Intl`), league/ownership filters, and zero unexplained acronyms.
3. **Era-Aware Match-ID Audit Drawer**:
   - Clicking any matchup anywhere opens the slide-over audit dossier respecting the user's active era (`2008–2026` or `2021–2026`) with an in-drawer era switch, 100%-reconciled teammate + opponent match receipts, ESPNcricinfo links, and 1-click CSV export.

### Visual Identity & Typography

- Preserves the high-craft two-font system (`Barlow Condensed` display + `DM Sans` with `tabular-nums`) and crisp broadsheet light palette (`#FAFAFA` paper, `#FFFFFF` cards, `#111315` ink, `#0F6A43` turf emerald) paired with the single nocturnal floodlit stadium cover (`#0B0E13` slate, `#F4F5F2` chalk ink).
- Removes all unnecessary motion dependencies (`motion`) in favor of lean CSS transitions, ensuring zero flicker, zero layout shift, and responsive alignment across phone (`390px`), laptop (`1366px`), and desktop (`1440px`).

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Store Every Teammate Receipt in SQLite Instead of Skipping `<6`-Ball Pairs**
  - *Chosen Approach*: Remove the `franchiseBalls >= 6` shortcut during corpus ingestion so every pair with teammate appearances writes 100% of its teammate match receipts into `receipts`.
  - *Why*: Eliminates all **9,511** summary-vs-receipt mismatches (`HH Pandya vs JJ Bumrah`, `GJ Maxwell vs MP Stoinis`, etc.) and makes "numbers add up to the total" a 100% enforced invariant across all 107,010 pairs.
  - *Trade-Off*: Modest increase in local SQLite file size (~15–20 MB), zero impact on browser payload or query latency thanks to the composite `(batter_id, bowler_id)` index.

- **Decision 2: Curated Afghanistan Nationality Override + Explicit Cricsheet Coverage Note**
  - *Chosen Approach*: Map Afghanistan Men's international players (matched cleanly by canonical Cricsheet player ID) to `Afghanistan` while preserving honest `0` Cricsheet international ball counts and disclosing Cricsheet's omission of Men's Afghanistan internationals prominently in `Audit & proofs` and inside Afghan matchup dossiers.
  - *Why*: Restores `Rashid Khan` (previously `"ICC World XI"`), `Mohammad Nabi` (previously `"Domestic / Uncapped"`), `Mujeeb Ur Rahman`, `Noor Ahmad`, `Rahmanullah Gurbaz`, and `Naveen-ul-Haq` to accurate nationality tagging and brings `AD Hales vs. Mohammad Nabi` back into the cross-national dataset without fabricating international deliveries.

- **Decision 3: Slim Initial JSON Payload (`overview.json`) + On-Demand Timeline Loading**
  - *Chosen Approach*: Keep only the fields rendered by the scatter plot in the overview payload and load full role-flip event lists on demand from `/api/pairs/:batterId/:bowlerId`.
  - *Why*: Slashes initial JSON transfer from **2.44 MB** down to **~420 KB** (~83% faster initial paint and hydration) while reusing one single source of truth for match timelines.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

```
┌─────────────────────────────────────────────────────────────────────────┐
│             PRIMARY CRICSHEET PIPELINE & LIE-DETECTOR AUDIT             │
│                                                                         │
│  Cached Raw Cricsheet Zips (11 Franchise + T20I/ODI/Test + people.csv)  │
│   ├─► Afghanistan Canonical ID Nationality Registry (0 mislabeled)      │
│   ├─► Full Teammate + Opponent Receipt Ingestion (0 mismatches / 107k)  │
│   ├─► Apples-to-Apples T20 + Both-Format Dual Headline Aggregation      │
│   └─► Compact Overview Generator (~420 KB vs. old 2.44 MB)              │
│         │                                                               │
│         ▼                                                               │
│  Automated Audit Gate: 10/10 Golden Checksums · 0/107,010 Receipt Drift │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                  SLIM EXPRESS + SQLITE API (PORT 3000)                  │
│                                                                         │
│  • GET /api/overview              (~420 KB cached primary summary)      │
│  • GET /api/pairs/search          (parameterized 107k-pair SQLite query)│
│  • GET /api/pairs/:batter/:bowler (era-aware dossier + 100% receipts)   │
│  (Removed dead /api/players/search route & unused runtime packages)     │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│              SIMPLIFIED FRONTEND (1 COVER + 3 PLAIN TABS)               │
│                                                                         │
│  [1-Screen Floodlit Cover (100dvh, Z-sandwiched title + batter cutout)] │
│         │                                                               │
│         ▼                                                               │
│  [Sticky 3-Zone Broadsheet Masthead]                                    │
│   ├─► Tab 1: The Proof                                                  │
│   │     • Honest T20 (80.5%) + Both-Format (43.9%/54.7%) Proof Strip    │
│   │     • Canvas Scatter (T20-vs-T20I / All-Formats toggle)             │
│   │     • Honest 87x Cross-League Rematch Surge Chart                   │
│   │     • Compact Familiarity Null-Result Footnote Card                 │
│   ├─► Tab 2: Rivals & Teammates                                         │
│   │     • Plain-English Syndicate Shuffle Proof (transparent total)     │
│   │     • On-Demand Teammates ↔ Opponents Flip Timeline                 │
│   └─► Tab 3: Matchup Lookup (107k pairs, plain-English columns)         │
│         │                                                               │
│         └─► Universal Era-Aware Match-ID Audit Drawer + CSV Export      │
└─────────────────────────────────────────────────────────────────────────┘
```

### Verification & Proof Criteria (Executed Before Completion)

1. **Database Reconciliation Check**: Assert `0` mismatches across all **107,010** pairs for `franchise_balls`, `franchise_runs`, `franchise_dismissals`, `intl_balls`, and `teammate_matches` against `receipts`.
2. **Nationality & Coverage Check**: Assert `Rashid Khan`, `Mohammad Nabi`, `Mujeeb Ur Rahman`, `Noor Ahmad`, `Rahmanullah Gurbaz`, and `Naveen-ul-Haq` resolve to `Afghanistan` (`0` `"ICC World XI"`), and `AD Hales vs. Mohammad Nabi` registers `is_cross_national = 1`.
3. **Payload & Footprint Check**: Verify `overview.json` drops below `600 KB`, all 8 dead legacy files and 3 raw chroma JPGs are removed, and line count drops by >50%.
4. **Build, Lint & Live Endpoint Check**: Co-execute full TypeScript typecheck + production Vite bundle build, plus live HTTP 200 and JSON payload checks on all 3 active API routes and both cover image assets.
