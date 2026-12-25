import fs from "node:fs";
import path from "node:path";
import { gzipSync, strToU8 } from "fflate";
import { DatabaseSync } from "node:sqlite";
import type {
  CompetitionCode,
  ConglomerateId,
  FranchiseLeagueCode,
  MatchReceiptRow,
  OverviewPayload,
  PairDossierResponse,
  PairSearchResultRow,
} from "../src/types/corpus.ts";

const ALLOWED_LEAGUES: FranchiseLeagueCode[] = [
  "IPL",
  "CPL",
  "PSL",
  "BBL",
  "BPL",
  "LPL",
  "SA20",
  "ILT20",
  "MLC",
  "The Hundred",
  "MSL",
];
const LEAGUE_INDEX = new Map<string, number>(
  ALLOWED_LEAGUES.map((lg, idx) => [lg, idx])
);

const MCO_LIST: PairSearchResultRow["mcoRelation"][] = [
  "rival-mco",
  "same-mco",
  "mixed",
  "independent",
];
const MCO_INDEX = new Map<string, number>(MCO_LIST.map((m, idx) => [m, idx]));

export interface FallbackDossierEntry {
  allTime: PairSearchResultRow;
  recent: PairSearchResultRow;
  receipts: MatchReceiptRow[];
}

export interface FallbackDossierPack {
  version: 1;
  generatedAt: string;
  entries: Record<string, FallbackDossierEntry>;
}

function mapPairRowFromDb(
  row: Record<string, unknown>,
  recent: boolean
): PairSearchResultRow {
  const leaguesCsv = String((recent ? row.recent_leagues_csv : row.leagues_csv) ?? "");
  const leagues = leaguesCsv
    ? (leaguesCsv
        .split(",")
        .filter((c) => LEAGUE_INDEX.has(c)) as FranchiseLeagueCode[])
    : [];

  return {
    batterId: String(row.batter_id),
    bowlerId: String(row.bowler_id),
    batterName: String(row.batter_name),
    bowlerName: String(row.bowler_name),
    batterCountry: String(row.batter_country),
    bowlerCountry: String(row.bowler_country),
    isCrossNational: Number(row.is_cross_national) === 1,
    franchiseBalls: Number(recent ? row.recent_franchise_balls : row.franchise_balls),
    franchiseRuns: Number(recent ? row.recent_franchise_runs : row.franchise_runs),
    franchiseDismissals: Number(
      recent ? row.recent_franchise_dismissals : row.franchise_dismissals
    ),
    franchiseSuperOverBalls: Number(
      recent ? row.recent_franchise_so_balls : row.franchise_so_balls
    ),
    intlBalls: Number(recent ? row.recent_intl_balls : row.intl_balls),
    intlT20IBalls: Number(recent ? row.recent_intl_t20i_balls : row.intl_t20i_balls),
    intlOdiBalls: Number(recent ? row.recent_intl_odi_balls : row.intl_odi_balls),
    intlTestBalls: Number(recent ? row.recent_intl_test_balls : row.intl_test_balls),
    franchiseSharePct: Number(
      recent ? row.recent_franchise_share_pct : row.franchise_share_pct
    ),
    effectiveLeagues: Number(
      recent ? row.recent_effective_leagues : row.effective_leagues
    ),
    leaguesCount: Number(recent ? row.recent_leagues_count : row.leagues_count),
    leagues,
    crossoverYear: (recent ? row.recent_crossover_year : row.crossover_year) as
      | number
      | null,
    roleFlips12m: Number(recent ? row.recent_role_flips_12m : row.role_flips_12m),
    teammateMatches: Number(
      recent ? row.recent_teammate_matches : row.teammate_matches
    ),
    opponentMatches: Number(
      recent ? row.recent_opponent_matches : row.opponent_matches
    ),
    mcoRelation: String(row.mco_relation) as PairSearchResultRow["mcoRelation"],
    raxEb: Number(recent ? row.recent_rax_eb : row.rax_eb),
    waxEb: Number(recent ? row.recent_wax_eb : row.wax_eb),
    rawSr: Number(recent ? row.recent_raw_sr : row.raw_sr),
    percentileRank: Number(row.percentile_rank),
    firstDate: String((recent ? row.recent_first_date : row.first_date) ?? ""),
    lastDate: String((recent ? row.recent_last_date : row.last_date) ?? ""),
  };
}

function writeAtomic(destPath: string, data: string | Uint8Array): void {
  const tmpPath = `${destPath}.tmp`;
  fs.writeFileSync(tmpPath, data);
  fs.renameSync(tmpPath, destPath);
}

/**
 * Generates compact static fallback assets in `public/` directly from the audited
 * `data/corpus.sqlite` and `data/overview.json` so Tab 2 (Rivals & Teammates) and
 * Tab 3 (Matchup Lookup) continue working instantaneously even if the 130 MB SQLite
 * binary is evicted across snapshots or rebuilding on a cold container boot.
 */
export function exportStaticFallbacks(rootDir = process.cwd()): {
  ledgerPairs: number;
  ledgerKb: number;
  dossierPairs: number;
  dossierKb: number;
} {
  const dbPath = path.join(rootDir, "data", "corpus.sqlite");
  const overviewPath = path.join(rootDir, "data", "overview.json");
  const publicDir = path.join(rootDir, "public");
  fs.mkdirSync(publicDir, { recursive: true });

  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const overview = JSON.parse(
      fs.readFileSync(overviewPath, "utf8")
    ) as OverviewPayload;

    const totalCorpusPairs = Number(
      (db.prepare("SELECT COUNT(*) AS cnt FROM pairs").get() as { cnt: number }).cnt
    );

    // 1. Compact gzipped fallback ledger covering all substantive rivalries:
    //    100% of Modern 12+ ball pairs, 100% of All-Time 18+ ball pairs, and 100% of 12m flip pairs.
    const substantiveRows = db
      .prepare(
        `SELECT * FROM pairs
         WHERE franchise_balls >= 18
            OR recent_franchise_balls >= 12
            OR role_flips_12m >= 1
         ORDER BY recent_franchise_balls DESC, franchise_balls DESC`
      )
      .all() as Record<string, unknown>[];

    const countries: string[] = [];
    const countryIdxMap = new Map<string, number>();
    const getCountryIdx = (c: string): number => {
      let idx = countryIdxMap.get(c);
      if (idx === undefined) {
        idx = countries.length;
        countries.push(c);
        countryIdxMap.set(c, idx);
      }
      return idx;
    };

    const parseLeagueIndices = (csv: unknown): number[] => {
      const s = String(csv ?? "");
      if (!s) return [];
      const out: number[] = [];
      for (const code of s.split(",")) {
        const idx = LEAGUE_INDEX.get(code);
        if (idx !== undefined) out.push(idx);
      }
      return out;
    };

    const compactRows = substantiveRows.map((r) => [
      String(r.batter_id),
      String(r.bowler_id),
      String(r.batter_name),
      String(r.bowler_name),
      getCountryIdx(String(r.batter_country)),
      getCountryIdx(String(r.bowler_country)),
      Number(r.is_cross_national) === 1 ? 1 : 0,
      MCO_INDEX.get(String(r.mco_relation)) ?? 3,
      Number(r.percentile_rank),
      // All-time (9..25)
      Number(r.franchise_balls),
      Number(r.franchise_runs),
      Number(r.franchise_dismissals),
      Number(r.franchise_so_balls),
      Number(r.intl_t20i_balls),
      Number(r.intl_odi_balls),
      Number(r.intl_test_balls),
      Number(r.effective_leagues),
      parseLeagueIndices(r.leagues_csv),
      r.crossover_year === null ? null : Number(r.crossover_year),
      Number(r.role_flips_12m),
      Number(r.teammate_matches),
      Number(r.opponent_matches),
      Number(r.rax_eb),
      Number(r.wax_eb),
      String(r.first_date ?? ""),
      String(r.last_date ?? ""),
      // Recent 2021-2026 (26..42)
      Number(r.recent_franchise_balls),
      Number(r.recent_franchise_runs),
      Number(r.recent_franchise_dismissals),
      Number(r.recent_franchise_so_balls),
      Number(r.recent_intl_t20i_balls),
      Number(r.recent_intl_odi_balls),
      Number(r.recent_intl_test_balls),
      Number(r.recent_effective_leagues),
      parseLeagueIndices(r.recent_leagues_csv),
      r.recent_crossover_year === null ? null : Number(r.recent_crossover_year),
      Number(r.recent_role_flips_12m),
      Number(r.recent_teammate_matches),
      Number(r.recent_opponent_matches),
      Number(r.recent_rax_eb),
      Number(r.recent_wax_eb),
      String(r.recent_first_date ?? ""),
      String(r.recent_last_date ?? ""),
    ]);

    const ledgerPayload = {
      version: 1 as const,
      generatedAt: overview.audit.generatedAt,
      totalCorpusPairs,
      countries,
      leagues: ALLOWED_LEAGUES,
      mcos: MCO_LIST,
      rows: compactRows,
    };

    const ledgerGzipped = gzipSync(strToU8(JSON.stringify(ledgerPayload)), {
      level: 9,
    });
    const ledgerDest = path.join(publicDir, "fallback-ledger.bin");
    writeAtomic(ledgerDest, ledgerGzipped);

    // 2. Spotlight & headline dossier pack (all 10 role-flip spotlights, all headline
    //    conglomerate clash pairs, plus top 15 landmark modern/all-time pairs)
    const featuredKeys = new Set<string>();
    for (const sp of overview.roleFlipSpotlights) {
      featuredKeys.add(`${sp.batterId}|${sp.bowlerId}`);
    }
    for (const cl of overview.conglomerateClashes) {
      featuredKeys.add(`${cl.topPairBatterId}|${cl.topPairBowlerId}`);
    }
    for (const row of substantiveRows.slice(0, 15)) {
      featuredKeys.add(`${String(row.batter_id)}|${String(row.bowler_id)}`);
    }

    const stmtPair = db.prepare(
      "SELECT * FROM pairs WHERE batter_id = ? AND bowler_id = ?"
    );
    const stmtReceipts = db.prepare(
      "SELECT * FROM receipts WHERE batter_id = ? AND bowler_id = ? ORDER BY date ASC, CAST(match_id AS INTEGER) ASC"
    );

    const entries: Record<string, FallbackDossierEntry> = {};
    for (const key of featuredKeys) {
      const [batterId, bowlerId] = key.split("|");
      const pairRaw = stmtPair.get(batterId, bowlerId) as
        | Record<string, unknown>
        | undefined;
      if (!pairRaw) continue;

      const receiptRowsRaw = stmtReceipts.all(batterId, bowlerId) as Record<
        string,
        unknown
      >[];
      const receipts: MatchReceiptRow[] = receiptRowsRaw.map((r) => ({
        matchId: String(r.match_id),
        date: String(r.date),
        competition: String(r.competition) as CompetitionCode,
        isFranchise: Number(r.is_franchise) === 1,
        venue: String(r.venue ?? ""),
        batterTeam: String(r.batter_team ?? ""),
        bowlerTeam: String(r.bowler_team ?? ""),
        batterConglomerate: String(
          r.batter_conglomerate ?? "INDEPENDENT"
        ) as ConglomerateId,
        bowlerConglomerate: String(
          r.bowler_conglomerate ?? "INDEPENDENT"
        ) as ConglomerateId,
        role: String(r.role) === "teammate" ? "teammate" : "opponent",
        legalBalls: Number(r.legal_balls ?? 0),
        wides: Number(r.wides ?? 0),
        noballs: Number(r.noballs ?? 0),
        superOverBalls: Number(r.super_over_balls ?? 0),
        batterRuns: Number(r.batter_runs ?? 0),
        dismissals: Number(r.dismissals ?? 0),
        dismissalKinds: String(r.dismissal_kinds ?? ""),
        expectedRuns: r.expected_runs === null ? null : Number(r.expected_runs),
        expectedWickets:
          r.expected_wickets === null ? null : Number(r.expected_wickets),
      }));

      entries[key] = {
        allTime: mapPairRowFromDb(pairRaw, false),
        recent: mapPairRowFromDb(pairRaw, true),
        receipts,
      };
    }

    const dossierPack: FallbackDossierPack = {
      version: 1,
      generatedAt: overview.audit.generatedAt,
      entries,
    };
    const dossierJson = JSON.stringify(dossierPack);
    const dossierDest = path.join(publicDir, "fallback-dossiers.json");
    writeAtomic(dossierDest, dossierJson);

    return {
      ledgerPairs: compactRows.length,
      ledgerKb: Math.round((ledgerGzipped.byteLength / 1024) * 10) / 10,
      dossierPairs: Object.keys(entries).length,
      dossierKb: Math.round((Buffer.byteLength(dossierJson, "utf8") / 1024) * 10) / 10,
    };
  } finally {
    db.close();
  }
}

// Allow direct execution via `node scripts/fallbackExport.ts`
const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(import.meta.filename);

if (isDirectRun) {
  const stats = exportStaticFallbacks();
  console.log(
    `[fallback] Exported public/fallback-ledger.bin (${stats.ledgerPairs.toLocaleString()} pairs, ${stats.ledgerKb} KB gz) + public/fallback-dossiers.json (${stats.dossierPairs} pairs, ${stats.dossierKb} KB).`
  );
}
