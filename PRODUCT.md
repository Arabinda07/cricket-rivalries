# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Cricket analysts, sports journalists, data-literate fans, and franchise scouts inspecting head-to-head T20 rivalries across global franchise leagues versus international cricket. They arrive from a floodlit opening cover expecting immediate, verifiable proof backed by real match IDs rather than punditry.

## Product Purpose

Franchise Circuit proves and lets visitors audit how global T20 franchise leagues have overtaken international cricket as the primary venue for cross-national batter-versus-bowler rivalries. Success means any reader can verify the headline figures (`80.5%` apples-to-apples T20 franchise dominance, `87x` cross-league rematch surge, `1,000`-shuffle ownership permutation proof) down to individual Cricsheet ball-by-ball receipts and ESPNcricinfo match links within seconds.

## Positioning

Unlike commentary articles or opaque broadcast graphics, every single number on screen reconciles directly to 11,214 raw Cricsheet match JSON files (`4.8M+` legal deliveries, `107,010` indexed pairs) with automated golden checksums (`0`-ball drift) and CSV-exportable match-ID receipts—including an honest disclosure of where the hypothesis was flat (familiarity null result) and where Cricsheet coverage has gaps (Men's Afghanistan international fixtures).

## Operating Context

Desktop broadsheet reading and forensic lookup (`1440px` primary workspace, responsive down to `390px` mobile) split across a 1-screen photographic floodlit stadium cover and a 3-tab investigative workspace (`The Proof`, `Rivals & Teammates`, `Matchup Lookup`) plus two mutually exclusive slide-over inspection drawers (`Matchup Audit` and `Audit & Proofs`).

## Capabilities and Constraints

- Full-stack React + Vite + Tailwind CSS v4 frontend served by Express over a read-only local `node:sqlite` corpus (`data/corpus.sqlite`) and precomputed overview payload (`data/overview.json`).
- Five explicit `useReducer` / discriminated-union state machines governing overview loading, mutually exclusive drawers, matchup dossier era switching, corpus search pagination, spotlight timelines, and the 2.5D cover stage.
- **Strict Design-Only Constraint:** All factual copy, headlines, footnotes, labels, button text, API endpoints, SQLite indexes, and state machines are product truth and must remain unchanged during visual design passes.

## Brand Commitments

- Name: **Franchise Circuit**
- Tone: Authoritative, calm, forensic sports broadsheet — zero clickbait, zero fake telemetry tickers, zero invented scores.
- Signature asset: 3-plane photographic 2.5D floodlit stadium opening cover (`#0B0E13` night sky, photographic batter cutout, foreground stumps & stanchion).

## Evidence on Hand

- `data/corpus.sqlite` (`128.66 MB`, `107,010` pairs, `10/10` golden checksums passed, `6/6` Laws-of-Cricket invariants passed)
- `data/overview.json` (`423 KB` precomputed headline proofs, scatter points, cooldown timeline, syndicate permutation trials, familiarity cohort)
- Photographic cover layers in `src/assets/images/` and `public/assets/parallax/`

## Product Principles

1. **Verifiability first:** Every chart point, table row, and spotlight links directly to match-ID receipts.
2. **Intellectual honesty:** Report null results (familiarity) and archive blind spots (Afghanistan internationals) plainly.
3. **Zero bloat:** Lean native primitives, crisp tabular alignment, and fast direct index queries (`<10ms`).
4. **Atmospheric cohesion:** The nocturnal stadium mood established on the opening cover carries unbroken through every chart, ledger, and drawer.

## Accessibility & Inclusion

- Target WCAG AA contrast (`>= 4.5:1` for body/muted/placeholder copy, `>= 3:1` for large numerals and chart marks) on dark surfaces.
- Comfortable touch targets (`>= 40px` desktop/interactive controls, `>= 44px` mobile), visible focus rings, native dark form controls, and respectful `prefers-reduced-motion` behavior that preserves state transitions while halting spatial parallax and slides.
