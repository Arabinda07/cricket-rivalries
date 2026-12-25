export type EraMode = "2008-2026" | "2021-2026";
export type ScopeMode = "cross-national" | "all";

export type FranchiseLeagueCode =
  | "IPL"
  | "CPL"
  | "PSL"
  | "BBL"
  | "BPL"
  | "LPL"
  | "SA20"
  | "ILT20"
  | "MLC"
  | "The Hundred"
  | "MSL";

export type InternationalFormatCode = "T20I" | "ODI" | "Test";
export type CompetitionCode = FranchiseLeagueCode | InternationalFormatCode;

export type ConglomerateId =
  | "MI"
  | "KKR"
  | "CSK"
  | "CAPITALS"
  | "ROYALS"
  | "SUN"
  | "RPSG"
  | "PUNJAB"
  | "INDEPENDENT";

export interface LeagueCoverageRow {
  code: FranchiseLeagueCode;
  name: string;
  region: string;
  color: string;
  zipFile: string;
  ingestedMatches: number;
  expectedMatches: number;
  coveragePct: number;
  earliestDate: string;
  latestDate: string;
  totalLegalBalls: number;
  statusNote: string;
}

export interface InternationalCoverageRow {
  code: InternationalFormatCode;
  name: string;
  zipFile: string;
  ingestedMatches: number;
  earliestDate: string;
  latestDate: string;
  totalLegalBalls: number;
}

export interface CrossoverScatterPoint {
  batterId: string;
  bowlerId: string;
  batterName: string;
  bowlerName: string;
  isCrossNational: boolean;
  franchiseBalls: number;
  intlBalls: number;
  intlT20IBalls: number;
  effectiveLeagues: number;
  leaguesCount: number;
  leagues: FranchiseLeagueCode[];
  roleFlips12m: number;
  mcoRelation: "rival-mco" | "same-mco" | "mixed" | "independent";
  rawSr: number;
  dismissals: number;
}

export interface CooldownYearPoint {
  year: number;
  activeLeagues: number;
  medianCooldownDays: number | null;
  p25CooldownDays: number | null;
  p75CooldownDays: number | null;
  repeatMeetingIntervals: number;
  crossLeagueMedianDays: number | null;
  crossLeagueRematches: number;
  crossNationalFranchiseBalls: number;
  crossNationalT20IBalls: number;
  franchiseShareOfT20Pct: number;
}

export interface SyndicateGroupMetric {
  group: "rival-mco" | "same-mco" | "independent";
  label: string;
  pairCount: number;
  observedMultiLeagueRatePct: number;
  nullMeanMultiLeagueRatePct: number;
  nullCiLowPct: number;
  nullCiHighPct: number;
  multiLeaguePValue: number;
  observedTeammateCooptPct: number;
  nullMeanTeammateCooptPct: number;
  nullCooptCiLowPct: number;
  nullCooptCiHighPct: number;
  cooptPValue: number;
  observedAvgFlipsPer100: number;
}

export interface ConglomerateClashRow {
  groupA: ConglomerateId;
  groupB: ConglomerateId;
  labelA: string;
  labelB: string;
  totalBalls: number;
  distinctPairs: number;
  leaguesSpanned: FranchiseLeagueCode[];
  topPairLabel: string;
  topPairBatterId: string;
  topPairBowlerId: string;
}

export interface RoleFlipSpotlight {
  batterId: string;
  bowlerId: string;
  batterName: string;
  bowlerName: string;
  batterCountry: string;
  bowlerCountry: string;
  roleFlips12m: number;
  totalRoleFlips: number;
  franchiseBalls: number;
  intlBalls: number;
  leaguesCount: number;
  teammateMatches: number;
  opponentMatches: number;
  shortestFlipDays: number | null;
}

export interface FamiliarityBucketPoint {
  bucketId: string;
  label: string;
  minBall: number;
  maxBall: number | null;
  deliveries: number;
  distinctPairs: number;
  raxPer100: number;
  raxCiHalf: number;
  waxPer100: number;
  waxCiHalf: number;
  rawSr: number;
  expectedSr: number;
  dotBallPct: number;
}

export interface FamiliaritySeries {
  allPairs: FamiliarityBucketPoint[];
  survivorshipControlled: FamiliarityBucketPoint[];
  cohortMinBalls: number;
  cohortPairCount: number;
}

export interface GoldenChecksumResult {
  id: string;
  label: string;
  scope: string;
  sourceRef: string;
  expectedBalls: number;
  computedBalls: number;
  expectedRuns: number;
  computedRuns: number;
  expectedDismissals: number;
  computedDismissals: number;
  ballDrift: number;
  status: "pass" | "note" | "fail";
  note: string;
}

export interface InvariantCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface CorpusAuditReport {
  generatedAt: string;
  totalMatchesIngested: number;
  totalFranchiseMatches: number;
  totalInternationalMatches: number;
  totalLegalDeliveries: number;
  totalFranchisePairs: number;
  totalCrossNationalPairs: number;
  totalCanonicalPlayers: number;
  registryResolutionPct: number;
  leagueCoverage: LeagueCoverageRow[];
  internationalCoverage: InternationalCoverageRow[];
  quarantinedNonCricsheet: {
    code: string;
    name: string;
    span: string;
    reason: string;
  }[];
  invariants: InvariantCheck[];
  goldenChecksums: GoldenChecksumResult[];
  permutationTrials: number;
}

export interface EraHeadlineStats {
  totalFranchisePairs: number;
  crossNationalPairs: number;
  franchiseDominatedCrossNational: number;
  franchiseDominatedPct: number;
  bothFormatsPairs: number;
  bothFormatsFranchiseDominated: number;
  bothFormatsFranchiseDominatedPct: number;
  bothT20Pairs: number;
  bothT20FranchiseDominated: number;
  bothT20FranchiseDominatedPct: number;
  maxEffectiveLeagues: number;
  topGlobalPairLabel: string;
  pairsWith12mFlip: number;
}

export interface OverviewPayload {
  audit: CorpusAuditReport;
  headlineStats: {
    allTime: EraHeadlineStats;
    recent: EraHeadlineStats;
  };
  crossoverAllTime: CrossoverScatterPoint[];
  crossoverRecent: CrossoverScatterPoint[];
  cooldownTimeline: CooldownYearPoint[];
  syndicateGroups: SyndicateGroupMetric[];
  conglomerateClashes: ConglomerateClashRow[];
  roleFlipSpotlights: RoleFlipSpotlight[];
  familiarityAllTime: FamiliaritySeries;
  familiarityRecent: FamiliaritySeries;
}

export interface PairSearchResultRow {
  batterId: string;
  bowlerId: string;
  batterName: string;
  bowlerName: string;
  batterCountry: string;
  bowlerCountry: string;
  isCrossNational: boolean;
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
  mcoRelation: "rival-mco" | "same-mco" | "mixed" | "independent";
  raxEb: number;
  waxEb: number;
  rawSr: number;
  percentileRank: number;
  firstDate: string;
  lastDate: string;
}

export interface PairSearchResponse {
  total: number;
  page: number;
  pageSize: number;
  rows: PairSearchResultRow[];
}

export interface MatchReceiptRow {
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
  dismissalKinds: string;
  expectedRuns: number | null;
  expectedWickets: number | null;
}

export interface PairDossierResponse {
  pair: PairSearchResultRow & {
    leagueBreakdown: {
      competition: CompetitionCode;
      isFranchise: boolean;
      balls: number;
      runs: number;
      dismissals: number;
      superOverBalls: number;
      matches: number;
    }[];
  };
  receipts: MatchReceiptRow[];
}

export interface CorpusStatusResponse {
  dbReady: boolean;
  rebuilding: boolean;
  stage: string;
  elapsedSec: number;
  lastError: string | null;
  pairsReady: number;
}

