import { gunzipSync, strFromU8 } from "fflate";
import type {
  CompetitionCode,
  CorpusStatusResponse,
  EraMode,
  FranchiseLeagueCode,
  MatchReceiptRow,
  PairDossierResponse,
  PairSearchResponse,
  PairSearchResultRow,
  ScopeMode,
} from "@/src/types/corpus";

/**
 * Compact static fallback loader & query engine.
 *
 * When the full 130 MB SQLite index (`data/corpus.sqlite`) is rebuilding or
 * temporarily unreachable, the browser seamlessly queries the pre-built
 * `public/fallback-ledger.bin` (25,858 substantive pairs covering 100% of
 * Modern 12+ ball pairs, 100% of All-Time 18+ ball pairs, and 100% of 12-month
 * role-flip pairs) and `public/fallback-dossiers.json` (all spotlight & clash
 * match-by-match audit receipts).
 */

type CompactPairTuple = [
  string, // 0: batterId
  string, // 1: bowlerId
  string, // 2: batterName
  string, // 3: bowlerName
  number, // 4: batterCountryIdx
  number, // 5: bowlerCountryIdx
  0 | 1, // 6: isCrossNational
  number, // 7: mcoIdx
  number, // 8: percentileRank
  // All-Time (9..25)
  number, // 9: franchiseBalls
  number, // 10: franchiseRuns
  number, // 11: franchiseDismissals
  number, // 12: franchiseSuperOverBalls
  number, // 13: intlT20IBalls
  number, // 14: intlOdiBalls
  number, // 15: intlTestBalls
  number, // 16: effectiveLeagues
  number[], // 17: leagueIndices
  number | null, // 18: crossoverYear
  number, // 19: roleFlips12m
  number, // 20: teammateMatches
  number, // 21: opponentMatches
  number, // 22: raxEb
  number, // 23: waxEb
  string, // 24: firstDate
  string, // 25: lastDate
  // Recent 2021-2026 (26..42)
  number, // 26: recentFranchiseBalls
  number, // 27: recentFranchiseRuns
  number, // 28: recentFranchiseDismissals
  number, // 29: recentFranchiseSuperOverBalls
  number, // 30: recentIntlT20IBalls
  number, // 31: recentIntlOdiBalls
  number, // 32: recentIntlTestBalls
  number, // 33: recentEffectiveLeagues
  number[], // 34: recentLeagueIndices
  number | null, // 35: recentCrossoverYear
  number, // 36: recentRoleFlips12m
  number, // 37: recentTeammateMatches
  number, // 38: recentOpponentMatches
  number, // 39: recentRaxEb
  number, // 40: recentWaxEb
  string, // 41: recentFirstDate
  string, // 42: recentLastDate
];

interface RawFallbackLedgerPayload {
  version: 1;
  generatedAt: string;
  totalCorpusPairs: number;
  countries: string[];
  leagues: FranchiseLeagueCode[];
  mcos: PairSearchResultRow["mcoRelation"][];
  rows: CompactPairTuple[];
}

interface HydratedEraSlice {
  franchiseBalls: number;
  franchiseRuns: number;
  franchiseDismissals: number;
  franchiseSuperOverBalls: number;
  intlBalls: number;
  intlT20IBalls: number;
  intlOdiBalls: number;
  intlTestBalls: number;
  franchiseSharePct: number;
  effectiveLeagues: number;
  leaguesCount: number;
  leagues: FranchiseLeagueCode[];
  crossoverYear: number | null;
  roleFlips12m: number;
  teammateMatches: number;
  opponentMatches: number;
  raxEb: number;
  waxEb: number;
  rawSr: number;
  firstDate: string;
  lastDate: string;
}

interface HydratedFallbackPair {
  batterId: string;
  bowlerId: string;
  batterName: string;
  bowlerName: string;
  batterCountry: string;
  bowlerCountry: string;
  isCrossNational: boolean;
  mcoRelation: PairSearchResultRow["mcoRelation"];
  percentileRank: number;
  searchText: string;
  allTime: HydratedEraSlice;
  recent: HydratedEraSlice;
}

interface DecodedFallbackLedger {
  generatedAt: string;
  totalCorpusPairs: number;
  pairs: HydratedFallbackPair[];
}

interface FallbackDossierEntry {
  allTime: PairSearchResultRow;
  recent: PairSearchResultRow;
  receipts: MatchReceiptRow[];
}

interface FallbackDossierPack {
  version: 1;
  generatedAt: string;
  entries: Record<string, FallbackDossierEntry>;
}

export interface ApiErrorInfo {
  status: number;
  code?: string;
  message: string;
  rebuilding?: boolean;
  stage?: string;
  elapsedSec?: number;
  lastError?: string | null;
}

export class ApiRequestError extends Error {
  readonly info: ApiErrorInfo;

  constructor(info: ApiErrorInfo) {
    super(info.message);
    this.name = "ApiRequestError";
    this.info = info;
  }
}

export interface FallbackSearchQuery {
  era: EraMode;
  scope: ScopeMode;
  q: string;
  league: FranchiseLeagueCode | "ALL";
  mco: string;
  sort: string;
  minBalls: number;
  flipsOnly: boolean;
  franchiseDominatedOnly: boolean;
  page: number;
  pageSize: number;
}

export interface FallbackSearchResult extends PairSearchResponse {
  fallbackIndexedPairs: number;
  totalCorpusPairs: number;
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function hydrateEraSlice(
  frBalls: number,
  frRuns: number,
  frDismissals: number,
  frSoBalls: number,
  intlT20I: number,
  intlOdi: number,
  intlTest: number,
  effectiveLeagues: number,
  leagueIndices: number[],
  leagueTable: FranchiseLeagueCode[],
  crossoverYear: number | null,
  roleFlips12m: number,
  teammateMatches: number,
  opponentMatches: number,
  raxEb: number,
  waxEb: number,
  firstDate: string,
  lastDate: string
): HydratedEraSlice {
  const intlBalls = intlT20I + intlOdi + intlTest;
  const totalBalls = frBalls + intlBalls;
  const leagues = leagueIndices
    .map((idx) => leagueTable[idx])
    .filter((lg): lg is FranchiseLeagueCode => Boolean(lg));

  return {
    franchiseBalls: frBalls,
    franchiseRuns: frRuns,
    franchiseDismissals: frDismissals,
    franchiseSuperOverBalls: frSoBalls,
    intlBalls,
    intlT20IBalls: intlT20I,
    intlOdiBalls: intlOdi,
    intlTestBalls: intlTest,
    franchiseSharePct: totalBalls > 0 ? round1((frBalls / totalBalls) * 100) : 0,
    effectiveLeagues,
    leaguesCount: leagues.length,
    leagues,
    crossoverYear,
    roleFlips12m,
    teammateMatches,
    opponentMatches,
    raxEb,
    waxEb,
    rawSr: frBalls > 0 ? round1((frRuns / frBalls) * 100) : 0,
    firstDate,
    lastDate,
  };
}

let ledgerPromise: Promise<DecodedFallbackLedger> | null = null;
let dossierPackPromise: Promise<FallbackDossierPack> | null = null;

export function loadFallbackLedger(): Promise<DecodedFallbackLedger> {
  if (!ledgerPromise) {
    ledgerPromise = (async () => {
      const res = await fetch("/fallback-ledger.bin");
      if (!res.ok) {
        throw new Error(`Fallback ledger asset returned HTTP ${res.status}.`);
      }
      const compressed = new Uint8Array(await res.arrayBuffer());
      const jsonText = strFromU8(gunzipSync(compressed));
      const raw = JSON.parse(jsonText) as RawFallbackLedgerPayload;

      const pairs: HydratedFallbackPair[] = raw.rows.map((t) => {
        const batterName = t[2];
        const bowlerName = t[3];
        const batterCountry = raw.countries[t[4]] ?? "Unknown";
        const bowlerCountry = raw.countries[t[5]] ?? "Unknown";
        const mcoRelation = raw.mcos[t[7]] ?? "independent";

        return {
          batterId: t[0],
          bowlerId: t[1],
          batterName,
          bowlerName,
          batterCountry,
          bowlerCountry,
          isCrossNational: t[6] === 1,
          mcoRelation,
          percentileRank: t[8],
          searchText:
            `${batterName} ${bowlerName} ${batterCountry} ${bowlerCountry}`.toLowerCase(),
          allTime: hydrateEraSlice(
            t[9],
            t[10],
            t[11],
            t[12],
            t[13],
            t[14],
            t[15],
            t[16],
            t[17],
            raw.leagues,
            t[18],
            t[19],
            t[20],
            t[21],
            t[22],
            t[23],
            t[24],
            t[25]
          ),
          recent: hydrateEraSlice(
            t[26],
            t[27],
            t[28],
            t[29],
            t[30],
            t[31],
            t[32],
            t[33],
            t[34],
            raw.leagues,
            t[35],
            t[36],
            t[37],
            t[38],
            t[39],
            t[40],
            t[41],
            t[42]
          ),
        };
      });

      return {
        generatedAt: raw.generatedAt,
        totalCorpusPairs: raw.totalCorpusPairs,
        pairs,
      };
    })().catch((err) => {
      ledgerPromise = null;
      throw err;
    });
  }
  return ledgerPromise;
}

export async function searchFallbackLedger(
  query: FallbackSearchQuery
): Promise<FallbackSearchResult> {
  const ledger = await loadFallbackLedger();
  const recent = query.era === "2021-2026";
  const tokens = query.q
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length > 0 && t !== "vs" && t !== "vs.")
    .slice(0, 6);

  const matched: { pair: HydratedFallbackPair; slice: HydratedEraSlice }[] = [];

  for (let i = 0; i < ledger.pairs.length; i++) {
    const pair = ledger.pairs[i];
    const slice = recent ? pair.recent : pair.allTime;

    if (slice.franchiseBalls < query.minBalls) continue;
    if (query.scope === "cross-national" && !pair.isCrossNational) continue;
    if (query.league !== "ALL" && !slice.leagues.includes(query.league)) continue;
    if (query.mco !== "ALL" && pair.mcoRelation !== query.mco) continue;
    if (query.flipsOnly && slice.roleFlips12m < 1) continue;
    if (query.franchiseDominatedOnly && slice.franchiseBalls <= slice.intlBalls) continue;

    if (tokens.length > 0) {
      let ok = true;
      for (let t = 0; t < tokens.length; t++) {
        if (!pair.searchText.includes(tokens[t])) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
    }

    matched.push({ pair, slice });
  }

  matched.sort((a, b) => {
    const sa = a.slice;
    const sb = b.slice;
    switch (query.sort) {
      case "effective_leagues":
        return (
          sb.effectiveLeagues - sa.effectiveLeagues ||
          sb.franchiseBalls - sa.franchiseBalls
        );
      case "role_flips":
        return (
          sb.roleFlips12m - sa.roleFlips12m ||
          sb.franchiseBalls - sa.franchiseBalls
        );
      case "intl_gap":
        return (
          sb.franchiseBalls - sb.intlBalls - (sa.franchiseBalls - sa.intlBalls) ||
          sb.franchiseBalls - sa.franchiseBalls
        );
      case "rax_high":
        return sb.raxEb - sa.raxEb || sb.franchiseBalls - sa.franchiseBalls;
      case "rax_low":
        return sa.raxEb - sb.raxEb || sb.franchiseBalls - sa.franchiseBalls;
      case "wax_high":
        return sb.waxEb - sa.waxEb || sb.franchiseBalls - sa.franchiseBalls;
      case "franchise_balls":
      default:
        return (
          sb.franchiseBalls - sa.franchiseBalls ||
          sb.effectiveLeagues - sa.effectiveLeagues
        );
    }
  });

  const total = matched.length;
  const offset = (query.page - 1) * query.pageSize;
  const pageItems = matched.slice(offset, offset + query.pageSize);

  const rows: PairSearchResultRow[] = pageItems.map(({ pair, slice }) => ({
    batterId: pair.batterId,
    bowlerId: pair.bowlerId,
    batterName: pair.batterName,
    bowlerName: pair.bowlerName,
    batterCountry: pair.batterCountry,
    bowlerCountry: pair.bowlerCountry,
    isCrossNational: pair.isCrossNational,
    mcoRelation: pair.mcoRelation,
    percentileRank: pair.percentileRank,
    ...slice,
  }));

  return {
    total,
    page: query.page,
    pageSize: query.pageSize,
    rows,
    fallbackIndexedPairs: ledger.pairs.length,
    totalCorpusPairs: ledger.totalCorpusPairs,
  };
}

function loadFallbackDossierPack(): Promise<FallbackDossierPack> {
  if (!dossierPackPromise) {
    dossierPackPromise = (async () => {
      const res = await fetch("/fallback-dossiers.json");
      if (!res.ok) {
        throw new Error(`Fallback dossier asset returned HTTP ${res.status}.`);
      }
      const parsed = (await res.json()) as FallbackDossierPack;
      if (!parsed || !parsed.entries) {
        throw new Error("Invalid fallback dossier snapshot.");
      }
      return parsed;
    })().catch((err) => {
      dossierPackPromise = null;
      throw err;
    });
  }
  return dossierPackPromise;
}

export async function getFallbackPairDossier(
  batterId: string,
  bowlerId: string,
  era: EraMode
): Promise<PairDossierResponse | null> {
  const pack = await loadFallbackDossierPack();
  const entry = pack.entries[`${batterId}|${bowlerId}`];
  if (!entry) return null;

  const recent = era === "2021-2026";
  const receipts = recent
    ? entry.receipts.filter((r) => r.date >= "2021-01-01")
    : entry.receipts;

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

  return {
    pair: {
      ...(recent ? entry.recent : entry.allTime),
      leagueBreakdown,
    },
    receipts,
  };
}

/**
 * Parses a live API response, guaranteeing structured HTTP diagnostics even when
 * an upstream proxy returns HTML or a non-JSON error body.
 */
export async function parseApiJsonResponse<T>(
  res: Response,
  fallbackContext: string
): Promise<T> {
  const contentType = res.headers.get("content-type") ?? "";
  const isJson = contentType.toLowerCase().includes("application/json");

  if (!res.ok) {
    if (isJson) {
      try {
        const body = (await res.json()) as {
          error?: string;
          code?: string;
          rebuilding?: boolean;
          stage?: string;
          elapsedSec?: number;
          lastError?: string | null;
        };
        const detail = body?.error
          ? `HTTP ${res.status} — ${body.error}`
          : `${fallbackContext} (HTTP ${res.status})`;
        throw new ApiRequestError({
          status: res.status,
          code: body?.code,
          message: detail,
          rebuilding: body?.rebuilding,
          stage: body?.stage,
          elapsedSec: body?.elapsedSec,
          lastError: body?.lastError,
        });
      } catch (err) {
        if (err instanceof ApiRequestError) throw err;
      }
    }
    const ctLabel = contentType ? contentType.split(";")[0].trim() : "no content-type";
    throw new ApiRequestError({
      status: res.status,
      message: `${fallbackContext} (HTTP ${res.status}, ${ctLabel}).`,
    });
  }

  if (!isJson) {
    const ctLabel = contentType ? contentType.split(";")[0].trim() : "non-JSON";
    throw new ApiRequestError({
      status: res.status,
      message: `${fallbackContext} (HTTP ${res.status}, unexpected ${ctLabel} response).`,
    });
  }

  return (await res.json()) as T;
}

export async function fetchCorpusStatus(
  signal?: AbortSignal
): Promise<CorpusStatusResponse | null> {
  try {
    const res = await fetch("/api/status", { cache: "no-store", signal });
    if (!res.ok) return null;
    const ct = res.headers.get("content-type") ?? "";
    if (!ct.toLowerCase().includes("application/json")) return null;
    const data = (await res.json()) as Partial<CorpusStatusResponse>;
    if (typeof data.dbReady !== "boolean") return null;
    return {
      dbReady: data.dbReady,
      rebuilding: Boolean(data.rebuilding),
      stage: typeof data.stage === "string" ? data.stage : "Checking status…",
      elapsedSec: typeof data.elapsedSec === "number" ? data.elapsedSec : 0,
      lastError: typeof data.lastError === "string" ? data.lastError : null,
      pairsReady: typeof data.pairsReady === "number" ? data.pairsReady : 0,
    };
  } catch {
    return null;
  }
}

export function formatNetworkFailure(err: unknown, fallbackContext: string): ApiErrorInfo {
  if (err instanceof ApiRequestError) {
    return err.info;
  }
  if (err instanceof Error && err.message) {
    return {
      status: 0,
      message: `${fallbackContext} (${err.message}).`,
    };
  }
  return {
    status: 0,
    message: `${fallbackContext} (network error).`,
  };
}
