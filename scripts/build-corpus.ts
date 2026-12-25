import fs from "node:fs";
import path from "node:path";
import { unzipSync } from "fflate";
import { DatabaseSync } from "node:sqlite";
import {
  AFGHANISTAN_CANONICAL_IDS,
  CONGLOMERATE_LABELS,
  CRICSHEET_BASE_URL,
  CRICSHEET_PEOPLE_URL,
  FRANCHISE_FEEDS,
  INTERNATIONAL_FEEDS,
  QUARANTINED_NON_CRICSHEET,
  resolveConglomerate,
} from "./mcoRegistry.ts";
import { exportStaticFallbacks } from "./fallbackExport.ts";
import type {
  CompetitionCode,
  ConglomerateClashRow,
  ConglomerateId,
  CooldownYearPoint,
  CorpusAuditReport,
  CrossoverScatterPoint,
  FamiliarityBucketPoint,
  FamiliaritySeries,
  FranchiseLeagueCode,
  InternationalCoverageRow,
  InvariantCheck,
  LeagueCoverageRow,
  OverviewPayload,
  RoleFlipSpotlight,
  SyndicateGroupMetric,
} from "../src/types/corpus.ts";

const CACHE_DIR = path.resolve(process.cwd(), ".cache/cricsheet");
const DATA_DIR = path.resolve(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "corpus.sqlite");
const DB_TMP_PATH = path.join(DATA_DIR, "corpus.sqlite.tmp");
const OVERVIEW_PATH = path.join(DATA_DIR, "overview.json");
const PUBLIC_DIR = path.resolve(process.cwd(), "public");
const PUBLIC_OVERVIEW_PATH = path.join(PUBLIC_DIR, "overview.json");

const BOWLER_DISMISSAL_KINDS = new Set([
  "bowled",
  "caught",
  "caught and bowled",
  "lbw",
  "stumped",
  "hit wicket",
]);

const VALID_MATCH_FILENAME = /^[0-9]+\.json$/;
const RECENT_START = "2021-01-01";
const EB_PRIOR_BALLS = 30;
const PERMUTATION_TRIALS = 1000;

interface PeopleRecord {
  id: string;
  name: string;
  cricinfoId: string | null;
}

interface CricsheetDelivery {
  batter: string;
  bowler: string;
  runs?: { batter?: number; extras?: number; total?: number };
  extras?: {
    wides?: number;
    noballs?: number;
    byes?: number;
    legbyes?: number;
    penalty?: number;
  };
  wickets?: { player_out?: string; kind?: string }[];
}

interface CricsheetInnings {
  team: string;
  super_over?: boolean;
  overs?: { over: number; deliveries: CricsheetDelivery[] }[];
}

interface CricsheetMatch {
  info: {
    dates: string[];
    venue?: string;
    city?: string;
    teams: string[];
    players?: Record<string, string[]>;
    registry?: { people?: Record<string, string> };
    event?: { name?: string };
  };
  innings?: CricsheetInnings[];
}

interface PhaseBaseline {
  balls: number;
  runs: number;
  wickets: number;
}

interface FranchiseMatchMeta {
  matchId: string;
  date: string;
  year: number;
  league: FranchiseLeagueCode;
  venue: string;
  teams: string[];
  zipFile: string;
  entryName: string;
}

interface ReceiptAccumulator {
  matchId: string;
  date: string;
  competition: CompetitionCode;
  isFranchise: boolean;
  venue: string;
  batterTeam: string;
  bowlerTeam: string;
  batterConglomerate: ConglomerateId;
  bowlerConglomerate: ConglomerateId;
  role: "opponent" | "teammate";
  legalBalls: number;
  wides: number;
  noballs: number;
  superOverBalls: number;
  batterRuns: number;
  dismissals: number;
  dismissalKinds: string[];
  expectedRuns: number;
  expectedWickets: number;
  hasExpected: boolean;
}

interface PairStats {
  batterId: string;
  bowlerId: string;
  // All-time franchise
  franchiseBalls: number;
  franchiseRuns: number;
  franchiseDismissals: number;
  franchiseSuperOverBalls: number;
  expectedRuns: number;
  expectedWickets: number;
  leagueBalls: Map<FranchiseLeagueCode, number>;
  // Recent (2021-2026) franchise
  recentFranchiseBalls: number;
  recentFranchiseRuns: number;
  recentFranchiseDismissals: number;
  recentFranchiseSuperOverBalls: number;
  recentExpectedRuns: number;
  recentExpectedWickets: number;
  recentLeagueBalls: Map<FranchiseLeagueCode, number>;
  // International (all-time & recent)
  intlT20IBalls: number;
  intlOdiBalls: number;
  intlTestBalls: number;
  recentIntlT20IBalls: number;
  recentIntlOdiBalls: number;
  recentIntlTestBalls: number;
  // Dates & flips
  firstDate: string;
  lastDate: string;
  recentFirstDate: string;
  recentLastDate: string;
  opponentMatches: number;
  teammateMatches: number;
  recentOpponentMatches: number;
  recentTeammateMatches: number;
  roleFlips12m: number;
  totalRoleFlips: number;
  recentRoleFlips12m: number;
  shortestFlipDays: number | null;
  mcoRelation: "rival-mco" | "same-mco" | "mixed" | "independent";
  crossoverYear: number | null;
  recentCrossoverYear: number | null;
  // Chronological encounter dates & leagues for cooldown & flips
  franchiseMatchDates: { date: string; league: FranchiseLeagueCode }[];
  coAppearances: {
    matchId: string;
    date: string;
    league: FranchiseLeagueCode;
    role: "opponent" | "teammate";
    batterTeam: string;
    bowlerTeam: string;
    batterCong: ConglomerateId;
    bowlerCong: ConglomerateId;
    balls: number;
    runs: number;
    dismissals: number;
  }[];
  intlChron: { date: string; balls: number }[];
  // Per-bucket sums for survivorship-controlled familiarity cohort
  allTimeBuckets: { balls: number; runs: number; expRuns: number; wkts: number; expWkts: number; dots: number; raxSq: number; waxSq: number }[];
  recentBuckets: { balls: number; runs: number; expRuns: number; wkts: number; expWkts: number; dots: number; raxSq: number; waxSq: number }[];
}

const FAMILIARITY_BUCKETS = [
  { id: "b1-25", label: "Balls 1-25", minBall: 1, maxBall: 25 as number | null },
  { id: "b26-60", label: "Balls 26-60", minBall: 26, maxBall: 60 as number | null },
  { id: "b61-100", label: "Balls 61-100", minBall: 61, maxBall: 100 as number | null },
  { id: "b101-150", label: "Balls 101-150", minBall: 101, maxBall: 150 as number | null },
  { id: "b151+", label: "Balls 151+", minBall: 151, maxBall: null as number | null },
];

function bucketIndexForBall(ballNum: number): number {
  if (ballNum <= 25) return 0;
  if (ballNum <= 60) return 1;
  if (ballNum <= 100) return 2;
  if (ballNum <= 150) return 3;
  return 4;
}

function emptyBuckets() {
  return FAMILIARITY_BUCKETS.map(() => ({
    balls: 0,
    runs: 0,
    expRuns: 0,
    wkts: 0,
    expWkts: 0,
    dots: 0,
    raxSq: 0,
    waxSq: 0,
  }));
}

function phaseForOver(league: FranchiseLeagueCode, overNum: number): "pp" | "mid" | "death" {
  if (league === "The Hundred") {
    // Cricsheet stores The Hundred as 20 sets of 5 balls (overs 0-19)
    if (overNum <= 4) return "pp";
    if (overNum <= 14) return "mid";
    return "death";
  }
  if (overNum <= 5) return "pp";
  if (overNum <= 14) return "mid";
  return "death";
}

function effectiveLeaguesFromMap(map: Map<FranchiseLeagueCode, number>): number {
  let total = 0;
  for (const v of map.values()) {
    if (v > 0) total += v;
  }
  if (total === 0) return 0;
  let entropy = 0;
  for (const v of map.values()) {
    if (v > 0) {
      const p = v / total;
      entropy -= p * Math.log(p);
    }
  }
  return Math.round(Math.exp(entropy) * 100) / 100;
}

function daysBetween(isoA: string, isoB: string): number {
  const a = Date.parse(isoA);
  const b = Date.parse(isoB);
  if (Number.isNaN(a) || Number.isNaN(b)) return 99999;
  return Math.round(Math.abs(b - a) / 86_400_000);
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function mulberry32(seed: number) {
  let t = seed >>> 0;
  return function () {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

async function downloadFile(url: string, destPath: string): Promise<void> {
  if (fs.existsSync(destPath) && fs.statSync(destPath).size > 100) {
    return;
  }
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" || parsed.hostname !== "cricsheet.org") {
    throw new Error(`Blocked disallowed URL host: ${url}`);
  }
  const res = await fetch(url, { signal: AbortSignal.timeout(45_000) });
  if (!res.ok) {
    throw new Error(`Failed to download ${url}: HTTP ${res.status}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const tmpPath = `${destPath}.tmp`;
  fs.writeFileSync(tmpPath, buf);
  fs.renameSync(tmpPath, destPath);
}

async function ensureAllFeeds(): Promise<void> {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const tasks: { url: string; dest: string; label: string }[] = [
    {
      url: CRICSHEET_PEOPLE_URL,
      dest: path.join(CACHE_DIR, "people.csv"),
      label: "people.csv",
    },
    ...FRANCHISE_FEEDS.map((f) => ({
      url: `${CRICSHEET_BASE_URL}${f.zipFile}`,
      dest: path.join(CACHE_DIR, f.zipFile),
      label: f.zipFile,
    })),
    ...INTERNATIONAL_FEEDS.map((f) => ({
      url: `${CRICSHEET_BASE_URL}${f.zipFile}`,
      dest: path.join(CACHE_DIR, f.zipFile),
      label: f.zipFile,
    })),
  ];

  console.log(`[ingest] Verifying ${tasks.length} Cricsheet feeds...`);
  const concurrency = 4;
  let idx = 0;
  async function worker() {
    while (idx < tasks.length) {
      const current = tasks[idx++];
      const existed = fs.existsSync(current.dest);
      await downloadFile(current.url, current.dest);
      if (!existed) {
        const mb = (fs.statSync(current.dest).size / (1024 * 1024)).toFixed(2);
        console.log(`  downloaded ${current.label} (${mb} MB)`);
      }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  console.log("[ingest] All Cricsheet archives ready.");
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

function loadPeopleRegistry(): Map<string, PeopleRecord> {
  const csvPath = path.join(CACHE_DIR, "people.csv");
  const raw = fs.readFileSync(csvPath, "utf8");
  const lines = raw.split(/\r?\n/);
  const header = parseCsvLine(lines[0]);
  const idIdx = header.indexOf("identifier");
  const nameIdx = header.indexOf("name");
  const uniqueIdx = header.indexOf("unique_name");
  const cricinfoIdx = header.indexOf("key_cricinfo");

  const map = new Map<string, PeopleRecord>();
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;
    const cols = parseCsvLine(line);
    const id = cols[idIdx]?.trim();
    if (!id) continue;
    const displayName = (cols[uniqueIdx] || cols[nameIdx] || id).trim();
    const cricinfoRaw = cricinfoIdx >= 0 ? cols[cricinfoIdx]?.trim() : "";
    const cricinfoId = /^[0-9]+$/.test(cricinfoRaw || "") ? cricinfoRaw! : null;
    map.set(id, { id, name: displayName, cricinfoId });
  }
  return map;
}

function unzipSafeMatches(zipPath: string): { matchId: string; rawBytes: Uint8Array }[] {
  const zipBuf = fs.readFileSync(zipPath);
  const unzipped = unzipSync(new Uint8Array(zipBuf.buffer, zipBuf.byteOffset, zipBuf.byteLength));
  const out: { matchId: string; rawBytes: Uint8Array }[] = [];
  for (const [entryName, data] of Object.entries(unzipped)) {
    const base = path.posix.basename(entryName);
    if (entryName !== base || !VALID_MATCH_FILENAME.test(base)) {
      continue; // Ignore README.txt or any unexpected paths
    }
    const matchId = base.slice(0, -5);
    out.push({ matchId, rawBytes: data });
  }
  return out;
}

function getOrCreatePair(map: Map<string, PairStats>, batterId: string, bowlerId: string): PairStats {
  const key = `${batterId}|${bowlerId}`;
  let existing = map.get(key);
  if (!existing) {
    existing = {
      batterId,
      bowlerId,
      franchiseBalls: 0,
      franchiseRuns: 0,
      franchiseDismissals: 0,
      franchiseSuperOverBalls: 0,
      expectedRuns: 0,
      expectedWickets: 0,
      leagueBalls: new Map(),
      recentFranchiseBalls: 0,
      recentFranchiseRuns: 0,
      recentFranchiseDismissals: 0,
      recentFranchiseSuperOverBalls: 0,
      recentExpectedRuns: 0,
      recentExpectedWickets: 0,
      recentLeagueBalls: new Map(),
      intlT20IBalls: 0,
      intlOdiBalls: 0,
      intlTestBalls: 0,
      recentIntlT20IBalls: 0,
      recentIntlOdiBalls: 0,
      recentIntlTestBalls: 0,
      firstDate: "",
      lastDate: "",
      recentFirstDate: "",
      recentLastDate: "",
      opponentMatches: 0,
      teammateMatches: 0,
      recentOpponentMatches: 0,
      recentTeammateMatches: 0,
      roleFlips12m: 0,
      totalRoleFlips: 0,
      recentRoleFlips12m: 0,
      shortestFlipDays: null,
      mcoRelation: "independent",
      crossoverYear: null,
      recentCrossoverYear: null,
      franchiseMatchDates: [],
      coAppearances: [],
      intlChron: [],
      allTimeBuckets: emptyBuckets(),
      recentBuckets: emptyBuckets(),
    };
    map.set(key, existing);
  }
  return existing;
}

async function main() {
  const t0 = Date.now();
  await ensureAllFeeds();
  const peopleMap = loadPeopleRegistry();
  console.log(`[ingest] Loaded ${peopleMap.size.toLocaleString()} canonical people from people.csv`);

  const decoder = new TextDecoder("utf-8");

  // Track invariants & coverage
  let totalDeliveriesSeen = 0;
  let totalResolvedDeliveries = 0;
  let duplicateDeliveryKeys = 0;
  let inningsRunAnomalies = 0;
  let playerOnBothTeamsAnomalies = 0;

  const phaseBaselines = new Map<string, PhaseBaseline>();
  const franchisePlayerIds = new Set<string>();
  const playerFranchiseMatches = new Map<string, number>();
  const playerIntlMatches = new Map<string, number>();
  const playerFallbackName = new Map<string, string>();
  const playerCountryCounts = new Map<string, Map<string, number>>();
  // For MCO permutation model (2021-2026 multi-league players)
  const playerRecentLeagues = new Map<string, Set<FranchiseLeagueCode>>();
  const playerRecentCongLeagues = new Map<string, Map<ConglomerateId, Set<FranchiseLeagueCode>>>();

  const leagueCoverage: LeagueCoverageRow[] = [];
  const allFranchiseMatches: {
    matchId: string;
    date: string;
    year: number;
    league: FranchiseLeagueCode;
    match: CricsheetMatch;
  }[] = [];

  console.log("[pass 1] Scanning 11 Men's franchise league archives for baselines & player registry...");
  const seenFranchiseMatchIds = new Set<string>();

  for (const feed of FRANCHISE_FEEDS) {
    const zipPath = path.join(CACHE_DIR, feed.zipFile);
    const entries = unzipSafeMatches(zipPath);
    let earliest = "9999-12-31";
    let latest = "0000-01-01";
    let leagueLegalBalls = 0;
    let ingestedCount = 0;

    for (const entry of entries) {
      if (seenFranchiseMatchIds.has(entry.matchId)) continue;
      seenFranchiseMatchIds.add(entry.matchId);

      const match: CricsheetMatch = JSON.parse(decoder.decode(entry.rawBytes));
      const date = match.info?.dates?.[0];
      if (!date) continue;
      const year = Number(date.slice(0, 4));
      if (year < 2008) continue;

      ingestedCount++;
      if (date < earliest) earliest = date;
      if (date > latest) latest = date;

      const reg = match.info.registry?.people ?? {};
      const playersByTeam = match.info.players ?? {};
      const teams = Object.keys(playersByTeam);

      // Invariant: check player listed on both teams in same match
      if (teams.length >= 2) {
        const team0Set = new Set(playersByTeam[teams[0]] ?? []);
        for (const p of playersByTeam[teams[1]] ?? []) {
          if (team0Set.has(p)) {
            playerOnBothTeamsAnomalies++;
          }
        }
      }

      // Register players & MCO affiliations
      for (const [teamName, squad] of Object.entries(playersByTeam)) {
        const cong = resolveConglomerate(teamName);
        for (const rawName of squad) {
          const pid = reg[rawName] ?? `name:${rawName}`;
          franchisePlayerIds.add(pid);
          if (!playerFallbackName.has(pid)) playerFallbackName.set(pid, rawName);
          playerFranchiseMatches.set(pid, (playerFranchiseMatches.get(pid) ?? 0) + 1);

          if (date >= RECENT_START) {
            let lSet = playerRecentLeagues.get(pid);
            if (!lSet) {
              lSet = new Set();
              playerRecentLeagues.set(pid, lSet);
            }
            lSet.add(feed.code);

            if (cong !== "INDEPENDENT") {
              let cMap = playerRecentCongLeagues.get(pid);
              if (!cMap) {
                cMap = new Map();
                playerRecentCongLeagues.set(pid, cMap);
              }
              let clSet = cMap.get(cong);
              if (!clSet) {
                clSet = new Set();
                cMap.set(cong, clSet);
              }
              clSet.add(feed.code);
            }
          }
        }
      }

      // Compute phase baselines & delivery invariants
      const inningsList = match.innings ?? [];
      for (let innIdx = 0; innIdx < inningsList.length; innIdx++) {
        const inn = inningsList[innIdx];
        const isSuper = Boolean(inn.super_over);
        const innBucket = innIdx === 0 ? 1 : 2;
        const seenKeys = new Set<string>();

        for (const overObj of inn.overs ?? []) {
          const phase = phaseForOver(feed.code, overObj.over);
          const baseKey = `${feed.code}|${year}|${phase}|${innBucket}`;
          let base = phaseBaselines.get(baseKey);
          if (!base) {
            base = { balls: 0, runs: 0, wickets: 0 };
            phaseBaselines.set(baseKey, base);
          }

          for (let dIdx = 0; dIdx < overObj.deliveries.length; dIdx++) {
            const d = overObj.deliveries[dIdx];
            const dKey = `${overObj.over}.${dIdx}`;
            if (seenKeys.has(dKey)) duplicateDeliveryKeys++;
            seenKeys.add(dKey);

            totalDeliveriesSeen++;
            const bId = reg[d.batter];
            const boId = reg[d.bowler];
            if (bId && boId) totalResolvedDeliveries++;

            const batterRuns = d.runs?.batter ?? 0;
            const extrasRuns = d.runs?.extras ?? 0;
            const totalRuns = d.runs?.total ?? 0;
            if (batterRuns + extrasRuns !== totalRuns || batterRuns < 0 || totalRuns < 0) {
              inningsRunAnomalies++;
            }

            const isWide = (d.extras?.wides ?? 0) > 0;
            if (!isWide && !isSuper) {
              leagueLegalBalls++;
              base.balls++;
              base.runs += batterRuns;
              const isBowlerWkt = (d.wickets ?? []).some(
                (w) => w.player_out === d.batter && w.kind && BOWLER_DISMISSAL_KINDS.has(w.kind)
              );
              if (isBowlerWkt) base.wickets++;
            }
          }
        }
      }

      allFranchiseMatches.push({
        matchId: entry.matchId,
        date,
        year,
        league: feed.code,
        match,
      });
    }

    const covPct = Math.min(100, Math.round((ingestedCount / feed.expectedMatches) * 1000) / 10);
    leagueCoverage.push({
      code: feed.code,
      name: feed.name,
      region: feed.region,
      color: feed.color,
      zipFile: feed.zipFile,
      ingestedMatches: ingestedCount,
      expectedMatches: feed.expectedMatches,
      coveragePct: covPct,
      earliestDate: earliest === "9999-12-31" ? "" : earliest,
      latestDate: latest === "0000-01-01" ? "" : latest,
      totalLegalBalls: leagueLegalBalls,
      statusNote: feed.statusNote,
    });
    console.log(
      `  ${feed.code.padEnd(11)} ${String(ingestedCount).padStart(4)} matches (${earliest.slice(0, 4)}-${latest.slice(0, 4)}) · ${leagueLegalBalls.toLocaleString()} legal balls`
    );
  }

  // Sort all franchise matches chronologically
  allFranchiseMatches.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return Number(a.matchId) - Number(b.matchId);
  });

  // Global fallback baseline
  let globalBaseBalls = 0;
  let globalBaseRuns = 0;
  let globalBaseWkts = 0;
  for (const b of phaseBaselines.values()) {
    globalBaseBalls += b.balls;
    globalBaseRuns += b.runs;
    globalBaseWkts += b.wickets;
  }
  const globalExpR = globalBaseBalls > 0 ? globalBaseRuns / globalBaseBalls : 1.25;
  const globalExpW = globalBaseBalls > 0 ? globalBaseWkts / globalBaseBalls : 0.048;

  // PASS 2: Scan International Feeds (T20I, ODI, Test) for player nationalities + intl head-to-heads of franchise players
  console.log("[pass 2] Scanning Men's T20I, ODI, and Test archives for international baseline...");
  const internationalCoverage: InternationalCoverageRow[] = [];
  const intlReceiptsByPair = new Map<string, ReceiptAccumulator[]>();
  const crossNationalT20IBallsByYear = new Map<number, number>();
  let totalIntlMatches = 0;

  for (const feed of INTERNATIONAL_FEEDS) {
    const zipPath = path.join(CACHE_DIR, feed.zipFile);
    const entries = unzipSafeMatches(zipPath);
    let earliest = "9999-12-31";
    let latest = "0000-01-01";
    let formatLegalBalls = 0;
    let ingestedCount = 0;

    for (const entry of entries) {
      const match: CricsheetMatch = JSON.parse(decoder.decode(entry.rawBytes));
      const date = match.info?.dates?.[0];
      if (!date) continue;
      const year = Number(date.slice(0, 4));

      ingestedCount++;
      totalIntlMatches++;
      if (date < earliest) earliest = date;
      if (date > latest) latest = date;

      const reg = match.info.registry?.people ?? {};
      const playersByTeam = match.info.players ?? {};
      const playerTeamInMatch = new Map<string, string>();

      for (const [country, squad] of Object.entries(playersByTeam)) {
        for (const rawName of squad) {
          const pid = reg[rawName] ?? `name:${rawName}`;
          playerTeamInMatch.set(pid, country);
          playerIntlMatches.set(pid, (playerIntlMatches.get(pid) ?? 0) + 1);
          if (!playerFallbackName.has(pid)) playerFallbackName.set(pid, rawName);

          let cMap = playerCountryCounts.get(pid);
          if (!cMap) {
            cMap = new Map();
            playerCountryCounts.set(pid, cMap);
          }
          cMap.set(country, (cMap.get(country) ?? 0) + 1);
        }
      }

      const venue = match.info.venue ?? match.info.city ?? "Unknown venue";
      const matchPairMap = new Map<string, ReceiptAccumulator>();

      for (const inn of match.innings ?? []) {
        const isSuper = Boolean(inn.super_over);
        const battingTeam = inn.team;
        const bowlingTeam = match.info.teams.find((t) => t !== battingTeam) ?? "Opponent";

        for (const overObj of inn.overs ?? []) {
          for (const d of overObj.deliveries) {
            const bId = reg[d.batter] ?? `name:${d.batter}`;
            const boId = reg[d.bowler] ?? `name:${d.bowler}`;
            const isWide = (d.extras?.wides ?? 0) > 0;
            const isNoBall = (d.extras?.noballs ?? 0) > 0;
            const batterRuns = d.runs?.batter ?? 0;

            if (!isWide && !isSuper) {
              formatLegalBalls++;
              // Compare elite franchise T20 deliveries against T20I deliveries between franchise-circuit internationals
              if (
                feed.code === "T20I" &&
                year >= 2008 &&
                franchisePlayerIds.has(bId) &&
                franchisePlayerIds.has(boId)
              ) {
                crossNationalT20IBallsByYear.set(
                  year,
                  (crossNationalT20IBallsByYear.get(year) ?? 0) + 1
                );
              }
            }

            // Only store detailed international pair receipts if BOTH players appear in franchise corpus
            if (!franchisePlayerIds.has(bId) || !franchisePlayerIds.has(boId)) continue;

            const key = `${bId}|${boId}`;
            let rec = matchPairMap.get(key);
            if (!rec) {
              rec = {
                matchId: entry.matchId,
                date,
                competition: feed.code,
                isFranchise: false,
                venue,
                batterTeam: playerTeamInMatch.get(bId) ?? battingTeam,
                bowlerTeam: playerTeamInMatch.get(boId) ?? bowlingTeam,
                batterConglomerate: "INDEPENDENT",
                bowlerConglomerate: "INDEPENDENT",
                role: "opponent",
                legalBalls: 0,
                wides: 0,
                noballs: 0,
                superOverBalls: 0,
                batterRuns: 0,
                dismissals: 0,
                dismissalKinds: [],
                expectedRuns: 0,
                expectedWickets: 0,
                hasExpected: false,
              };
              matchPairMap.set(key, rec);
            }

            if (isSuper) {
              if (!isWide) rec.superOverBalls++;
            } else {
              if (isWide) rec.wides++;
              else rec.legalBalls++;
              if (isNoBall) rec.noballs++;
              rec.batterRuns += batterRuns;
              for (const w of d.wickets ?? []) {
                if (w.player_out === d.batter && w.kind && BOWLER_DISMISSAL_KINDS.has(w.kind)) {
                  rec.dismissals++;
                  rec.dismissalKinds.push(w.kind);
                }
              }
            }
          }
        }
      }

      for (const [key, rec] of matchPairMap.entries()) {
        if (rec.legalBalls === 0 && rec.superOverBalls === 0) continue;
        let list = intlReceiptsByPair.get(key);
        if (!list) {
          list = [];
          intlReceiptsByPair.set(key, list);
        }
        list.push(rec);
      }
    }

    internationalCoverage.push({
      code: feed.code,
      name: feed.name,
      zipFile: feed.zipFile,
      ingestedMatches: ingestedCount,
      earliestDate: earliest === "9999-12-31" ? "" : earliest,
      latestDate: latest === "0000-01-01" ? "" : latest,
      totalLegalBalls: formatLegalBalls,
    });
    console.log(
      `  ${feed.code.padEnd(11)} ${String(ingestedCount).padStart(4)} matches (${earliest.slice(0, 4)}-${latest.slice(0, 4)}) · ${formatLegalBalls.toLocaleString()} legal balls`
    );
  }

  // Resolve primary nationality for every franchise player (applying verified Afghanistan override where Cricsheet omits AFG internationals)
  const playerCountry = new Map<string, string>();
  for (const pid of franchisePlayerIds) {
    if (AFGHANISTAN_CANONICAL_IDS.has(pid)) {
      playerCountry.set(pid, "Afghanistan");
      continue;
    }
    const cMap = playerCountryCounts.get(pid);
    if (!cMap || cMap.size === 0) {
      playerCountry.set(pid, "Domestic / Uncapped");
    } else {
      let bestCountry = "Domestic / Uncapped";
      let bestCount = -1;
      for (const [country, cnt] of cMap.entries()) {
        if (cnt > bestCount) {
          bestCount = cnt;
          bestCountry = country;
        }
      }
      playerCountry.set(pid, bestCountry);
    }
  }

  // PASS 3: Chronological franchise delivery processing -> pairs, receipts, familiarity curves, cooldowns, MCO clashes
  console.log("[pass 3] Processing chronological franchise deliveries & building SQLite corpus...");
  const pairsMap = new Map<string, PairStats>();
  const franchiseReceiptsByPair = new Map<string, ReceiptAccumulator[]>();
  const crossNationalFranchiseBallsByYear = new Map<number, number>();
  const activeLeaguesByYear = new Map<number, Set<FranchiseLeagueCode>>();
  const cooldownIntervalsByYear = new Map<number, number[]>();
  const crossLeagueCooldownByYear = new Map<number, number[]>();

  // Conglomerate proxy-war tracker
  const congClashMap = new Map<
    string,
    {
      groupA: ConglomerateId;
      groupB: ConglomerateId;
      totalBalls: number;
      pairs: Set<string>;
      pairBalls: Map<string, number>;
      leagues: Set<FranchiseLeagueCode>;
    }
  >();

  // Track exact team appearances in each match so we can later harvest teammate co-appearances for all active pairs
  const matchSquadSnapshots: {
    matchId: string;
    date: string;
    league: FranchiseLeagueCode;
    venue: string;
    teamSquads: { team: string; cong: ConglomerateId; playerIds: string[] }[];
  }[] = [];

  for (const item of allFranchiseMatches) {
    const { matchId, date, year, league, match } = item;
    const isRecent = date >= RECENT_START;
    const reg = match.info.registry?.people ?? {};
    const venue = match.info.venue ?? match.info.city ?? "Unknown venue";

    let yrLeagues = activeLeaguesByYear.get(year);
    if (!yrLeagues) {
      yrLeagues = new Set();
      activeLeaguesByYear.set(year, yrLeagues);
    }
    yrLeagues.add(league);

    const playerTeamInMatch = new Map<string, string>();
    const teamSquads: { team: string; cong: ConglomerateId; playerIds: string[] }[] = [];
    for (const [teamName, squad] of Object.entries(match.info.players ?? {})) {
      const pIds: string[] = [];
      for (const rawName of squad) {
        const pid = reg[rawName] ?? `name:${rawName}`;
        playerTeamInMatch.set(pid, teamName);
        pIds.push(pid);
      }
      teamSquads.push({
        team: teamName,
        cong: resolveConglomerate(teamName),
        playerIds: pIds,
      });
    }
    matchSquadSnapshots.push({ matchId, date, league, venue, teamSquads });

    const matchPairReceipts = new Map<string, ReceiptAccumulator>();
    const inningsList = match.innings ?? [];

    for (let innIdx = 0; innIdx < inningsList.length; innIdx++) {
      const inn = inningsList[innIdx];
      const isSuper = Boolean(inn.super_over);
      const innBucket = innIdx === 0 ? 1 : 2;
      const battingTeam = inn.team;
      const bowlingTeam = match.info.teams.find((t) => t !== battingTeam) ?? "Opponent";

      for (const overObj of inn.overs ?? []) {
        const phase = phaseForOver(league, overObj.over);
        const base = phaseBaselines.get(`${league}|${year}|${phase}|${innBucket}`);
        const expR = base && base.balls >= 30 ? base.runs / base.balls : globalExpR;
        const expW = base && base.balls >= 30 ? base.wickets / base.balls : globalExpW;

        for (const d of overObj.deliveries) {
          const bId = reg[d.batter] ?? `name:${d.batter}`;
          const boId = reg[d.bowler] ?? `name:${d.bowler}`;
          const key = `${bId}|${boId}`;

          const bTeam = playerTeamInMatch.get(bId) ?? battingTeam;
          const boTeam = playerTeamInMatch.get(boId) ?? bowlingTeam;
          const bCong = resolveConglomerate(bTeam);
          const boCong = resolveConglomerate(boTeam);

          let rec = matchPairReceipts.get(key);
          if (!rec) {
            rec = {
              matchId,
              date,
              competition: league,
              isFranchise: true,
              venue,
              batterTeam: bTeam,
              bowlerTeam: boTeam,
              batterConglomerate: bCong,
              bowlerConglomerate: boCong,
              role: "opponent",
              legalBalls: 0,
              wides: 0,
              noballs: 0,
              superOverBalls: 0,
              batterRuns: 0,
              dismissals: 0,
              dismissalKinds: [],
              expectedRuns: 0,
              expectedWickets: 0,
              hasExpected: true,
            };
            matchPairReceipts.set(key, rec);
          }

          const isWide = (d.extras?.wides ?? 0) > 0;
          const isNoBall = (d.extras?.noballs ?? 0) > 0;
          const batterRuns = d.runs?.batter ?? 0;

          if (isSuper) {
            if (!isWide) rec.superOverBalls++;
            continue;
          }

          if (isWide) {
            rec.wides++;
            continue;
          }
          if (isNoBall) rec.noballs++;

          rec.legalBalls++;
          rec.batterRuns += batterRuns;
          rec.expectedRuns += expR;
          rec.expectedWickets += expW;

          let isBowlerWkt = 0;
          for (const w of d.wickets ?? []) {
            if (w.player_out === d.batter && w.kind && BOWLER_DISMISSAL_KINDS.has(w.kind)) {
              isBowlerWkt = 1;
              rec.dismissals++;
              rec.dismissalKinds.push(w.kind);
            }
          }

          // Update pair cumulative stats & exposure buckets ball-by-ball
          const pair = getOrCreatePair(pairsMap, bId, boId);
          pair.franchiseBalls++;
          pair.franchiseRuns += batterRuns;
          pair.franchiseDismissals += isBowlerWkt;
          pair.expectedRuns += expR;
          pair.expectedWickets += expW;
          pair.leagueBalls.set(league, (pair.leagueBalls.get(league) ?? 0) + 1);

          const raxDiff = batterRuns - expR;
          const waxDiff = isBowlerWkt - expW;
          const bIdxAll = bucketIndexForBall(pair.franchiseBalls);
          const bAll = pair.allTimeBuckets[bIdxAll];
          bAll.balls++;
          bAll.runs += batterRuns;
          bAll.expRuns += expR;
          bAll.wkts += isBowlerWkt;
          bAll.expWkts += expW;
          if (batterRuns === 0 && !isNoBall) bAll.dots++;
          bAll.raxSq += raxDiff * raxDiff;
          bAll.waxSq += waxDiff * waxDiff;

          if (isRecent) {
            pair.recentFranchiseBalls++;
            pair.recentFranchiseRuns += batterRuns;
            pair.recentFranchiseDismissals += isBowlerWkt;
            pair.recentExpectedRuns += expR;
            pair.recentExpectedWickets += expW;
            pair.recentLeagueBalls.set(league, (pair.recentLeagueBalls.get(league) ?? 0) + 1);

            const bIdxRec = bucketIndexForBall(pair.recentFranchiseBalls);
            const bRec = pair.recentBuckets[bIdxRec];
            bRec.balls++;
            bRec.runs += batterRuns;
            bRec.expRuns += expR;
            bRec.wkts += isBowlerWkt;
            bRec.expWkts += expW;
            if (batterRuns === 0 && !isNoBall) bRec.dots++;
            bRec.raxSq += raxDiff * raxDiff;
            bRec.waxSq += waxDiff * waxDiff;
          }

          // Track cross-national franchise T20 volume by year
          const cA = playerCountry.get(bId);
          const cB = playerCountry.get(boId);
          if (
            cA &&
            cB &&
            cA !== "Domestic / Uncapped" &&
            cB !== "Domestic / Uncapped" &&
            cA !== cB
          ) {
            crossNationalFranchiseBallsByYear.set(
              year,
              (crossNationalFranchiseBallsByYear.get(year) ?? 0) + 1
            );
          }

          // Track Conglomerate-vs-Conglomerate proxy wars (two distinct MCO conglomerates)
          if (bCong !== "INDEPENDENT" && boCong !== "INDEPENDENT" && bCong !== boCong) {
            const [gA, gB] = bCong < boCong ? [bCong, boCong] : [boCong, bCong];
            const cKey = `${gA}|${gB}`;
            let cc = congClashMap.get(cKey);
            if (!cc) {
              cc = {
                groupA: gA,
                groupB: gB,
                totalBalls: 0,
                pairs: new Set(),
                pairBalls: new Map(),
                leagues: new Set(),
              };
              congClashMap.set(cKey, cc);
            }
            cc.totalBalls++;
            cc.pairs.add(key);
            cc.pairBalls.set(key, (cc.pairBalls.get(key) ?? 0) + 1);
            cc.leagues.add(league);
          }
        }
      }
    }

    // Store match receipts & cooldown intervals
    for (const [key, rec] of matchPairReceipts.entries()) {
      if (rec.legalBalls === 0 && rec.superOverBalls === 0) continue;
      const [bId, boId] = key.split("|");
      const pair = getOrCreatePair(pairsMap, bId, boId);
      pair.franchiseSuperOverBalls += rec.superOverBalls;
      if (isRecent) pair.recentFranchiseSuperOverBalls += rec.superOverBalls;

      if (!pair.firstDate || date < pair.firstDate) pair.firstDate = date;
      if (!pair.lastDate || date > pair.lastDate) pair.lastDate = date;
      if (isRecent) {
        if (!pair.recentFirstDate || date < pair.recentFirstDate) pair.recentFirstDate = date;
        if (!pair.recentLastDate || date > pair.recentLastDate) pair.recentLastDate = date;
      }

      if (rec.legalBalls > 0) {
        const prev = pair.franchiseMatchDates[pair.franchiseMatchDates.length - 1];
        if (prev) {
          const gap = daysBetween(prev.date, date);
          if (gap > 45 && gap <= 730) {
            let arr = cooldownIntervalsByYear.get(year);
            if (!arr) {
              arr = [];
              cooldownIntervalsByYear.set(year, arr);
            }
            arr.push(gap);
          }
          if (prev.league !== league && gap >= 1 && gap <= 730) {
            let clArr = crossLeagueCooldownByYear.get(year);
            if (!clArr) {
              clArr = [];
              crossLeagueCooldownByYear.set(year, clArr);
            }
            clArr.push(gap);
          }
        }
        pair.franchiseMatchDates.push({ date, league });
      }

      let list = franchiseReceiptsByPair.get(key);
      if (!list) {
        list = [];
        franchiseReceiptsByPair.set(key, list);
      }
      list.push(rec);
    }
  }

  // PASS 4: Harvest exact playing-XI co-appearances (teammate vs opponent) for all franchise pairs
  console.log("[pass 4] Computing playing-XI Rival <-> Teammate state timelines & flips...");
  // Also build quick teammate & opponent sets for the 2021-2026 MCO permutation model
  const recentMultiLeaguePlayers = new Set<string>();
  for (const [pid, leagues] of playerRecentLeagues.entries()) {
    if (leagues.size >= 2) recentMultiLeaguePlayers.add(pid);
  }
  const recentTeammateLeaguesByUnordered = new Map<string, Set<FranchiseLeagueCode>>();

  // Index existing franchise receipts by matchId+pairKey for fast lookup
  const encounterLookup = new Map<string, { balls: number; runs: number; dismissals: number }>();
  for (const [pKey, recs] of franchiseReceiptsByPair.entries()) {
    for (const r of recs) {
      encounterLookup.set(`${r.matchId}|${pKey}`, {
        balls: r.legalBalls,
        runs: r.batterRuns,
        dismissals: r.dismissals,
      });
    }
  }

  for (const snap of matchSquadSnapshots) {
    const isRecent = snap.date >= RECENT_START;
    const teams = snap.teamSquads;

    // 1. Teammate co-appearances within each team
    for (const squad of teams) {
      const ids = squad.playerIds;
      for (let i = 0; i < ids.length; i++) {
        const p1 = ids[i];
        const p1RecentMulti = isRecent && recentMultiLeaguePlayers.has(p1);
        for (let j = i + 1; j < ids.length; j++) {
          const p2 = ids[j];

          if (p1RecentMulti && recentMultiLeaguePlayers.has(p2)) {
            const uKey = p1 < p2 ? `${p1}|${p2}` : `${p2}|${p1}`;
            let set = recentTeammateLeaguesByUnordered.get(uKey);
            if (!set) {
              set = new Set();
              recentTeammateLeaguesByUnordered.set(uKey, set);
            }
            set.add(snap.league);
          }

          const pair12 = pairsMap.get(`${p1}|${p2}`);
          if (pair12) {
            pair12.teammateMatches++;
            if (isRecent) pair12.recentTeammateMatches++;
            pair12.coAppearances.push({
              matchId: snap.matchId,
              date: snap.date,
              league: snap.league,
              role: "teammate",
              batterTeam: squad.team,
              bowlerTeam: squad.team,
              batterCong: squad.cong,
              bowlerCong: squad.cong,
              balls: 0,
              runs: 0,
              dismissals: 0,
            });
          }
          const pair21 = pairsMap.get(`${p2}|${p1}`);
          if (pair21) {
            pair21.teammateMatches++;
            if (isRecent) pair21.recentTeammateMatches++;
            pair21.coAppearances.push({
              matchId: snap.matchId,
              date: snap.date,
              league: snap.league,
              role: "teammate",
              batterTeam: squad.team,
              bowlerTeam: squad.team,
              batterCong: squad.cong,
              bowlerCong: squad.cong,
              balls: 0,
              runs: 0,
              dismissals: 0,
            });
          }
        }
      }
    }

    // 2. Opponent co-appearances across opposing teams
    if (teams.length >= 2) {
      const tA = teams[0];
      const tB = teams[1];
      for (const pA of tA.playerIds) {
        for (const pB of tB.playerIds) {
          const pairAB = pairsMap.get(`${pA}|${pB}`);
          if (pairAB) {
            pairAB.opponentMatches++;
            if (isRecent) pairAB.recentOpponentMatches++;
            const enc = encounterLookup.get(`${snap.matchId}|${pA}|${pB}`);
            pairAB.coAppearances.push({
              matchId: snap.matchId,
              date: snap.date,
              league: snap.league,
              role: "opponent",
              batterTeam: tA.team,
              bowlerTeam: tB.team,
              batterCong: tA.cong,
              bowlerCong: tB.cong,
              balls: enc?.balls ?? 0,
              runs: enc?.runs ?? 0,
              dismissals: enc?.dismissals ?? 0,
            });
          }
          const pairBA = pairsMap.get(`${pB}|${pA}`);
          if (pairBA) {
            pairBA.opponentMatches++;
            if (isRecent) pairBA.recentOpponentMatches++;
            const enc = encounterLookup.get(`${snap.matchId}|${pB}|${pA}`);
            pairBA.coAppearances.push({
              matchId: snap.matchId,
              date: snap.date,
              league: snap.league,
              role: "opponent",
              batterTeam: tB.team,
              bowlerTeam: tA.team,
              batterCong: tB.cong,
              bowlerCong: tA.cong,
              balls: enc?.balls ?? 0,
              runs: enc?.runs ?? 0,
              dismissals: enc?.dismissals ?? 0,
            });
          }
        }
      }
    }
  }

  // Merge international counts, compute crossover years, role flips, MCO relations, and percentile ranks
  console.log("[pass 5] Computing Crossover Years, Familiarity Cohorts & 1,000-Trial MCO Permutation Null...");
  const allPairsList: PairStats[] = [];

  for (const [key, pair] of pairsMap.entries()) {
    if (pair.franchiseBalls === 0 && pair.franchiseSuperOverBalls === 0) continue;

    // Attach international receipts
    const intlRecs = intlReceiptsByPair.get(key) ?? [];
    for (const r of intlRecs) {
      const isRec = r.date >= RECENT_START;
      if (r.competition === "T20I") {
        pair.intlT20IBalls += r.legalBalls;
        if (isRec) pair.recentIntlT20IBalls += r.legalBalls;
      } else if (r.competition === "ODI") {
        pair.intlOdiBalls += r.legalBalls;
        if (isRec) pair.recentIntlOdiBalls += r.legalBalls;
      } else if (r.competition === "Test") {
        pair.intlTestBalls += r.legalBalls;
        if (isRec) pair.recentIntlTestBalls += r.legalBalls;
      }
      if (r.legalBalls > 0) {
        pair.intlChron.push({ date: r.date, balls: r.legalBalls });
      }
    }

    // Compute exact Role-Flip transitions from chronological coAppearances
    let prevRole: "opponent" | "teammate" | null = null;
    let prevDate = "";
    let prevRecRole: "opponent" | "teammate" | null = null;
    let prevRecDate = "";
    let rivalMcoCount = 0;
    let sameMcoCount = 0;

    for (const ev of pair.coAppearances) {
      if (ev.batterCong !== "INDEPENDENT" && ev.bowlerCong !== "INDEPENDENT") {
        if (ev.batterCong === ev.bowlerCong) sameMcoCount++;
        else rivalMcoCount++;
      }

      if (prevRole && ev.role !== prevRole) {
        pair.totalRoleFlips++;
        const gap = daysBetween(prevDate, ev.date);
        if (gap <= 365) pair.roleFlips12m++;
        if (pair.shortestFlipDays === null || gap < pair.shortestFlipDays) {
          pair.shortestFlipDays = gap;
        }
      }
      prevRole = ev.role;
      prevDate = ev.date;

      if (ev.date >= RECENT_START) {
        if (prevRecRole && ev.role !== prevRecRole) {
          const gap = daysBetween(prevRecDate, ev.date);
          if (gap <= 365) pair.recentRoleFlips12m++;
        }
        prevRecRole = ev.role;
        prevRecDate = ev.date;
      }
    }

    if (rivalMcoCount > 0 && sameMcoCount > 0) pair.mcoRelation = "mixed";
    else if (rivalMcoCount > 0) pair.mcoRelation = "rival-mco";
    else if (sameMcoCount > 0) pair.mcoRelation = "same-mco";
    else pair.mcoRelation = "independent";

    // Compute exact Crossover Year (first year cumulative franchise balls > cumulative international balls)
    const frRecs = franchiseReceiptsByPair.get(key) ?? [];
    const combinedEvents: { year: number; fr: number; intl: number }[] = [];
    for (const r of frRecs) {
      if (r.legalBalls > 0) combinedEvents.push({ year: Number(r.date.slice(0, 4)), fr: r.legalBalls, intl: 0 });
    }
    for (const r of pair.intlChron) {
      combinedEvents.push({ year: Number(r.date.slice(0, 4)), fr: 0, intl: r.balls });
    }
    combinedEvents.sort((a, b) => a.year - b.year);

    let cumFr = 0;
    let cumIntl = 0;
    let sawIntlBeforeOrEqual = false;
    for (const ev of combinedEvents) {
      cumFr += ev.fr;
      cumIntl += ev.intl;
      if (cumIntl > 0) sawIntlBeforeOrEqual = true;
      if (pair.crossoverYear === null && cumFr > cumIntl && cumFr >= 6) {
        pair.crossoverYear = ev.year;
      }
    }
    if (!sawIntlBeforeOrEqual && pair.franchiseBalls > 0 && pair.firstDate) {
      pair.crossoverYear = Number(pair.firstDate.slice(0, 4));
    }

    // Recent crossover year
    if (pair.recentFranchiseBalls > 0) {
      const recIntl = pair.recentIntlT20IBalls + pair.recentIntlOdiBalls + pair.recentIntlTestBalls;
      if (pair.recentFranchiseBalls > recIntl && pair.recentFirstDate) {
        pair.recentCrossoverYear = Number(pair.recentFirstDate.slice(0, 4));
      }
    }

    allPairsList.push(pair);
  }

  // Sort pairs by franchise balls to compute exact corpus percentile ranks
  const sortedByFranchise = [...allPairsList].sort((a, b) => a.franchiseBalls - b.franchiseBalls);
  const percentileByPair = new Map<string, number>();
  const totalPairsCount = sortedByFranchise.length;
  for (let i = 0; i < totalPairsCount; i++) {
    const p = sortedByFranchise[i];
    const pct = totalPairsCount > 1 ? Math.round((i / (totalPairsCount - 1)) * 10000) / 100 : 100;
    percentileByPair.set(`${p.batterId}|${p.bowlerId}`, pct);
  }

  // Compute Familiarity Series (All Pairs & Survivorship-Controlled Cohort >= 60 balls)
  function buildFamiliaritySeries(
    useRecent: boolean,
    cohortMinBalls: number
  ): FamiliaritySeries {
    const aggAll = emptyBuckets();
    const pairsPerBucketAll = FAMILIARITY_BUCKETS.map(() => 0);
    const aggCohort = emptyBuckets();
    const pairsPerBucketCohort = FAMILIARITY_BUCKETS.map(() => 0);
    let cohortPairCount = 0;

    for (const p of allPairsList) {
      const totalB = useRecent ? p.recentFranchiseBalls : p.franchiseBalls;
      if (totalB === 0) continue;
      const buckets = useRecent ? p.recentBuckets : p.allTimeBuckets;
      const inCohort = totalB >= cohortMinBalls;
      if (inCohort) cohortPairCount++;

      for (let i = 0; i < FAMILIARITY_BUCKETS.length; i++) {
        const src = buckets[i];
        if (src.balls === 0) continue;
        pairsPerBucketAll[i]++;
        const dst = aggAll[i];
        dst.balls += src.balls;
        dst.runs += src.runs;
        dst.expRuns += src.expRuns;
        dst.wkts += src.wkts;
        dst.expWkts += src.expWkts;
        dst.dots += src.dots;
        dst.raxSq += src.raxSq;
        dst.waxSq += src.waxSq;

        if (inCohort) {
          pairsPerBucketCohort[i]++;
          const cDst = aggCohort[i];
          cDst.balls += src.balls;
          cDst.runs += src.runs;
          cDst.expRuns += src.expRuns;
          cDst.wkts += src.wkts;
          cDst.expWkts += src.expWkts;
          cDst.dots += src.dots;
          cDst.raxSq += src.raxSq;
          cDst.waxSq += src.waxSq;
        }
      }
    }

    function toPoints(
      agg: ReturnType<typeof emptyBuckets>,
      pairCounts: number[]
    ): FamiliarityBucketPoint[] {
      return FAMILIARITY_BUCKETS.map((meta, i) => {
        const b = agg[i];
        const n = Math.max(1, b.balls);
        const raxMean = (b.runs - b.expRuns) / n;
        const raxVar = Math.max(0, b.raxSq / n - raxMean * raxMean);
        const raxSe = Math.sqrt(raxVar / n);

        const waxMean = (b.wkts - b.expWkts) / n;
        const waxVar = Math.max(0, b.waxSq / n - waxMean * waxMean);
        const waxSe = Math.sqrt(waxVar / n);

        return {
          bucketId: meta.id,
          label: meta.label,
          minBall: meta.minBall,
          maxBall: meta.maxBall,
          deliveries: b.balls,
          distinctPairs: pairCounts[i],
          raxPer100: Math.round(raxMean * 10000) / 100,
          raxCiHalf: Math.round(1.96 * raxSe * 10000) / 100,
          waxPer100: Math.round(waxMean * 10000) / 100,
          waxCiHalf: Math.round(1.96 * waxSe * 10000) / 100,
          rawSr: Math.round((b.runs / n) * 10000) / 100,
          expectedSr: Math.round((b.expRuns / n) * 10000) / 100,
          dotBallPct: Math.round((b.dots / n) * 1000) / 10,
        };
      });
    }

    return {
      allPairs: toPoints(aggAll, pairsPerBucketAll),
      survivorshipControlled: toPoints(aggCohort, pairsPerBucketCohort),
      cohortMinBalls,
      cohortPairCount,
    };
  }

  const familiarityAllTime = buildFamiliaritySeries(false, 60);
  const familiarityRecent = buildFamiliaritySeries(true, 45);

  // 1,000-Trial Stratified Roster-Permutation Null Model for Multi-Club Ownership (2021-2026)
  const multiPlayers = Array.from(recentMultiLeaguePlayers).sort();
  const playerPrimaryCong = new Map<string, ConglomerateId>();
  const playerStratum = new Map<string, number>();

  for (const pid of multiPlayers) {
    const lCount = playerRecentLeagues.get(pid)?.size ?? 2;
    playerStratum.set(pid, lCount >= 4 ? 4 : lCount);

    const cMap = playerRecentCongLeagues.get(pid);
    let primary: ConglomerateId = "INDEPENDENT";
    let bestSpan = 1; // Require >=2 leagues under same conglomerate to classify as an MCO affiliate
    if (cMap) {
      for (const [cong, lSet] of cMap.entries()) {
        if (lSet.size > bestSpan) {
          bestSpan = lSet.size;
          primary = cong;
        }
      }
    }
    playerPrimaryCong.set(pid, primary);
  }

  // Precompute unordered pair outcomes among recentMultiLeaguePlayers
  interface UnorderedEdge {
    i: number;
    j: number;
    multiLeagueOpp: number; // 1 if faced in >=2 leagues with >=12 balls in 2021-2026
    teammateCoopt: number;  // 1 if teammates in >=2 leagues OR flipped within 12m
    flips12m: number;
  }

  const pIdxMap = new Map<string, number>();
  multiPlayers.forEach((pid, idx) => pIdxMap.set(pid, idx));

  const unorderedOutcomeMap = new Map<string, { oppLeagues: Set<FranchiseLeagueCode>; oppBalls: number; flips12m: number }>();
  for (const p of allPairsList) {
    if (p.recentFranchiseBalls === 0) continue;
    const i = pIdxMap.get(p.batterId);
    const j = pIdxMap.get(p.bowlerId);
    if (i === undefined || j === undefined) continue;
    const uKey = i < j ? `${i}|${j}` : `${j}|${i}`;
    let cur = unorderedOutcomeMap.get(uKey);
    if (!cur) {
      cur = { oppLeagues: new Set(), oppBalls: 0, flips12m: 0 };
      unorderedOutcomeMap.set(uKey, cur);
    }
    cur.oppBalls += p.recentFranchiseBalls;
    cur.flips12m = Math.max(cur.flips12m, p.recentRoleFlips12m);
    for (const lg of p.recentLeagueBalls.keys()) cur.oppLeagues.add(lg);
  }

  // Sparse edges with non-zero outcomes for fast O(E) permutation trials
  const nonZeroEdges: UnorderedEdge[] = [];
  const seenUKeys = new Set<string>([
    ...unorderedOutcomeMap.keys(),
  ]);
  for (const [strKey, tmSet] of recentTeammateLeaguesByUnordered.entries()) {
    const [a, b] = strKey.split("|");
    const i = pIdxMap.get(a);
    const j = pIdxMap.get(b);
    if (i === undefined || j === undefined) continue;
    seenUKeys.add(i < j ? `${i}|${j}` : `${j}|${i}`);
  }

  for (const uKey of seenUKeys) {
    const [iStr, jStr] = uKey.split("|");
    const i = Number(iStr);
    const j = Number(jStr);
    const pA = multiPlayers[i];
    const pB = multiPlayers[j];
    const strKey = pA < pB ? `${pA}|${pB}` : `${pB}|${pA}`;
    const opp = unorderedOutcomeMap.get(uKey);
    const tmSet = recentTeammateLeaguesByUnordered.get(strKey);

    const multiLeagueOpp = opp && opp.oppLeagues.size >= 2 && opp.oppBalls >= 12 ? 1 : 0;
    const flips12m = opp?.flips12m ?? 0;
    const teammateCoopt = (tmSet && tmSet.size >= 2) || (tmSet && tmSet.size >= 1 && flips12m > 0) ? 1 : 0;
    if (multiLeagueOpp || teammateCoopt || flips12m > 0) {
      nonZeroEdges.push({ i, j, multiLeagueOpp, teammateCoopt, flips12m });
    }
  }

  const baseCongArr: ConglomerateId[] = multiPlayers.map((pid) => playerPrimaryCong.get(pid) ?? "INDEPENDENT");
  const strataIndices = new Map<number, number[]>();
  multiPlayers.forEach((pid, idx) => {
    const st = playerStratum.get(pid) ?? 2;
    let arr = strataIndices.get(st);
    if (!arr) {
      arr = [];
      strataIndices.set(st, arr);
    }
    arr.push(idx);
  });

  function evaluateAssignment(congArr: ConglomerateId[]) {
    // Count total possible pairs per group analytically from conglomerate sizes
    const congCounts = new Map<ConglomerateId, number>();
    for (const c of congArr) congCounts.set(c, (congCounts.get(c) ?? 0) + 1);

    let sameMcoPairs = 0;
    let mcoTotalPlayers = 0;
    for (const [c, cnt] of congCounts.entries()) {
      if (c !== "INDEPENDENT") {
        sameMcoPairs += (cnt * (cnt - 1)) / 2;
        mcoTotalPlayers += cnt;
      }
    }
    const rivalMcoPairs = (mcoTotalPlayers * (mcoTotalPlayers - 1)) / 2 - sameMcoPairs;
    const nTotal = congArr.length;
    const allPossible = (nTotal * (nTotal - 1)) / 2;
    const indepPairs = allPossible - sameMcoPairs - rivalMcoPairs;

    const counts = {
      "rival-mco": { pairs: rivalMcoPairs, opp: 0, coopt: 0, flips: 0 },
      "same-mco": { pairs: sameMcoPairs, opp: 0, coopt: 0, flips: 0 },
      independent: { pairs: indepPairs, opp: 0, coopt: 0, flips: 0 },
    };

    for (const e of nonZeroEdges) {
      const cA = congArr[e.i];
      const cB = congArr[e.j];
      const grp: "rival-mco" | "same-mco" | "independent" =
        cA !== "INDEPENDENT" && cB !== "INDEPENDENT"
          ? cA === cB
            ? "same-mco"
            : "rival-mco"
          : "independent";
      counts[grp].opp += e.multiLeagueOpp;
      counts[grp].coopt += e.teammateCoopt;
      counts[grp].flips += e.flips12m;
    }

    return counts;
  }

  const observedSyndicate = evaluateAssignment(baseCongArr);
  const rand = mulberry32(20260415);
  const nullOppSamples: Record<"rival-mco" | "same-mco" | "independent", number[]> = {
    "rival-mco": [],
    "same-mco": [],
    independent: [],
  };
  const nullCooptSamples: Record<"rival-mco" | "same-mco" | "independent", number[]> = {
    "rival-mco": [],
    "same-mco": [],
    independent: [],
  };

  const permArr = [...baseCongArr];
  for (let t = 0; t < PERMUTATION_TRIALS; t++) {
    // Stratified Fisher-Yates shuffle preserving league-count strata
    for (const indices of strataIndices.values()) {
      for (let k = indices.length - 1; k > 0; k--) {
        const swapK = Math.floor(rand() * (k + 1));
        const idxA = indices[k];
        const idxB = indices[swapK];
        const tmp = permArr[idxA];
        permArr[idxA] = permArr[idxB];
        permArr[idxB] = tmp;
      }
    }
    const res = evaluateAssignment(permArr);
    for (const g of ["rival-mco", "same-mco", "independent"] as const) {
      const denom = Math.max(1, res[g].pairs);
      nullOppSamples[g].push((res[g].opp / denom) * 100);
      nullCooptSamples[g].push((res[g].coopt / denom) * 100);
    }
  }

  const syndicateLabels: Record<"rival-mco" | "same-mco" | "independent", string> = {
    "rival-mco": "Rival MCO Syndicates (e.g. MI vs. KKR)",
    "same-mco": "Same MCO Syndicate (e.g. MI + MI)",
    independent: "Open-Market / Independent Pairs",
  };

  const syndicateGroups: SyndicateGroupMetric[] = (
    ["rival-mco", "same-mco", "independent"] as const
  ).map((g) => {
    const obs = observedSyndicate[g];
    const denom = Math.max(1, obs.pairs);
    const obsOppPct = (obs.opp / denom) * 100;
    const obsCooptPct = (obs.coopt / denom) * 100;

    const oppSorted = [...nullOppSamples[g]].sort((a, b) => a - b);
    const oppMean = oppSorted.reduce((s, v) => s + v, 0) / oppSorted.length;
    const oppExtreme = oppSorted.filter(
      (v) => Math.abs(v - oppMean) >= Math.abs(obsOppPct - oppMean) - 1e-9
    ).length;

    const cooptSorted = [...nullCooptSamples[g]].sort((a, b) => a - b);
    const cooptMean = cooptSorted.reduce((s, v) => s + v, 0) / cooptSorted.length;
    const cooptExtreme = cooptSorted.filter(
      (v) => Math.abs(v - cooptMean) >= Math.abs(obsCooptPct - cooptMean) - 1e-9
    ).length;

    return {
      group: g,
      label: syndicateLabels[g],
      pairCount: obs.pairs,
      observedMultiLeagueRatePct: Math.round(obsOppPct * 100) / 100,
      nullMeanMultiLeagueRatePct: Math.round(oppMean * 100) / 100,
      nullCiLowPct: Math.round(percentile(oppSorted, 0.025) * 100) / 100,
      nullCiHighPct: Math.round(percentile(oppSorted, 0.975) * 100) / 100,
      multiLeaguePValue: Math.round(((oppExtreme + 1) / (PERMUTATION_TRIALS + 1)) * 10000) / 10000,
      observedTeammateCooptPct: Math.round(obsCooptPct * 100) / 100,
      nullMeanTeammateCooptPct: Math.round(cooptMean * 100) / 100,
      nullCooptCiLowPct: Math.round(percentile(cooptSorted, 0.025) * 100) / 100,
      nullCooptCiHighPct: Math.round(percentile(cooptSorted, 0.975) * 100) / 100,
      cooptPValue: Math.round(((cooptExtreme + 1) / (PERMUTATION_TRIALS + 1)) * 10000) / 10000,
      observedAvgFlipsPer100: Math.round((obs.flips / denom) * 10000) / 100,
    };
  });

  // Top Conglomerate Proxy-War Clashes
  const getPlayerName = (pid: string) =>
    peopleMap.get(pid)?.name ?? playerFallbackName.get(pid) ?? pid;

  const conglomerateClashes: ConglomerateClashRow[] = Array.from(congClashMap.values())
    .sort((a, b) => b.totalBalls - a.totalBalls)
    .slice(0, 10)
    .map((row) => {
      let bestPairKey = "";
      let bestBalls = -1;
      for (const [pk, balls] of row.pairBalls.entries()) {
        if (balls > bestBalls) {
          bestBalls = balls;
          bestPairKey = pk;
        }
      }
      const [bId, boId] = bestPairKey.split("|");
      return {
        groupA: row.groupA,
        groupB: row.groupB,
        labelA: CONGLOMERATE_LABELS[row.groupA],
        labelB: CONGLOMERATE_LABELS[row.groupB],
        totalBalls: row.totalBalls,
        distinctPairs: row.pairs.size,
        leaguesSpanned: Array.from(row.leagues),
        topPairLabel: `${getPlayerName(bId)} vs. ${getPlayerName(boId)} (${bestBalls}B)`,
        topPairBatterId: bId,
        topPairBowlerId: boId,
      };
    });

  // Top Rival <-> Teammate Flip Spotlights (lightweight metadata; full timelines load on demand via /api/pairs/:b/:bo)
  const roleFlipSpotlights: RoleFlipSpotlight[] = [...allPairsList]
    .filter((p) => p.roleFlips12m >= 2 && p.franchiseBalls >= 30 && p.teammateMatches >= 3)
    .sort((a, b) => {
      const scoreA = a.roleFlips12m * 25 + a.franchiseBalls + a.leagueBalls.size * 15;
      const scoreB = b.roleFlips12m * 25 + b.franchiseBalls + b.leagueBalls.size * 15;
      return scoreB - scoreA;
    })
    .slice(0, 10)
    .map((p) => ({
      batterId: p.batterId,
      bowlerId: p.bowlerId,
      batterName: getPlayerName(p.batterId),
      bowlerName: getPlayerName(p.bowlerId),
      batterCountry: playerCountry.get(p.batterId) ?? "Domestic / Uncapped",
      bowlerCountry: playerCountry.get(p.bowlerId) ?? "Domestic / Uncapped",
      roleFlips12m: p.roleFlips12m,
      totalRoleFlips: p.totalRoleFlips,
      franchiseBalls: p.franchiseBalls,
      intlBalls: p.intlT20IBalls + p.intlOdiBalls + p.intlTestBalls,
      leaguesCount: p.leagueBalls.size,
      teammateMatches: p.teammateMatches,
      opponentMatches: p.opponentMatches,
      shortestFlipDays: p.shortestFlipDays,
    }));

  // Build Cooldown Collapse Timeline (2008-2026)
  const latestYear = Math.max(
    ...Array.from(activeLeaguesByYear.keys()),
    2025
  );
  const cooldownTimeline: CooldownYearPoint[] = [];
  for (let yr = 2008; yr <= latestYear; yr++) {
    const gaps = [...(cooldownIntervalsByYear.get(yr) ?? [])].sort((a, b) => a - b);
    const clGaps = [...(crossLeagueCooldownByYear.get(yr) ?? [])].sort((a, b) => a - b);
    const frBalls = crossNationalFranchiseBallsByYear.get(yr) ?? 0;
    const t20iBalls = crossNationalT20IBallsByYear.get(yr) ?? 0;
    const denom = frBalls + t20iBalls;
    cooldownTimeline.push({
      year: yr,
      activeLeagues: activeLeaguesByYear.get(yr)?.size ?? 0,
      medianCooldownDays: gaps.length >= 10 ? Math.round(percentile(gaps, 0.5)) : null,
      p25CooldownDays: gaps.length >= 10 ? Math.round(percentile(gaps, 0.25)) : null,
      p75CooldownDays: gaps.length >= 10 ? Math.round(percentile(gaps, 0.75)) : null,
      repeatMeetingIntervals: gaps.length,
      crossLeagueMedianDays: clGaps.length >= 10 ? Math.round(percentile(clGaps, 0.5)) : null,
      crossLeagueRematches: clGaps.length,
      crossNationalFranchiseBalls: frBalls,
      crossNationalT20IBalls: t20iBalls,
      franchiseShareOfT20Pct: denom > 0 ? Math.round((frBalls / denom) * 1000) / 10 : 0,
    });
  }

  // Build Compact Crossover Scatter Arrays (only rendered canvas + tooltip fields to keep overview.json < 500 KB)
  function toScatterPoint(p: PairStats, recent: boolean): CrossoverScatterPoint {
    const frB = recent ? p.recentFranchiseBalls : p.franchiseBalls;
    const frR = recent ? p.recentFranchiseRuns : p.franchiseRuns;
    const frW = recent ? p.recentFranchiseDismissals : p.franchiseDismissals;
    const iT20 = recent ? p.recentIntlT20IBalls : p.intlT20IBalls;
    const iOdi = recent ? p.recentIntlOdiBalls : p.intlOdiBalls;
    const iTest = recent ? p.recentIntlTestBalls : p.intlTestBalls;
    const intlTotal = iT20 + iOdi + iTest;
    const lMap = recent ? p.recentLeagueBalls : p.leagueBalls;
    const cA = playerCountry.get(p.batterId) ?? "Domestic / Uncapped";
    const cB = playerCountry.get(p.bowlerId) ?? "Domestic / Uncapped";
    const isCrossNational =
      cA !== "Domestic / Uncapped" && cB !== "Domestic / Uncapped" && cA !== cB;

    return {
      batterId: p.batterId,
      bowlerId: p.bowlerId,
      batterName: getPlayerName(p.batterId),
      bowlerName: getPlayerName(p.bowlerId),
      isCrossNational,
      franchiseBalls: frB,
      intlBalls: intlTotal,
      intlT20IBalls: iT20,
      effectiveLeagues: effectiveLeaguesFromMap(lMap),
      leaguesCount: lMap.size,
      leagues: Array.from(lMap.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([lg]) => lg),
      roleFlips12m: recent ? p.recentRoleFlips12m : p.roleFlips12m,
      mcoRelation: p.mcoRelation,
      rawSr: frB > 0 ? Math.round((frR / frB) * 10000) / 100 : 0,
      dismissals: frW,
    };
  }

  const crossoverAllTime = allPairsList
    .filter((p) => {
      const intl = p.intlT20IBalls + p.intlOdiBalls + p.intlTestBalls;
      return p.franchiseBalls >= 30 || (p.franchiseBalls >= 12 && intl >= 60) || p.leagueBalls.size >= 4;
    })
    .map((p) => toScatterPoint(p, false))
    .sort((a, b) => b.franchiseBalls - a.franchiseBalls)
    .slice(0, 720);

  const crossoverRecent = allPairsList
    .filter((p) => {
      const intl = p.recentIntlT20IBalls + p.recentIntlOdiBalls + p.recentIntlTestBalls;
      return p.recentFranchiseBalls >= 20 || (p.recentFranchiseBalls >= 8 && intl >= 30) || p.recentLeagueBalls.size >= 3;
    })
    .map((p) => toScatterPoint(p, true))
    .sort((a, b) => b.franchiseBalls - a.franchiseBalls)
    .slice(0, 580);

  // Honest Dual-Format & Apples-to-Apples T20 Headline Statistics
  function computeHeadline(recent: boolean) {
    let totalFr = 0;
    let crossNat = 0;
    let crossNatFrDom = 0;
    let bothFormatsPairs = 0;
    let bothFormatsFrDom = 0;
    let bothT20Pairs = 0;
    let bothT20FrDom = 0;
    let pairsWithFlip = 0;
    let maxEff = 0;
    let topGlobalLabel = "";

    for (const p of allPairsList) {
      const frB = recent ? p.recentFranchiseBalls : p.franchiseBalls;
      if (frB === 0) continue;
      totalFr++;
      const iT20 = recent ? p.recentIntlT20IBalls : p.intlT20IBalls;
      const intlB = recent
        ? p.recentIntlT20IBalls + p.recentIntlOdiBalls + p.recentIntlTestBalls
        : p.intlT20IBalls + p.intlOdiBalls + p.intlTestBalls;
      const cA = playerCountry.get(p.batterId) ?? "Domestic / Uncapped";
      const cB = playerCountry.get(p.bowlerId) ?? "Domestic / Uncapped";
      const isCross =
        cA !== "Domestic / Uncapped" && cB !== "Domestic / Uncapped" && cA !== cB;

      if (isCross && frB >= 12) {
        crossNat++;
        if (frB > intlB) crossNatFrDom++;
        if (intlB > 0) {
          bothFormatsPairs++;
          if (frB > intlB) bothFormatsFrDom++;
        }
        if (iT20 > 0) {
          bothT20Pairs++;
          if (frB > iT20) bothT20FrDom++;
        }
      }
      if ((recent ? p.recentRoleFlips12m : p.roleFlips12m) >= 1) {
        pairsWithFlip++;
      }
      if (frB >= 20) {
        const eff = effectiveLeaguesFromMap(recent ? p.recentLeagueBalls : p.leagueBalls);
        if (eff > maxEff) {
          maxEff = eff;
          topGlobalLabel = `${getPlayerName(p.batterId)} vs. ${getPlayerName(p.bowlerId)}`;
        }
      }
    }

    return {
      totalFranchisePairs: totalFr,
      crossNationalPairs: crossNat,
      franchiseDominatedCrossNational: crossNatFrDom,
      franchiseDominatedPct:
        crossNat > 0 ? Math.round((crossNatFrDom / crossNat) * 1000) / 10 : 0,
      bothFormatsPairs,
      bothFormatsFranchiseDominated: bothFormatsFrDom,
      bothFormatsFranchiseDominatedPct:
        bothFormatsPairs > 0
          ? Math.round((bothFormatsFrDom / bothFormatsPairs) * 1000) / 10
          : 0,
      bothT20Pairs,
      bothT20FranchiseDominated: bothT20FrDom,
      bothT20FranchiseDominatedPct:
        bothT20Pairs > 0
          ? Math.round((bothT20FrDom / bothT20Pairs) * 1000) / 10
          : 0,
      maxEffectiveLeagues: maxEff,
      topGlobalPairLabel: topGlobalLabel,
      pairsWith12mFlip: pairsWithFlip,
    };
  }

  const allTimeHead = computeHeadline(false);
  const recentHead = computeHeadline(true);

  // Build Laws-of-Cricket Invariants
  const registryPct =
    totalDeliveriesSeen > 0
      ? Math.round((totalResolvedDeliveries / totalDeliveriesSeen) * 10000) / 100
      : 100;

  const invariants: InvariantCheck[] = [
    {
      id: "innings-totals",
      label: "Laws-of-Cricket delivery run arithmetic",
      passed: inningsRunAnomalies === 0,
      detail:
        inningsRunAnomalies === 0
          ? `0 anomalies across ${totalDeliveriesSeen.toLocaleString()} deliveries (batter_runs + extras === total_runs on every ball).`
          : `${inningsRunAnomalies} delivery run-sum mismatches detected.`,
    },
    {
      id: "duplicate-keys",
      label: "Zero duplicate delivery tuples",
      passed: duplicateDeliveryKeys === 0,
      detail:
        duplicateDeliveryKeys === 0
          ? `0 duplicate (match_id, innings, over, ball) records across ${allFranchiseMatches.length.toLocaleString()} franchise matches.`
          : `${duplicateDeliveryKeys} duplicate delivery tuples found.`,
    },
    {
      id: "dual-team",
      label: "Zero same-match dual-team player anomalies",
      passed: playerOnBothTeamsAnomalies === 0,
      detail:
        playerOnBothTeamsAnomalies === 0
          ? "No player appears on both opposing playing XIs in any ingested match."
          : `${playerOnBothTeamsAnomalies} dual-team roster entries found.`,
    },
    {
      id: "entity-resolution",
      label: "Canonical Cricsheet people.csv entity resolution",
      passed: registryPct >= 99.5,
      detail: `${registryPct}% of deliveries resolved to immutable Cricsheet identifiers across ${franchisePlayerIds.size.toLocaleString()} franchise players.`,
    },
  ];

  const totalFrLegal = leagueCoverage.reduce((s, r) => s + r.totalLegalBalls, 0);
  const totalIntlLegal = internationalCoverage.reduce((s, r) => s + r.totalLegalBalls, 0);

  const auditReport: CorpusAuditReport = {
    generatedAt: new Date().toISOString(),
    totalMatchesIngested: allFranchiseMatches.length + totalIntlMatches,
    totalFranchiseMatches: allFranchiseMatches.length,
    totalInternationalMatches: totalIntlMatches,
    totalLegalDeliveries: totalFrLegal + totalIntlLegal,
    totalFranchisePairs: allPairsList.length,
    totalCrossNationalPairs: allTimeHead.crossNationalPairs,
    totalCanonicalPlayers: franchisePlayerIds.size,
    registryResolutionPct: registryPct,
    leagueCoverage,
    internationalCoverage,
    quarantinedNonCricsheet: QUARANTINED_NON_CRICSHEET,
    invariants,
    goldenChecksums: [], // Populated by verify-corpus.ts
    permutationTrials: PERMUTATION_TRIALS,
  };

  // Write Indexed SQLite Database atomically via temp file + rename
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(DB_TMP_PATH)) fs.unlinkSync(DB_TMP_PATH);
  const db = new DatabaseSync(DB_TMP_PATH);
  db.exec(`
    PRAGMA journal_mode = OFF;
    PRAGMA synchronous = OFF;
    PRAGMA temp_store = MEMORY;

    CREATE TABLE players (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      name_lower TEXT NOT NULL,
      country TEXT NOT NULL,
      cricinfo_id TEXT,
      franchise_matches INTEGER NOT NULL,
      intl_matches INTEGER NOT NULL
    );

    CREATE TABLE pairs (
      batter_id TEXT NOT NULL,
      bowler_id TEXT NOT NULL,
      batter_name TEXT NOT NULL,
      bowler_name TEXT NOT NULL,
      search_text TEXT NOT NULL,
      batter_country TEXT NOT NULL,
      bowler_country TEXT NOT NULL,
      is_cross_national INTEGER NOT NULL,
      franchise_balls INTEGER NOT NULL,
      franchise_runs INTEGER NOT NULL,
      franchise_dismissals INTEGER NOT NULL,
      franchise_so_balls INTEGER NOT NULL,
      intl_balls INTEGER NOT NULL,
      intl_t20i_balls INTEGER NOT NULL,
      intl_odi_balls INTEGER NOT NULL,
      intl_test_balls INTEGER NOT NULL,
      franchise_share_pct REAL NOT NULL,
      effective_leagues REAL NOT NULL,
      leagues_count INTEGER NOT NULL,
      leagues_csv TEXT NOT NULL,
      crossover_year INTEGER,
      role_flips_12m INTEGER NOT NULL,
      teammate_matches INTEGER NOT NULL,
      opponent_matches INTEGER NOT NULL,
      mco_relation TEXT NOT NULL,
      rax_eb REAL NOT NULL,
      wax_eb REAL NOT NULL,
      raw_sr REAL NOT NULL,
      percentile_rank REAL NOT NULL,
      first_date TEXT NOT NULL,
      last_date TEXT NOT NULL,
      -- Recent (2021-2026) metrics
      recent_franchise_balls INTEGER NOT NULL,
      recent_franchise_runs INTEGER NOT NULL,
      recent_franchise_dismissals INTEGER NOT NULL,
      recent_franchise_so_balls INTEGER NOT NULL,
      recent_intl_balls INTEGER NOT NULL,
      recent_intl_t20i_balls INTEGER NOT NULL,
      recent_intl_odi_balls INTEGER NOT NULL,
      recent_intl_test_balls INTEGER NOT NULL,
      recent_franchise_share_pct REAL NOT NULL,
      recent_effective_leagues REAL NOT NULL,
      recent_leagues_count INTEGER NOT NULL,
      recent_leagues_csv TEXT NOT NULL,
      recent_crossover_year INTEGER,
      recent_role_flips_12m INTEGER NOT NULL,
      recent_teammate_matches INTEGER NOT NULL,
      recent_opponent_matches INTEGER NOT NULL,
      recent_rax_eb REAL NOT NULL,
      recent_wax_eb REAL NOT NULL,
      recent_raw_sr REAL NOT NULL,
      recent_first_date TEXT NOT NULL,
      recent_last_date TEXT NOT NULL,
      PRIMARY KEY (batter_id, bowler_id)
    );

    CREATE TABLE receipts (
      batter_id TEXT NOT NULL,
      bowler_id TEXT NOT NULL,
      match_id TEXT NOT NULL,
      date TEXT NOT NULL,
      competition TEXT NOT NULL,
      is_franchise INTEGER NOT NULL,
      venue TEXT NOT NULL,
      batter_team TEXT NOT NULL,
      bowler_team TEXT NOT NULL,
      batter_conglomerate TEXT NOT NULL,
      bowler_conglomerate TEXT NOT NULL,
      role TEXT NOT NULL,
      legal_balls INTEGER NOT NULL,
      wides INTEGER NOT NULL,
      noballs INTEGER NOT NULL,
      super_over_balls INTEGER NOT NULL,
      batter_runs INTEGER NOT NULL,
      dismissals INTEGER NOT NULL,
      dismissal_kinds TEXT NOT NULL,
      expected_runs REAL,
      expected_wickets REAL
    );
  `);

  db.exec("BEGIN");

  const insertPlayer = db.prepare(`
    INSERT INTO players (id, name, name_lower, country, cricinfo_id, franchise_matches, intl_matches)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  for (const pid of franchisePlayerIds) {
    const name = getPlayerName(pid);
    insertPlayer.run(
      pid,
      name,
      name.toLowerCase(),
      playerCountry.get(pid) ?? "Domestic / Uncapped",
      peopleMap.get(pid)?.cricinfoId ?? null,
      playerFranchiseMatches.get(pid) ?? 0,
      playerIntlMatches.get(pid) ?? 0
    );
  }

  const insertPair = db.prepare(`
    INSERT INTO pairs VALUES (
      ?, ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?
    )
  `);

  const insertReceipt = db.prepare(`
    INSERT INTO receipts VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const p of allPairsList) {
    const key = `${p.batterId}|${p.bowlerId}`;
    const bName = getPlayerName(p.batterId);
    const boName = getPlayerName(p.bowlerId);
    const bCountry = playerCountry.get(p.batterId) ?? "Domestic / Uncapped";
    const boCountry = playerCountry.get(p.bowlerId) ?? "Domestic / Uncapped";
    const isCross =
      bCountry !== "Domestic / Uncapped" &&
      boCountry !== "Domestic / Uncapped" &&
      bCountry !== boCountry
        ? 1
        : 0;

    const intlAll = p.intlT20IBalls + p.intlOdiBalls + p.intlTestBalls;
    const shareAll =
      p.franchiseBalls + intlAll > 0
        ? Math.round((p.franchiseBalls / (p.franchiseBalls + intlAll)) * 1000) / 10
        : 0;
    const effAll = effectiveLeaguesFromMap(p.leagueBalls);
    const leaguesCsvAll = Array.from(p.leagueBalls.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([lg]) => lg)
      .join(",");
    const raxAll =
      Math.round(((p.franchiseRuns - p.expectedRuns) / (p.franchiseBalls + EB_PRIOR_BALLS)) * 10000) / 100;
    const waxAll =
      Math.round(((p.franchiseDismissals - p.expectedWickets) / (p.franchiseBalls + EB_PRIOR_BALLS)) * 10000) / 100;
    const srAll =
      p.franchiseBalls > 0 ? Math.round((p.franchiseRuns / p.franchiseBalls) * 10000) / 100 : 0;

    const intlRec = p.recentIntlT20IBalls + p.recentIntlOdiBalls + p.recentIntlTestBalls;
    const shareRec =
      p.recentFranchiseBalls + intlRec > 0
        ? Math.round((p.recentFranchiseBalls / (p.recentFranchiseBalls + intlRec)) * 1000) / 10
        : 0;
    const effRec = effectiveLeaguesFromMap(p.recentLeagueBalls);
    const leaguesCsvRec = Array.from(p.recentLeagueBalls.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([lg]) => lg)
      .join(",");
    const raxRec =
      Math.round(
        ((p.recentFranchiseRuns - p.recentExpectedRuns) /
          (p.recentFranchiseBalls + EB_PRIOR_BALLS)) *
          10000
      ) / 100;
    const waxRec =
      Math.round(
        ((p.recentFranchiseDismissals - p.recentExpectedWickets) /
          (p.recentFranchiseBalls + EB_PRIOR_BALLS)) *
          10000
      ) / 100;
    const srRec =
      p.recentFranchiseBalls > 0
        ? Math.round((p.recentFranchiseRuns / p.recentFranchiseBalls) * 10000) / 100
        : 0;

    insertPair.run(
      p.batterId,
      p.bowlerId,
      bName,
      boName,
      `${bName} ${boName} ${bCountry} ${boCountry}`.toLowerCase(),
      bCountry,
      boCountry,
      isCross,
      p.franchiseBalls,
      p.franchiseRuns,
      p.franchiseDismissals,
      p.franchiseSuperOverBalls,
      intlAll,
      p.intlT20IBalls,
      p.intlOdiBalls,
      p.intlTestBalls,
      shareAll,
      effAll,
      p.leagueBalls.size,
      leaguesCsvAll,
      p.crossoverYear,
      p.roleFlips12m,
      p.teammateMatches,
      p.opponentMatches,
      p.mcoRelation,
      raxAll,
      waxAll,
      srAll,
      percentileByPair.get(key) ?? 0,
      p.firstDate,
      p.lastDate,
      p.recentFranchiseBalls,
      p.recentFranchiseRuns,
      p.recentFranchiseDismissals,
      p.recentFranchiseSuperOverBalls,
      intlRec,
      p.recentIntlT20IBalls,
      p.recentIntlOdiBalls,
      p.recentIntlTestBalls,
      shareRec,
      effRec,
      p.recentLeagueBalls.size,
      leaguesCsvRec,
      p.recentCrossoverYear,
      p.recentRoleFlips12m,
      p.recentTeammateMatches,
      p.recentOpponentMatches,
      raxRec,
      waxRec,
      srRec,
      p.recentFirstDate,
      p.recentLastDate
    );

    // Insert franchise encounter receipts
    const insertedFrMatchIds = new Set<string>();
    for (const r of franchiseReceiptsByPair.get(key) ?? []) {
      insertedFrMatchIds.add(r.matchId);
      insertReceipt.run(
        p.batterId,
        p.bowlerId,
        r.matchId,
        r.date,
        r.competition,
        1,
        r.venue,
        r.batterTeam,
        r.bowlerTeam,
        r.batterConglomerate,
        r.bowlerConglomerate,
        "opponent",
        r.legalBalls,
        r.wides,
        r.noballs,
        r.superOverBalls,
        r.batterRuns,
        r.dismissals,
        r.dismissalKinds.join(", "),
        Math.round(r.expectedRuns * 1000) / 1000,
        Math.round(r.expectedWickets * 10000) / 10000
      );
    }

    // Insert ALL teammate co-appearance receipts so pairs.teammate_matches reconciles 100% with receipts
    for (const ev of p.coAppearances) {
      if (ev.role === "teammate" && !insertedFrMatchIds.has(ev.matchId)) {
        insertReceipt.run(
          p.batterId,
          p.bowlerId,
          ev.matchId,
          ev.date,
          ev.league,
          1,
          "",
          ev.batterTeam,
          ev.bowlerTeam,
          ev.batterCong,
          ev.bowlerCong,
          "teammate",
          0,
          0,
          0,
          0,
          0,
          0,
          "",
          null,
          null
        );
      }
    }

    // Insert international receipts
    for (const r of intlReceiptsByPair.get(key) ?? []) {
      insertReceipt.run(
        p.batterId,
        p.bowlerId,
        r.matchId,
        r.date,
        r.competition,
        0,
        r.venue,
        r.batterTeam,
        r.bowlerTeam,
        "INDEPENDENT",
        "INDEPENDENT",
        "opponent",
        r.legalBalls,
        r.wides,
        r.noballs,
        r.superOverBalls,
        r.batterRuns,
        r.dismissals,
        r.dismissalKinds.join(", "),
        null,
        null
      );
    }
  }

  db.exec(`
    CREATE INDEX idx_players_name_lower ON players(name_lower);
    CREATE INDEX idx_pairs_fr_balls ON pairs(franchise_balls DESC);
    CREATE INDEX idx_pairs_rec_balls ON pairs(recent_franchise_balls DESC);
    CREATE INDEX idx_pairs_eff_leagues ON pairs(effective_leagues DESC, franchise_balls DESC);
    CREATE INDEX idx_pairs_rec_eff_leagues ON pairs(recent_effective_leagues DESC, recent_franchise_balls DESC);
    CREATE INDEX idx_pairs_flips ON pairs(role_flips_12m DESC, franchise_balls DESC);
    CREATE INDEX idx_pairs_rec_flips ON pairs(recent_role_flips_12m DESC, recent_franchise_balls DESC);
    CREATE INDEX idx_pairs_cross ON pairs(is_cross_national, franchise_balls DESC);
    CREATE INDEX idx_pairs_cross_rec ON pairs(is_cross_national, recent_franchise_balls DESC);
    CREATE INDEX idx_receipts_pair ON receipts(batter_id, bowler_id, date);
  `);

  db.exec("COMMIT");
  db.close();
  fs.renameSync(DB_TMP_PATH, DB_PATH);

  const overview: OverviewPayload = {
    audit: auditReport,
    headlineStats: {
      allTime: allTimeHead,
      recent: recentHead,
    },
    crossoverAllTime,
    crossoverRecent,
    cooldownTimeline,
    syndicateGroups,
    conglomerateClashes,
    roleFlipSpotlights,
    familiarityAllTime,
    familiarityRecent,
  };

  const overviewJson = JSON.stringify(overview);
  fs.writeFileSync(`${OVERVIEW_PATH}.tmp`, overviewJson);
  fs.renameSync(`${OVERVIEW_PATH}.tmp`, OVERVIEW_PATH);
  fs.mkdirSync(PUBLIC_DIR, { recursive: true });
  fs.writeFileSync(`${PUBLIC_OVERVIEW_PATH}.tmp`, overviewJson);
  fs.renameSync(`${PUBLIC_OVERVIEW_PATH}.tmp`, PUBLIC_OVERVIEW_PATH);

  const fallbackStats = exportStaticFallbacks(process.cwd());
  const dbMb = (fs.statSync(DB_PATH).size / (1024 * 1024)).toFixed(2);
  const ovKb = (fs.statSync(OVERVIEW_PATH).size / 1024).toFixed(1);
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(
    `[done] Built data/corpus.sqlite (${dbMb} MB, ${allPairsList.length.toLocaleString()} pairs) + overview.json (${ovKb} KB) + fallback ledger (${fallbackStats.ledgerPairs.toLocaleString()} pairs, ${fallbackStats.ledgerKb} KB gz) & dossiers (${fallbackStats.dossierPairs} pairs, ${fallbackStats.dossierKb} KB) in ${secs}s.`
  );
}

main().catch((err) => {
  console.error("[ingest] FATAL:", err);
  process.exit(1);
});
