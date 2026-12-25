import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import express from "express";
import { DatabaseSync } from "node:sqlite";
import type {
  CompetitionCode,
  ConglomerateId,
  CorpusStatusResponse,
  FranchiseLeagueCode,
  MatchReceiptRow,
  OverviewPayload,
  PairDossierResponse,
  PairSearchResponse,
  PairSearchResultRow,
} from "./src/types/corpus.ts";

function resolvePort(): number {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--port" && args[i + 1]) {
      const parsed = Number(args[i + 1]);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    } else if (args[i].startsWith("--port=")) {
      const parsed = Number(args[i].slice("--port=".length));
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
  }
  const envPort = Number(process.env.PORT);
  return Number.isFinite(envPort) && envPort > 0 ? envPort : 3000;
}

const PORT = resolvePort();
const IS_PROD = process.env.NODE_ENV === "production";
const DATA_DIR = path.resolve(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "corpus.sqlite");
const OVERVIEW_PATH = path.join(DATA_DIR, "overview.json");
const DIST_DIR = path.resolve(process.cwd(), "dist");
const OVERVIEW_CANDIDATE_PATHS = [
  OVERVIEW_PATH,
  path.resolve(process.cwd(), "public", "overview.json"),
  path.join(DIST_DIR, "overview.json"),
];

const ALLOWED_LEAGUES = new Set<FranchiseLeagueCode>([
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
]);

const ALLOWED_MCO_RELATIONS = new Set([
  "rival-mco",
  "same-mco",
  "mixed",
  "independent",
]);

const SAFE_PLAYER_ID = /^[a-zA-Z0-9:_ .'-]{1,80}$/;

const PAIR_SELECT_ALL_TIME = `
  batter_id, bowler_id, batter_name, bowler_name, batter_country, bowler_country,
  is_cross_national, mco_relation, percentile_rank,
  franchise_balls, franchise_runs, franchise_dismissals, franchise_so_balls,
  intl_balls, intl_t20i_balls, intl_odi_balls, intl_test_balls,
  franchise_share_pct, effective_leagues, leagues_count, leagues_csv,
  crossover_year, role_flips_12m, teammate_matches, opponent_matches,
  rax_eb, wax_eb, raw_sr, first_date, last_date
`;

const PAIR_SELECT_RECENT = `
  batter_id, bowler_id, batter_name, bowler_name, batter_country, bowler_country,
  is_cross_national, mco_relation, percentile_rank,
  recent_franchise_balls, recent_franchise_runs, recent_franchise_dismissals, recent_franchise_so_balls,
  recent_intl_balls, recent_intl_t20i_balls, recent_intl_odi_balls, recent_intl_test_balls,
  recent_franchise_share_pct, recent_effective_leagues, recent_leagues_count, recent_leagues_csv,
  recent_crossover_year, recent_role_flips_12m, recent_teammate_matches, recent_opponent_matches,
  recent_rax_eb, recent_wax_eb, recent_raw_sr, recent_first_date, recent_last_date
`;

function openDatabase(): DatabaseSync | null {
  if (!fs.existsSync(DB_PATH)) {
    return null;
  }
  return new DatabaseSync(DB_PATH, { readOnly: true });
}

function loadOverviewFromDisk(): OverviewPayload | null {
  for (const candidate of OVERVIEW_CANDIDATE_PATHS) {
    if (!fs.existsSync(candidate)) continue;
    try {
      const parsed = JSON.parse(fs.readFileSync(candidate, "utf8")) as OverviewPayload;
      if (parsed && parsed.headlineStats && parsed.audit) {
        return parsed;
      }
    } catch (err) {
      console.warn(`[server] Failed to parse overview snapshot at ${candidate}:`, err);
    }
  }
  return null;
}

function mapPairRow(row: Record<string, unknown>, recent: boolean): PairSearchResultRow {
  const leaguesCsv = String((recent ? row.recent_leagues_csv : row.leagues_csv) ?? "");
  const leagues = leaguesCsv
    ? (leaguesCsv.split(",").filter((c) => ALLOWED_LEAGUES.has(c as FranchiseLeagueCode)) as FranchiseLeagueCode[])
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
    franchiseDismissals: Number(recent ? row.recent_franchise_dismissals : row.franchise_dismissals),
    franchiseSuperOverBalls: Number(recent ? row.recent_franchise_so_balls : row.franchise_so_balls),
    intlBalls: Number(recent ? row.recent_intl_balls : row.intl_balls),
    intlT20IBalls: Number(recent ? row.recent_intl_t20i_balls : row.intl_t20i_balls),
    intlOdiBalls: Number(recent ? row.recent_intl_odi_balls : row.intl_odi_balls),
    intlTestBalls: Number(recent ? row.recent_intl_test_balls : row.intl_test_balls),
    franchiseSharePct: Number(recent ? row.recent_franchise_share_pct : row.franchise_share_pct),
    effectiveLeagues: Number(recent ? row.recent_effective_leagues : row.effective_leagues),
    leaguesCount: Number(recent ? row.recent_leagues_count : row.leagues_count),
    leagues,
    crossoverYear: (recent ? row.recent_crossover_year : row.crossover_year) as number | null,
    roleFlips12m: Number(recent ? row.recent_role_flips_12m : row.role_flips_12m),
    teammateMatches: Number(recent ? row.recent_teammate_matches : row.teammate_matches),
    opponentMatches: Number(recent ? row.recent_opponent_matches : row.opponent_matches),
    mcoRelation: String(row.mco_relation) as PairSearchResultRow["mcoRelation"],
    raxEb: Number(recent ? row.recent_rax_eb : row.rax_eb),
    waxEb: Number(recent ? row.recent_wax_eb : row.wax_eb),
    rawSr: Number(recent ? row.recent_raw_sr : row.raw_sr),
    percentileRank: Number(row.percentile_rank),
    firstDate: String((recent ? row.recent_first_date : row.first_date) ?? ""),
    lastDate: String((recent ? row.recent_last_date : row.last_date) ?? ""),
  };
}

function summarizeStageLine(line: string): string | null {
  const trimmed = line.trim();
  if (!trimmed) return null;
  // Filter out Node experimental SQLite warnings so the user sees clean progress lines
  if (
    trimmed.includes("ExperimentalWarning") ||
    trimmed.includes("--trace-warnings")
  ) {
    return null;
  }
  return trimmed.slice(0, 120);
}

interface DbContext {
  db: DatabaseSync;
  pairsCount: number;
  stmtPairById: ReturnType<DatabaseSync["prepare"]>;
  stmtReceiptsAll: ReturnType<DatabaseSync["prepare"]>;
  stmtReceiptsRecent: ReturnType<DatabaseSync["prepare"]>;
}

interface RebuildTracker {
  inFlight: Promise<void> | null;
  stage: string;
  startedAt: number | null;
  lastError: string | null;
  lastFailureTs: number;
  attemptCount: number;
}

async function startServer() {
  const app = express();
  app.disable("x-powered-by");

  let dbCtx: DbContext | null = null;
  const rebuild: RebuildTracker = {
    inFlight: null,
    stage: "Idle",
    startedAt: null,
    lastError: null,
    lastFailureTs: 0,
    attemptCount: 0,
  };

  const resetDbContext = () => {
    if (!dbCtx) return;
    try {
      dbCtx.db.close();
    } catch {
      // Ignore close errors on already-invalidated handle
    }
    dbCtx = null;
  };

  const triggerCorpusRebuildIfMissing = (): boolean => {
    if (fs.existsSync(DB_PATH) || rebuild.inFlight) {
      return Boolean(rebuild.inFlight);
    }
    // Avoid tight restart loops if a rebuild failed recently
    if (Date.now() - rebuild.lastFailureTs < 60_000) {
      return false;
    }
    const buildScript = path.resolve(process.cwd(), "scripts", "build-corpus.ts");
    if (!fs.existsSync(buildScript)) {
      rebuild.lastError = "scripts/build-corpus.ts not found in runtime image.";
      return false;
    }

    rebuild.attemptCount += 1;
    rebuild.startedAt = Date.now();
    rebuild.stage = "Downloading Cricsheet feeds and rebuilding SQLite index…";
    rebuild.lastError = null;
    console.warn(
      `[server] data/corpus.sqlite missing; starting native Node 22 single-flight rebuild (attempt ${rebuild.attemptCount})...`
    );

    rebuild.inFlight = new Promise<void>((resolve) => {
      // Spawn Node 22 directly on the TypeScript ingest script (zero devDependency/tsx requirement)
      const child = spawn(process.execPath, [buildScript], {
        cwd: process.cwd(),
        stdio: ["ignore", "pipe", "pipe"],
        env: process.env,
      });

      let stderrTail = "";

      const handleChunk = (chunk: Buffer, isErr: boolean) => {
        const text = chunk.toString("utf8");
        if (isErr) {
          process.stderr.write(text);
          stderrTail = (stderrTail + text).slice(-600);
        } else {
          process.stdout.write(text);
        }
        for (const rawLine of text.split(/\r?\n/)) {
          const clean = summarizeStageLine(rawLine);
          if (clean && !isErr) {
            rebuild.stage = clean;
          }
        }
      };

      child.stdout?.on("data", (buf: Buffer) => handleChunk(buf, false));
      child.stderr?.on("data", (buf: Buffer) => handleChunk(buf, true));

      child.on("close", (code) => {
        rebuild.inFlight = null;
        if (code === 0 && fs.existsSync(DB_PATH)) {
          resetDbContext();
          cachedOverview = loadOverviewFromDisk();
          rebuild.stage = "Ready";
          rebuild.lastError = null;
          console.log("[server] Background corpus rebuild complete; /api/pairs/* is ready.");
        } else {
          rebuild.lastFailureTs = Date.now();
          const detail = stderrTail
            .split(/\r?\n/)
            .map((l) => l.trim())
            .filter(
              (l) =>
                l.length > 0 &&
                !l.includes("ExperimentalWarning") &&
                !l.includes("--trace-warnings")
            )
            .slice(-2)
            .join(" ");
          rebuild.lastError = detail
            ? `Rebuild exited with code ${code ?? "unknown"}: ${detail.slice(0, 180)}`
            : `Rebuild exited with code ${code ?? "unknown"}.`;
          rebuild.stage = "Rebuild failed";
          console.error(`[server] Background corpus rebuild failed: ${rebuild.lastError}`);
        }
        resolve();
      });

      child.on("error", (err) => {
        rebuild.inFlight = null;
        rebuild.lastFailureTs = Date.now();
        rebuild.lastError = `Failed to spawn rebuild: ${err.message}`;
        rebuild.stage = "Rebuild failed";
        console.error("[server] Failed to spawn background corpus rebuild:", err);
        resolve();
      });
    });

    return true;
  };

  const getDbContext = (): DbContext | null => {
    if (rebuild.inFlight) return null;
    if (dbCtx) {
      if (!fs.existsSync(DB_PATH)) {
        resetDbContext();
        return null;
      }
      return dbCtx;
    }
    try {
      const opened = openDatabase();
      if (!opened) return null;
      const countRow = opened
        .prepare("SELECT COUNT(*) AS cnt FROM pairs")
        .get() as { cnt?: number } | undefined;
      dbCtx = {
        db: opened,
        pairsCount: Number(countRow?.cnt ?? 0),
        stmtPairById: opened.prepare(
          "SELECT * FROM pairs WHERE batter_id = ? AND bowler_id = ?"
        ),
        stmtReceiptsAll: opened.prepare(
          "SELECT * FROM receipts WHERE batter_id = ? AND bowler_id = ? ORDER BY date ASC, CAST(match_id AS INTEGER) ASC"
        ),
        stmtReceiptsRecent: opened.prepare(
          "SELECT * FROM receipts WHERE batter_id = ? AND bowler_id = ? AND date >= '2021-01-01' ORDER BY date ASC, CAST(match_id AS INTEGER) ASC"
        ),
      };
      return dbCtx;
    } catch (err) {
      console.error("[server] Failed to open data/corpus.sqlite:", err);
      resetDbContext();
      return null;
    }
  };

  const buildStatusPayload = (ctx: DbContext | null): CorpusStatusResponse => {
    const isRebuilding = Boolean(rebuild.inFlight);
    const elapsedSec =
      isRebuilding && rebuild.startedAt !== null
        ? Math.max(0, Math.round((Date.now() - rebuild.startedAt) / 1000))
        : 0;
    return {
      dbReady: Boolean(ctx),
      rebuilding: isRebuilding,
      stage: ctx ? "Ready" : isRebuilding ? rebuild.stage : rebuild.stage,
      elapsedSec,
      lastError: ctx ? null : rebuild.lastError,
      pairsReady: ctx ? ctx.pairsCount : 0,
    };
  };

  if (!getDbContext()) {
    triggerCorpusRebuildIfMissing();
  }

  let cachedOverview: OverviewPayload | null = loadOverviewFromDisk();
  const getOverview = (): OverviewPayload | null => {
    if (cachedOverview) return cachedOverview;
    cachedOverview = loadOverviewFromDisk();
    return cachedOverview;
  };

  if (!cachedOverview) {
    console.warn("[server] No overview.json snapshot found at boot; /api/overview will retry on request.");
  }

  // 0. Live corpus & rebuild status endpoint (no-store)
  app.get("/api/status", (_req, res) => {
    const ctx = getDbContext();
    if (!ctx) {
      triggerCorpusRebuildIfMissing();
    }
    res.setHeader("Cache-Control", "no-store");
    res.json(buildStatusPayload(ctx));
  });

  // 1. Overview & analytical proofs payload
  app.get("/api/overview", (_req, res) => {
    const overview = getOverview();
    if (!overview) {
      res.setHeader("Cache-Control", "no-store");
      res.status(503).json({
        error: "Overview snapshot is temporarily unavailable. Run `npm run ingest` to generate it.",
      });
      return;
    }
    res.setHeader("Cache-Control", "public, max-age=300");
    res.json(overview);
  });

  // 2. Full-corpus pair search (107,000+ indexed franchise pairs)
  app.get("/api/pairs/search", (req, res) => {
    try {
      const ctx = getDbContext();
      if (!ctx) {
        const rebuilding = triggerCorpusRebuildIfMissing();
        const status = buildStatusPayload(null);
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("Retry-After", "4");
        res.status(503).json({
          code: rebuilding ? "DB_REBUILDING" : "DB_UNAVAILABLE",
          error: rebuilding
            ? `Rebuilding full SQLite pair index (${status.stage}, ${status.elapsedSec}s elapsed).`
            : status.lastError
              ? `Live pair index unavailable: ${status.lastError}`
              : "Live SQLite pair index is temporarily unavailable.",
          retryable: true,
          rebuilding,
          stage: status.stage,
          elapsedSec: status.elapsedSec,
          lastError: status.lastError,
        });
        return;
      }
      const { db } = ctx;
      const era = req.query.era === "2021-2026" ? "2021-2026" : "2008-2026";
      const recent = era === "2021-2026";
      const qRaw = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 80) : "";
      const scope = req.query.scope === "cross-national" ? "cross-national" : "all";
      const leagueRaw = typeof req.query.league === "string" ? req.query.league.trim() : "ALL";
      const league = ALLOWED_LEAGUES.has(leagueRaw as FranchiseLeagueCode) ? leagueRaw : "ALL";
      const mcoRaw = typeof req.query.mco === "string" ? req.query.mco.trim() : "ALL";
      const mco = ALLOWED_MCO_RELATIONS.has(mcoRaw) ? mcoRaw : "ALL";
      const flipsOnly = req.query.flipsOnly === "true";
      const franchiseDominatedOnly = req.query.franchiseDominatedOnly === "true";
      const minBallsRaw = Number(req.query.minBalls ?? (recent ? 12 : 18));
      const minBalls = Number.isFinite(minBallsRaw)
        ? Math.max(1, Math.min(300, Math.floor(minBallsRaw)))
        : 12;
      const pageRaw = Number(req.query.page ?? 1);
      const page = Number.isFinite(pageRaw) ? Math.max(1, Math.min(500, Math.floor(pageRaw))) : 1;
      const pageSizeRaw = Number(req.query.pageSize ?? 25);
      const pageSize = Number.isFinite(pageSizeRaw)
        ? Math.max(5, Math.min(100, Math.floor(pageSizeRaw)))
        : 25;
      const sortParam = typeof req.query.sort === "string" ? req.query.sort : "franchise_balls";

      const frBallsCol = recent ? "recent_franchise_balls" : "franchise_balls";
      const intlBallsCol = recent ? "recent_intl_balls" : "intl_balls";
      const effCol = recent ? "recent_effective_leagues" : "effective_leagues";
      const flipsCol = recent ? "recent_role_flips_12m" : "role_flips_12m";
      const leaguesCol = recent ? "recent_leagues_csv" : "leagues_csv";
      const raxCol = recent ? "recent_rax_eb" : "rax_eb";
      const waxCol = recent ? "recent_wax_eb" : "wax_eb";

      const sortMap: Record<string, string> = {
        franchise_balls: `${frBallsCol} DESC, ${effCol} DESC`,
        effective_leagues: `${effCol} DESC, ${frBallsCol} DESC`,
        role_flips: `${flipsCol} DESC, ${frBallsCol} DESC`,
        intl_gap: `(${frBallsCol} - ${intlBallsCol}) DESC, ${frBallsCol} DESC`,
        rax_high: `${raxCol} DESC, ${frBallsCol} DESC`,
        rax_low: `${raxCol} ASC, ${frBallsCol} DESC`,
        wax_high: `${waxCol} DESC, ${frBallsCol} DESC`,
      };
      const orderBy = sortMap[sortParam] ?? sortMap.franchise_balls;

      const whereClauses: string[] = [`${frBallsCol} >= ?`];
      const params: (string | number)[] = [minBalls];

      if (scope === "cross-national") {
        whereClauses.push("is_cross_national = 1");
      }
      if (league !== "ALL") {
        whereClauses.push(`(',' || ${leaguesCol} || ',') LIKE ?`);
        params.push(`%,${league},%`);
      }
      if (mco !== "ALL") {
        whereClauses.push("mco_relation = ?");
        params.push(mco);
      }
      if (flipsOnly) {
        whereClauses.push(`${flipsCol} >= 1`);
      }
      if (franchiseDominatedOnly) {
        whereClauses.push(`${frBallsCol} > ${intlBallsCol}`);
      }
      if (qRaw.length > 0) {
        const tokens = qRaw
          .toLowerCase()
          .split(/\s+/)
          .filter((t) => t.length > 0 && t !== "vs" && t !== "vs.");
        for (const tok of tokens.slice(0, 6)) {
          whereClauses.push("search_text LIKE ?");
          params.push(`%${tok}%`);
        }
      }

      const whereSql = whereClauses.join(" AND ");
      const countRow = db
        .prepare(`SELECT COUNT(*) AS cnt FROM pairs WHERE ${whereSql}`)
        .get(...params) as { cnt: number };

      const offset = (page - 1) * pageSize;
      const selectCols = recent ? PAIR_SELECT_RECENT : PAIR_SELECT_ALL_TIME;
      const rowsRaw = db
        .prepare(
          `SELECT ${selectCols} FROM pairs WHERE ${whereSql} ORDER BY ${orderBy} LIMIT ? OFFSET ?`
        )
        .all(...params, pageSize, offset) as Record<string, unknown>[];

      const payload: PairSearchResponse = {
        total: Number(countRow?.cnt ?? 0),
        page,
        pageSize,
        rows: rowsRaw.map((r) => mapPairRow(r, recent)),
      };
      res.setHeader("Cache-Control", "public, max-age=300");
      res.json(payload);
    } catch (err) {
      console.error("[server] /api/pairs/search failed:", err);
      const errMsg = err instanceof Error ? err.message : "Unknown SQLite error";
      if (!fs.existsSync(DB_PATH)) {
        resetDbContext();
        triggerCorpusRebuildIfMissing();
      }
      res.setHeader("Cache-Control", "no-store");
      res.status(500).json({
        code: "QUERY_FAILED",
        error: `Pair ledger query failed: ${errMsg}`,
      });
    }
  });

  // 3. Single pair full dossier + verifiable match-by-match audit receipt (era-aware)
  app.get("/api/pairs/:batterId/:bowlerId", (req, res) => {
    try {
      const ctx = getDbContext();
      if (!ctx) {
        const rebuilding = triggerCorpusRebuildIfMissing();
        const status = buildStatusPayload(null);
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("Retry-After", "4");
        res.status(503).json({
          code: rebuilding ? "DB_REBUILDING" : "DB_UNAVAILABLE",
          error: rebuilding
            ? `Rebuilding full SQLite receipt index (${status.stage}, ${status.elapsedSec}s elapsed).`
            : status.lastError
              ? `Live receipt index unavailable: ${status.lastError}`
              : "Live SQLite receipt index is temporarily unavailable.",
          retryable: true,
          rebuilding,
          stage: status.stage,
          elapsedSec: status.elapsedSec,
          lastError: status.lastError,
        });
        return;
      }
      const { stmtPairById, stmtReceiptsAll, stmtReceiptsRecent } = ctx;
      const batterId = req.params.batterId;
      const bowlerId = req.params.bowlerId;
      const recent = req.query.era === "2021-2026";
      if (!SAFE_PLAYER_ID.test(batterId) || !SAFE_PLAYER_ID.test(bowlerId)) {
        res.status(400).json({ error: "Invalid player identifier." });
        return;
      }

      const pairRaw = stmtPairById.get(batterId, bowlerId) as
        | Record<string, unknown>
        | undefined;

      if (!pairRaw) {
        res.status(404).json({ error: "Matchup not found in franchise corpus." });
        return;
      }

      const receiptRowsRaw = (
        recent
          ? stmtReceiptsRecent.all(batterId, bowlerId)
          : stmtReceiptsAll.all(batterId, bowlerId)
      ) as Record<string, unknown>[];

      const receipts: MatchReceiptRow[] = receiptRowsRaw.map((r) => ({
        matchId: String(r.match_id),
        date: String(r.date),
        competition: String(r.competition) as CompetitionCode,
        isFranchise: Number(r.is_franchise) === 1,
        venue: String(r.venue ?? ""),
        batterTeam: String(r.batter_team ?? ""),
        bowlerTeam: String(r.bowler_team ?? ""),
        batterConglomerate: String(r.batter_conglomerate ?? "INDEPENDENT") as ConglomerateId,
        bowlerConglomerate: String(r.bowler_conglomerate ?? "INDEPENDENT") as ConglomerateId,
        role: String(r.role) === "teammate" ? "teammate" : "opponent",
        legalBalls: Number(r.legal_balls ?? 0),
        wides: Number(r.wides ?? 0),
        noballs: Number(r.noballs ?? 0),
        superOverBalls: Number(r.super_over_balls ?? 0),
        batterRuns: Number(r.batter_runs ?? 0),
        dismissals: Number(r.dismissals ?? 0),
        dismissalKinds: String(r.dismissal_kinds ?? ""),
        expectedRuns: r.expected_runs === null ? null : Number(r.expected_runs),
        expectedWickets: r.expected_wickets === null ? null : Number(r.expected_wickets),
      }));

      // Aggregate competition breakdown directly from atomic receipts
      const compMap = new Map<
        CompetitionCode,
        {
          competition: CompetitionCode;
          isFranchise: boolean;
          balls: number;
          runs: number;
          dismissals: number;
          superOverBalls: number;
          matches: number;
        }
      >();

      for (const rec of receipts) {
        if (rec.role === "opponent" && (rec.legalBalls > 0 || rec.superOverBalls > 0)) {
          let agg = compMap.get(rec.competition);
          if (!agg) {
            agg = {
              competition: rec.competition,
              isFranchise: rec.isFranchise,
              balls: 0,
              runs: 0,
              dismissals: 0,
              superOverBalls: 0,
              matches: 0,
            };
            compMap.set(rec.competition, agg);
          }
          agg.balls += rec.legalBalls;
          agg.runs += rec.batterRuns;
          agg.dismissals += rec.dismissals;
          agg.superOverBalls += rec.superOverBalls;
          agg.matches += 1;
        }
      }

      const leagueBreakdown = Array.from(compMap.values()).sort((a, b) => {
        if (a.isFranchise !== b.isFranchise) return a.isFranchise ? -1 : 1;
        return b.balls - a.balls;
      });

      const dossier: PairDossierResponse = {
        pair: {
          ...mapPairRow(pairRaw, recent),
          leagueBreakdown,
        },
        receipts,
      };
      res.setHeader("Cache-Control", "public, max-age=300");
      res.json(dossier);
    } catch (err) {
      console.error("[server] /api/pairs/:batterId/:bowlerId failed:", err);
      const errMsg = err instanceof Error ? err.message : "Unknown SQLite error";
      if (!fs.existsSync(DB_PATH)) {
        resetDbContext();
        triggerCorpusRebuildIfMissing();
      }
      res.setHeader("Cache-Control", "no-store");
      res.status(500).json({
        code: "QUERY_FAILED",
        error: `Matchup dossier query failed: ${errMsg}`,
      });
    }
  });

  // Never let unknown /api/* routes fall through to SPA index.html
  app.use("/api", (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.status(404).json({ code: "NOT_FOUND", error: "API route not found." });
  });

  // Mount Vite middleware in dev or static dist in production
  if (!IS_PROD) {
    const { createServer } = await import("vite");
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.get("/{*splat}", (_req, res) => {
      res.sendFile(path.join(DIST_DIR, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[server] Franchise Circuit listening on http://0.0.0.0:${PORT} (${IS_PROD ? "prod" : "dev"})`);
  });
}

startServer().catch((err) => {
  console.error("[server] Fatal startup error:", err);
  process.exit(1);
});
