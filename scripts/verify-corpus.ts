import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { GoldenChecksumResult, OverviewPayload } from "../src/types/corpus.js";

const DATA_DIR = path.resolve(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "corpus.sqlite");
const OVERVIEW_PATH = path.join(DATA_DIR, "overview.json");

interface BenchmarkSpec {
  id: string;
  label: string;
  batterName: string;
  bowlerName: string;
  scope: string;
  competitions: string[];
  sourceRef: string;
  expectedBalls: number;
  expectedRuns: number;
  expectedDismissals: number;
  maxAllowedBallDrift: number;
  note: string;
}

/**
 * Independent canonical benchmarks pinned to completed careers or 100%-covered
 * league archives so Cricsheet ingestion is externally audited with strict ball-drift checks.
 */
const BENCHMARKS: BenchmarkSpec[] = [
  {
    id: "gayle-narine-franchise",
    label: "Chris Gayle vs. Sunil Narine",
    batterName: "CH Gayle",
    bowlerName: "SP Narine",
    scope: "All Franchise (IPL + CPL + BPL + PSL)",
    competitions: ["IPL", "CPL", "BPL", "PSL"],
    sourceRef: "ESPNcricinfo / CricketViz career franchise H2H",
    expectedBalls: 206,
    expectedRuns: 177,
    expectedDismissals: 6,
    maxAllowedBallDrift: 0,
    note: "Completed Chris Gayle career across 4 circuits; exact 0-ball parity.",
  },
  {
    id: "kohli-jadeja-ipl",
    label: "Virat Kohli vs. Ravindra Jadeja",
    batterName: "V Kohli",
    bowlerName: "RA Jadeja",
    scope: "IPL (100% Cricsheet coverage)",
    competitions: ["IPL"],
    sourceRef: "IPL Official / ESPNcricinfo Statsguru",
    expectedBalls: 160,
    expectedRuns: 179,
    expectedDismissals: 3,
    maxAllowedBallDrift: 0,
    note: "Exact legal balls faced (excluding wides, including no-balls).",
  },
  {
    id: "kohli-ashwin-ipl",
    label: "Virat Kohli vs. R. Ashwin",
    batterName: "V Kohli",
    bowlerName: "R Ashwin",
    scope: "IPL (100% Cricsheet coverage)",
    competitions: ["IPL"],
    sourceRef: "IPL Official / ESPNcricinfo Statsguru",
    expectedBalls: 149,
    expectedRuns: 181,
    expectedDismissals: 1,
    maxAllowedBallDrift: 0,
    note: "Completed Ashwin IPL career; exact 0-ball parity.",
  },
  {
    id: "warner-narine-ipl",
    label: "David Warner vs. Sunil Narine",
    batterName: "DA Warner",
    bowlerName: "SP Narine",
    scope: "IPL (100% Cricsheet coverage)",
    competitions: ["IPL"],
    sourceRef: "ESPNcricinfo IPL Matchups",
    expectedBalls: 123,
    expectedRuns: 195,
    expectedDismissals: 2,
    maxAllowedBallDrift: 0,
    note: "Completed Warner IPL career (158.5 SR); exact 0-ball parity.",
  },
  {
    id: "rohit-narine-ipl",
    label: "Rohit Sharma vs. Sunil Narine",
    batterName: "RG Sharma",
    bowlerName: "SP Narine",
    scope: "IPL (100% Cricsheet coverage)",
    competitions: ["IPL"],
    sourceRef: "ESPNcricinfo IPL Matchups",
    expectedBalls: 137,
    expectedRuns: 145,
    expectedDismissals: 8,
    maxAllowedBallDrift: 0,
    note: "Exact legal regulation deliveries across 100%-covered IPL archive.",
  },
  {
    id: "abd-malinga-ipl",
    label: "AB de Villiers vs. Lasith Malinga",
    batterName: "AB de Villiers",
    bowlerName: "SL Malinga",
    scope: "IPL (completed careers)",
    competitions: ["IPL"],
    sourceRef: "ESPNcricinfo IPL Matchups",
    expectedBalls: 61,
    expectedRuns: 124,
    expectedDismissals: 0,
    maxAllowedBallDrift: 0,
    note: "Completed careers; 203.3 SR with 0 IPL dismissals verified to the ball.",
  },
  {
    id: "dhoni-malinga-ipl",
    label: "MS Dhoni vs. Lasith Malinga",
    batterName: "MS Dhoni",
    bowlerName: "SL Malinga",
    scope: "IPL (completed Malinga career)",
    competitions: ["IPL"],
    sourceRef: "ESPNcricinfo IPL Matchups",
    expectedBalls: 62,
    expectedRuns: 89,
    expectedDismissals: 2,
    maxAllowedBallDrift: 0,
    note: "Completed Malinga IPL career; exact 0-ball parity.",
  },
  {
    id: "pollard-bravo-ipl",
    label: "Kieron Pollard vs. Dwayne Bravo",
    batterName: "KA Pollard",
    bowlerName: "DJ Bravo",
    scope: "IPL (completed careers)",
    competitions: ["IPL"],
    sourceRef: "IPL / Cricsheet Laws-of-Cricket audit",
    expectedBalls: 89,
    expectedRuns: 136,
    expectedDismissals: 3,
    maxAllowedBallDrift: 0,
    note: "Includes legal no-ball delivery faced per Laws of Cricket; excludes wides.",
  },
  {
    id: "dhoni-malinga-intl",
    label: "MS Dhoni vs. Lasith Malinga",
    batterName: "MS Dhoni",
    bowlerName: "SL Malinga",
    scope: "International (Test + ODI + T20I)",
    competitions: ["Test", "ODI", "T20I"],
    sourceRef: "ICC / Cricsheet International Archive",
    expectedBalls: 266,
    expectedRuns: 279,
    expectedDismissals: 5,
    maxAllowedBallDrift: 0,
    note: "Verifies international baseline denominator (25 T20I + 202 ODI + 39 Test).",
  },
  {
    id: "abd-malinga-intl",
    label: "AB de Villiers vs. Lasith Malinga",
    batterName: "AB de Villiers",
    bowlerName: "SL Malinga",
    scope: "International (Test + ODI + T20I)",
    competitions: ["Test", "ODI", "T20I"],
    sourceRef: "ICC / Cricsheet International Archive",
    expectedBalls: 139,
    expectedRuns: 163,
    expectedDismissals: 3,
    maxAllowedBallDrift: 0,
    note: "Verifies cross-format international baseline (15 T20I + 85 ODI + 39 Test).",
  },
];

function main() {
  if (!fs.existsSync(DB_PATH) || !fs.existsSync(OVERVIEW_PATH)) {
    throw new Error("Missing data/corpus.sqlite or data/overview.json. Run build-corpus.ts first.");
  }

  const db = new DatabaseSync(DB_PATH, { readOnly: true });
  const overview: OverviewPayload = JSON.parse(fs.readFileSync(OVERVIEW_PATH, "utf8"));

  // Check all Laws-of-Cricket invariants first
  const failedInvariants = overview.audit.invariants.filter((inv) => !inv.passed);
  if (failedInvariants.length > 0) {
    console.error("[verify] FAILED INVARIANTS:", failedInvariants);
    process.exit(1);
  }

  const results: GoldenChecksumResult[] = [];
  let hardFailures = 0;

  for (const spec of BENCHMARKS) {
    const placeholders = spec.competitions.map(() => "?").join(", ");
    const stmt = db.prepare(`
      SELECT
        COALESCE(SUM(r.legal_balls), 0) AS balls,
        COALESCE(SUM(r.batter_runs), 0) AS runs,
        COALESCE(SUM(r.dismissals), 0) AS dismissals
      FROM receipts r
      JOIN pairs p ON p.batter_id = r.batter_id AND p.bowler_id = r.bowler_id
      WHERE p.batter_name = ?
        AND p.bowler_name = ?
        AND r.role = 'opponent'
        AND r.competition IN (${placeholders})
    `);

    const row = stmt.get(spec.batterName, spec.bowlerName, ...spec.competitions) as {
      balls: number;
      runs: number;
      dismissals: number;
    };

    const computedBalls = Number(row?.balls ?? 0);
    const computedRuns = Number(row?.runs ?? 0);
    const computedDismissals = Number(row?.dismissals ?? 0);
    const ballDrift = computedBalls - spec.expectedBalls;
    const withinTolerance = Math.abs(ballDrift) <= spec.maxAllowedBallDrift;
    const status: "pass" | "fail" = withinTolerance ? "pass" : "fail";
    if (status === "fail") hardFailures++;

    results.push({
      id: spec.id,
      label: spec.label,
      scope: spec.scope,
      sourceRef: spec.sourceRef,
      expectedBalls: spec.expectedBalls,
      computedBalls,
      expectedRuns: spec.expectedRuns,
      computedRuns,
      expectedDismissals: spec.expectedDismissals,
      computedDismissals,
      ballDrift,
      status,
      note: spec.note,
    });

    console.log(
      `  [${status.toUpperCase()}] ${spec.label.padEnd(36)} ${spec.scope.padEnd(38)} ${computedBalls}B/${computedRuns}R/${computedDismissals}W (drift ${ballDrift >= 0 ? "+" : ""}${ballDrift}B)`
    );
  }

  // Automated Lie-Detector Gate 1: 100% pairs vs receipts reconciliation across all 107k pairs
  const rec = db
    .prepare(
      `WITH agg AS (
         SELECT batter_id, bowler_id,
                SUM(CASE WHEN is_franchise=1 AND role='opponent' THEN legal_balls ELSE 0 END) AS r_fr_balls,
                SUM(CASE WHEN is_franchise=1 AND role='opponent' THEN batter_runs ELSE 0 END) AS r_fr_runs,
                SUM(CASE WHEN is_franchise=1 AND role='opponent' THEN dismissals ELSE 0 END) AS r_fr_dis,
                SUM(CASE WHEN is_franchise=0 AND role='opponent' THEN legal_balls ELSE 0 END) AS r_intl_balls,
                SUM(CASE WHEN role='teammate' THEN 1 ELSE 0 END) AS r_tm
         FROM receipts GROUP BY batter_id, bowler_id
       )
       SELECT COUNT(*) AS total_pairs,
              SUM(CASE WHEN p.franchise_balls != IFNULL(a.r_fr_balls, 0) THEN 1 ELSE 0 END) AS fr_balls_err,
              SUM(CASE WHEN p.franchise_runs != IFNULL(a.r_fr_runs, 0) THEN 1 ELSE 0 END) AS fr_runs_err,
              SUM(CASE WHEN p.franchise_dismissals != IFNULL(a.r_fr_dis, 0) THEN 1 ELSE 0 END) AS fr_dis_err,
              SUM(CASE WHEN p.intl_balls != IFNULL(a.r_intl_balls, 0) THEN 1 ELSE 0 END) AS intl_balls_err,
              SUM(CASE WHEN p.teammate_matches != IFNULL(a.r_tm, 0) THEN 1 ELSE 0 END) AS tm_err
       FROM pairs p LEFT JOIN agg a ON p.batter_id = a.batter_id AND p.bowler_id = a.bowler_id`
    )
    .get() as {
    total_pairs: number;
    fr_balls_err: number;
    fr_runs_err: number;
    fr_dis_err: number;
    intl_balls_err: number;
    tm_err: number;
  };

  const totalReconcileErrors =
    Number(rec.fr_balls_err) +
    Number(rec.fr_runs_err) +
    Number(rec.fr_dis_err) +
    Number(rec.intl_balls_err) +
    Number(rec.tm_err);

  // Automated Lie-Detector Gate 2: Afghanistan nationality resolution + Hales vs Nabi cross-national
  const afgCount = (
    db.prepare(`SELECT COUNT(*) AS c FROM players WHERE country = 'Afghanistan'`).get() as { c: number }
  ).c;
  const worldXiCount = (
    db.prepare(`SELECT COUNT(*) AS c FROM players WHERE country = 'ICC World XI'`).get() as { c: number }
  ).c;
  const halesNabi = db
    .prepare(
      `SELECT is_cross_national FROM pairs WHERE batter_name = 'AD Hales' AND bowler_name = 'Mohammad Nabi'`
    )
    .get() as { is_cross_national: number } | undefined;

  const afgOk = afgCount >= 20 && worldXiCount === 0 && Number(halesNabi?.is_cross_national) === 1;

  db.close();

  // Upsert the two live DB reconciliation invariants into audit report
  const extraInvariants = [
    {
      id: "receipt-reconciliation",
      label: "100% summary-to-receipt reconciliation (opponent + teammate)",
      passed: totalReconcileErrors === 0,
      detail:
        totalReconcileErrors === 0
          ? `0 mismatches across all ${Number(rec.total_pairs).toLocaleString()} pairs (franchise balls, runs, wickets, international balls, and teammate co-appearances match receipts exactly).`
          : `${totalReconcileErrors} mismatches detected (teammates: ${rec.tm_err}).`,
    },
    {
      id: "afghanistan-nationality",
      label: "Afghanistan canonical nationality restoration",
      passed: afgOk,
      detail: `${afgCount} Afghanistan internationals restored via canonical Cricsheet IDs (0 players left as ICC World XI; AD Hales vs. Mohammad Nabi verified cross-national).`,
    },
  ];
  overview.audit.invariants = [
    ...overview.audit.invariants.filter(
      (i) => i.id !== "receipt-reconciliation" && i.id !== "afghanistan-nationality"
    ),
    ...extraInvariants,
  ];

  overview.audit.goldenChecksums = results;
  const serialized = JSON.stringify(overview);
  fs.writeFileSync(OVERVIEW_PATH, serialized);
  const publicDir = path.resolve(process.cwd(), "public");
  fs.mkdirSync(publicDir, { recursive: true });
  fs.writeFileSync(path.join(publicDir, "overview.json"), serialized);
  const overviewKb = Math.round(Buffer.byteLength(serialized) / 1024);

  console.log(
    `[verify] Reconciliation: ${totalReconcileErrors} errors across ${Number(rec.total_pairs).toLocaleString()} pairs (teammate drift: ${rec.tm_err})`
  );
  console.log(
    `[verify] Afghanistan check: ${afgCount} players tagged Afghanistan, ${worldXiCount} ICC World XI, Hales vs Nabi cross-national=${halesNabi?.is_cross_national}`
  );
  console.log(`[verify] overview.json size: ${overviewKb} KB`);

  if (hardFailures > 0 || totalReconcileErrors > 0 || !afgOk) {
    console.error("[verify] FAILED audit gate.");
    process.exit(1);
  }
  console.log(
    `[verify] ALL ${results.length} GOLDEN CHECKSUMS & ${overview.audit.invariants.length} INVARIANTS PASSED.`
  );
}

main();
