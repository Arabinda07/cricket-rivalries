export type LeagueCode =
  | "IPL"
  | "CPL"
  | "SA20"
  | "ILT20"
  | "MLC"
  | "PSL"
  | "BBL"
  | "BPL"
  | "LPL"
  | "The Hundred";

export type EvidenceTier =
  | "exact-2021-2026"
  | "franchise-unpartitioned"
  | "ipl-anchor";

export type StructuralArchetype =
  | "syndicate-nomad"
  | "compact-cauldron"
  | "ipl-staple";

export interface LeagueMeta {
  code: LeagueCode;
  name: string;
  region: string;
  color: string;
  earliestDate: string;
  indexedMatches: number;
  totalMatches: number;
  missingMatches: number;
  coveragePct: number;
  activeDec2026?: boolean;
}

export interface LeagueBreakdownSegment {
  league: LeagueCode;
  /** Known ball count in this league (null when league participation is verified but ball count is omitted by aggregators, e.g. MLC) */
  balls: number | null;
  /** True if all documented balls in this league fall strictly inside 2021-2026 */
  strictlyInWindow: boolean;
  /** Optional verified team pairing note */
  teamsNote?: string;
}

export interface JerseyClash {
  league: LeagueCode;
  seasons: string;
  batterTeam: string;
  bowlerTeam: string;
  batterColor: string;
  bowlerColor: string;
  status: "verified-opponents" | "teammates-2026" | "needs-cricsheet-xi";
  note: string;
}

export interface RivalryRecord {
  id: string;
  batter: string;
  bowler: string;
  tier: EvidenceTier;
  tierLabel: string;
  archetype: StructuralArchetype;
  archetypeLabel: string;
  /** Exact verified 2021-2026 franchise balls (null if unpartitioned pre-2021) */
  exact2021To2026Balls: number | null;
  /** Minimum known balls strictly within 2021-2026 (for partial lower-bound indicators) */
  minConfirmedInWindowBalls: number | null;
  /** Documented franchise-only balls across the reported span */
  documentedBalls: number;
  /** Span string from audit table, e.g. "2020-2026" */
  documentedSpan: string;
  /** Headline volume display string preserving report caveats */
  volumeHeadline: string;
  /** Secondary all-format or cross-source volume note when relevant */
  crossSourceNote?: string;
  /** Verified distinct matches note */
  distinctMatchesLabel: string;
  /** Strike rate / runs / dismissals where verified in the report */
  scoringSummary?: string;
  /** Number of eligible franchise leagues represented */
  leaguesCount: number;
  /** Breakdown by league */
  leagues: LeagueBreakdownSegment[];
  /** Concise fan-friendly story line explaining why they keep meeting */
  storyHook: string;
  /** Optional 2026 teammate overlap plot twist */
  teammateTwist?: string;
  /** Concise evidence caveat */
  caveat: string;
  /** Optional detailed jersey swaps for spotlight & drawer */
  jerseyClashes?: JerseyClash[];
  /** Optional exact 2021-2026 yearly delivery counts (Tier 1 only) */
  yearlySeries?: { year: number; balls: number; note?: string }[];
}

export const LEAGUES_META: LeagueMeta[] = [
  {
    code: "IPL",
    name: "Indian Premier League",
    region: "India",
    color: "#1D4ED8",
    earliestDate: "April 2008",
    indexedMatches: 1243,
    totalMatches: 1243,
    missingMatches: 0,
    coveragePct: 100.0,
  },
  {
    code: "CPL",
    name: "Caribbean Premier League",
    region: "Caribbean",
    color: "#B91C1C",
    earliestDate: "July 2013",
    indexedMatches: 445,
    totalMatches: 454,
    missingMatches: 9,
    coveragePct: 98.02,
  },
  {
    code: "PSL",
    name: "Pakistan Super League",
    region: "Pakistan",
    color: "#0F6A43",
    earliestDate: "February 2016",
    indexedMatches: 357,
    totalMatches: 359,
    missingMatches: 2,
    coveragePct: 99.44,
  },
  {
    code: "ILT20",
    name: "International League T20",
    region: "UAE",
    color: "#B45309",
    earliestDate: "January 2023",
    indexedMatches: 164,
    totalMatches: 164,
    missingMatches: 0,
    coveragePct: 100.0,
    activeDec2026: true,
  },
  {
    code: "MLC",
    name: "Major League Cricket",
    region: "United States",
    color: "#334155",
    earliestDate: "July 2023",
    indexedMatches: 109,
    totalMatches: 109,
    missingMatches: 0,
    coveragePct: 100.0,
  },
  {
    code: "SA20",
    name: "SA20",
    region: "South Africa",
    color: "#C2410C",
    earliestDate: "January 2023",
    indexedMatches: 130,
    totalMatches: 130,
    missingMatches: 0,
    coveragePct: 100.0,
  },
  {
    code: "BBL",
    name: "Big Bash League",
    region: "Australia",
    color: "#0F766E",
    earliestDate: "December 2011",
    indexedMatches: 663,
    totalMatches: 679,
    missingMatches: 16,
    coveragePct: 97.64,
    activeDec2026: true,
  },
  {
    code: "BPL",
    name: "Bangladesh Premier League",
    region: "Bangladesh",
    color: "#7E22CE",
    earliestDate: "February 2012",
    indexedMatches: 469,
    totalMatches: 499,
    missingMatches: 30,
    coveragePct: 93.99,
  },
  {
    code: "LPL",
    name: "Lanka Premier League",
    region: "Sri Lanka",
    color: "#0369A1",
    earliestDate: "November 2020",
    indexedMatches: 143,
    totalMatches: 143,
    missingMatches: 0,
    coveragePct: 100.0,
  },
  {
    code: "The Hundred",
    name: "The Hundred (Men's)",
    region: "England & Wales",
    color: "#4338CA",
    earliestDate: "July 2021",
    indexedMatches: 201,
    totalMatches: 201,
    missingMatches: 0,
    coveragePct: 100.0,
  },
];

export const LEAGUE_BY_CODE: Record<LeagueCode, LeagueMeta> = LEAGUES_META.reduce(
  (acc, item) => {
    acc[item.code] = item;
    return acc;
  },
  {} as Record<LeagueCode, LeagueMeta>
);

export const RIVALRIES: RivalryRecord[] = [
  {
    id: "hope-hosein",
    batter: "Shai Hope",
    bowler: "Akeal Hosein",
    tier: "exact-2021-2026",
    tierLabel: "Exact 2021-2026",
    archetype: "syndicate-nomad",
    archetypeLabel: "Multi-league nomad",
    exact2021To2026Balls: 122,
    minConfirmedInWindowBalls: 122,
    documentedBalls: 125,
    documentedSpan: "2020-2026",
    volumeHeadline: "122 verified balls",
    distinctMatchesLabel: "Requires local Cricsheet count",
    scoringSummary: "111 runs, 3 dismissals, SR 91.0 (2021-2026)",
    leaguesCount: 3,
    leagues: [
      {
        league: "CPL",
        balls: 97,
        strictlyInWindow: false,
        teamsNote: "Guyana Amazon Warriors vs. Trinbago Knight Riders (2025 verified)",
      },
      {
        league: "ILT20",
        balls: 22,
        strictlyInWindow: true,
        teamsNote: "22 balls, 18 runs, 0 dismissals (Hope with Dubai Capitals in 2025)",
      },
      {
        league: "PSL",
        balls: 6,
        strictlyInWindow: true,
        teamsNote: "6 balls, 4 runs, 0 dismissals (Hosein with Quetta Gladiators in 2025)",
      },
    ],
    storyHook:
      "The highest verified 2021-2026 franchise duel on record, peaking with 49 deliveries in 2025 alone across Caribbean, UAE, and Pakistan circuits.",
    caveat:
      "Derived by subtracting 3 balls (1 run, 1 wicket) from 2020 out of their 125-ball franchise career total; distinct match count needs raw Cricsheet parsing.",
    yearlySeries: [
      { year: 2021, balls: 7 },
      { year: 2022, balls: 11 },
      { year: 2023, balls: 27 },
      { year: 2024, balls: 14 },
      { year: 2025, balls: 49, note: "Peak year across CPL, ILT20, and PSL" },
      { year: 2026, balls: 14 },
    ],
    jerseyClashes: [
      {
        league: "CPL",
        seasons: "2025 verified (2021-2024, 2026 pending XI parse)",
        batterTeam: "Guyana Amazon Warriors",
        bowlerTeam: "Trinbago Knight Riders",
        batterColor: "#15803D",
        bowlerColor: "#B91C1C",
        status: "verified-opponents",
        note: "97 of their 125 franchise balls come from CPL battles.",
      },
      {
        league: "ILT20",
        seasons: "2025",
        batterTeam: "Dubai Capitals",
        bowlerTeam: "Opposing ILT20 XI",
        batterColor: "#1D4ED8",
        bowlerColor: "#64748B",
        status: "needs-cricsheet-xi",
        note: "Hope scored 527 runs in 12 ILT20 2025 matches; Hosein's opposing franchise needs raw scorecard confirmation.",
      },
      {
        league: "PSL",
        seasons: "2023-2025",
        batterTeam: "Opposing PSL XI",
        bowlerTeam: "Quetta Gladiators",
        batterColor: "#64748B",
        bowlerColor: "#6D28D9",
        status: "needs-cricsheet-xi",
        note: "6 balls, 4 runs, 0 dismissals across PSL meetings.",
      },
    ],
  },
  {
    id: "pooran-narine",
    batter: "Nicholas Pooran",
    bowler: "Sunil Narine",
    tier: "exact-2021-2026",
    tierLabel: "Exact 2021-2026 (partial)",
    archetype: "syndicate-nomad",
    archetypeLabel: "Syndicate proxy war",
    exact2021To2026Balls: 67,
    minConfirmedInWindowBalls: 67,
    documentedBalls: 119,
    documentedSpan: "2013-2026",
    volumeHeadline: "67+ indexed balls (168 all-T20)",
    crossSourceNote:
      "India Today (April 27, 2026) tracks 168 all-T20 balls and 207 runs (SR 123.2) plus 8 Super Over balls; CricketStudio logs 49 IPL balls across 14 matches.",
    distinctMatchesLabel: "14 verified in IPL (2019-2026); multi-league unverified",
    scoringSummary: "75 runs, 1 dismissal, SR 111.9 (CricketViz 2021-2026); 207 runs, SR 123.2 (all-T20)",
    leaguesCount: 5,
    leagues: [
      {
        league: "IPL",
        balls: 42,
        strictlyInWindow: false,
        teamsNote: "42 CricketViz / 49 CricketStudio across 14 matches; LSG vs. KKR in 2026",
      },
      {
        league: "CPL",
        balls: 38,
        strictlyInWindow: false,
        teamsNote: "Opponents through 2021 (including Super Over); teammates at TKR in CPL 2026",
      },
      {
        league: "ILT20",
        balls: 26,
        strictlyInWindow: true,
        teamsNote: "MI Emirates vs. Abu Dhabi Knight Riders (including Nov 2026 clashes)",
      },
      {
        league: "BPL",
        balls: 13,
        strictlyInWindow: false,
        teamsNote: "13 CricketViz balls; exact seasons require Cricsheet extraction",
      },
      {
        league: "MLC",
        balls: null,
        strictlyInWindow: true,
        teamsNote: "MI New York vs. Los Angeles Knight Riders (2024-2026; omitted from CricketViz)",
      },
    ],
    storyHook:
      "The ultimate corporate franchise loop: Mumbai Indians sister teams repeatedly pit Pooran against Knight Riders franchises from Kolkata to Abu Dhabi to New York.",
    teammateTwist:
      "Plot twist in September 2026: after facing off in IPL, MLC, and ILT20, Pooran and Narine teamed up for Trinbago Knight Riders in CPL 2026.",
    caveat:
      "CricketViz's 67-ball 2021-2026 tally omits MLC (2024-2026), Super Overs (CPL 2021 and IPL 2026), and late-November 2026 ILT20 matches.",
    yearlySeries: [
      { year: 2021, balls: 8, note: "Plus 2 CPL Super Over balls" },
      { year: 2022, balls: 4 },
      { year: 2023, balls: 14 },
      { year: 2024, balls: 18, note: "Excludes MLC MINY vs. LAKR" },
      { year: 2025, balls: 18, note: "Excludes MLC MINY vs. LAKR" },
      { year: 2026, balls: 5, note: "Excludes MLC, late ILT20, and IPL Super Over" },
    ],
    jerseyClashes: [
      {
        league: "IPL",
        seasons: "2026 verified (2019-2025: 14 matches total)",
        batterTeam: "Lucknow Super Giants",
        bowlerTeam: "Kolkata Knight Riders",
        batterColor: "#0284C7",
        bowlerColor: "#581C87",
        status: "verified-opponents",
        note: "Met on April 9 and April 26, 2026, when Narine bowled Pooran first ball in the Super Over.",
      },
      {
        league: "MLC",
        seasons: "2024-2026",
        batterTeam: "MI New York",
        bowlerTeam: "Los Angeles Knight Riders",
        batterColor: "#1D4ED8",
        bowlerColor: "#6B21A8",
        status: "verified-opponents",
        note: "Verified head-to-head on July 21, 2024 and June 30, 2026; entirely missing from CricketViz.",
      },
      {
        league: "ILT20",
        seasons: "2023-2026",
        batterTeam: "MI Emirates",
        bowlerTeam: "Abu Dhabi Knight Riders",
        batterColor: "#1E40AF",
        bowlerColor: "#4C1D95",
        status: "verified-opponents",
        note: "Pooran captained MI Emirates against Narine's ADKR on Nov 26 and Nov 30, 2026.",
      },
      {
        league: "CPL",
        seasons: "2026 teammate flip",
        batterTeam: "Trinbago Knight Riders",
        bowlerTeam: "Trinbago Knight Riders",
        batterColor: "#B91C1C",
        bowlerColor: "#B91C1C",
        status: "teammates-2026",
        note: "Shared the TKR dressing room in CPL 2026 (verified Sept 6 vs. Barbados), pausing their CPL feud.",
      },
    ],
  },
  {
    id: "babar-shadab",
    batter: "Babar Azam",
    bowler: "Shadab Khan",
    tier: "exact-2021-2026",
    tierLabel: "Exact 2021-2026",
    archetype: "compact-cauldron",
    archetypeLabel: "PSL anchor + overseas",
    exact2021To2026Balls: 69,
    minConfirmedInWindowBalls: 69,
    documentedBalls: 125,
    documentedSpan: "2017-2026",
    volumeHeadline: "69 verified balls",
    crossSourceNote:
      "AdvanceCricket logs 112 career balls across BBL, PSL, and DT20 with 1 dismissal, versus CricketViz's 125 franchise balls.",
    distinctMatchesLabel: "Requires local Cricsheet count",
    scoringSummary: "95 runs, 1 dismissal, SR 137.7 (2021-2026)",
    leaguesCount: 3,
    leagues: [
      {
        league: "PSL",
        balls: 118,
        strictlyInWindow: false,
        teamsNote: "Accounts for 94.4% of their documented franchise clashes",
      },
      {
        league: "BBL",
        balls: 6,
        strictlyInWindow: true,
        teamsNote: "6 balls in Australia (CricMind lists Babar with Sydney Sixers)",
      },
      {
        league: "CPL",
        balls: 1,
        strictlyInWindow: false,
        teamsNote: "Single cameo delivery in the Caribbean",
      },
    ],
    storyHook:
      "Pakistan teammates who spend every spring testing each other in the six-team PSL before briefly crossing paths in Australia and the Caribbean.",
    teammateTwist:
      "Teammate convergence in ILT20 2026: both signed for Desert Vipers, taking UAE rematches off the board.",
    caveat:
      "Exact 2021-2026 total strips 56 pre-2021 deliveries (12 in 2017, 25 in 2018, 19 in 2019); exact PSL team-season XIs require Cricsheet parse.",
    yearlySeries: [
      { year: 2021, balls: 14 },
      { year: 2022, balls: 0, note: "Zero documented franchise deliveries" },
      { year: 2023, balls: 22 },
      { year: 2024, balls: 18 },
      { year: 2025, balls: 6 },
      { year: 2026, balls: 9, note: "Desert Vipers teammates in ILT20 2026" },
    ],
    jerseyClashes: [
      {
        league: "PSL",
        seasons: "2017-2026",
        batterTeam: "Karachi / Peshawar (PSL)",
        bowlerTeam: "Islamabad United",
        batterColor: "#0F6A43",
        bowlerColor: "#DC2626",
        status: "needs-cricsheet-xi",
        note: "118 of their 125 documented balls occurred in PSL fixtures.",
      },
      {
        league: "BBL",
        seasons: "BBL stint",
        batterTeam: "Sydney Sixers",
        bowlerTeam: "Opposing BBL XI",
        batterColor: "#DB2777",
        bowlerColor: "#0F766E",
        status: "needs-cricsheet-xi",
        note: "6 franchise balls documented in Australia.",
      },
      {
        league: "ILT20",
        seasons: "2026 teammate flip",
        batterTeam: "Desert Vipers",
        bowlerTeam: "Desert Vipers",
        batterColor: "#111315",
        bowlerColor: "#111315",
        status: "teammates-2026",
        note: "Played together for Desert Vipers in ILT20 2026, capping extra head-to-head volume.",
      },
    ],
  },
  {
    id: "rizwan-shaheen",
    batter: "Mohammad Rizwan",
    bowler: "Shaheen Shah Afridi",
    tier: "franchise-unpartitioned",
    tierLabel: "Franchise span (pre-2021 incl.)",
    archetype: "compact-cauldron",
    archetypeLabel: "Six-team cauldron",
    exact2021To2026Balls: null,
    minConfirmedInWindowBalls: null,
    documentedBalls: 111,
    documentedSpan: "2019-2026",
    volumeHeadline: "111 balls (2019-2026)",
    distinctMatchesLabel: "Requires local Cricsheet count",
    leaguesCount: 1,
    leagues: [{ league: "PSL", balls: 111, strictlyInWindow: false }],
    storyHook:
      "The marquee powerplay clash of the compact six-team PSL: double round-robins plus repeated playoff meetings stack volume fast.",
    caveat:
      "100% franchise-eligible, but 2019-2020 deliveries must be stripped locally via Cricsheet to isolate the exact 2021-2026 count.",
  },
  {
    id: "pollard-narine",
    batter: "Kieron Pollard",
    bowler: "Sunil Narine",
    tier: "franchise-unpartitioned",
    tierLabel: "Franchise span (pre-2021 incl.)",
    archetype: "syndicate-nomad",
    archetypeLabel: "Syndicate proxy war",
    exact2021To2026Balls: null,
    minConfirmedInWindowBalls: 24,
    documentedBalls: 94,
    documentedSpan: "2013-2025",
    volumeHeadline: "94+ balls (2013-2025)",
    distinctMatchesLabel: "Requires local Cricsheet count",
    leaguesCount: 5,
    leagues: [
      { league: "IPL", balls: 37, strictlyInWindow: false },
      { league: "CPL", balls: 24, strictlyInWindow: false },
      { league: "ILT20", balls: 24, strictlyInWindow: true, teamsNote: "Strictly 2023-2026" },
      { league: "PSL", balls: 9, strictlyInWindow: false, teamsNote: "Combined PSL/BBL total in CricketViz" },
      { league: "MLC", balls: null, strictlyInWindow: true, teamsNote: "MI New York vs. LA Knight Riders (omitted by CricketViz)" },
    ],
    storyHook:
      "The original Trinidadian globe-trotter feud: Pollard's Mumbai-owned clubs facing Narine's Knight Riders across five leagues.",
    caveat:
      "At least 24 balls fall strictly in ILT20 (2023-2026); CricketViz omits MLC clashes and includes pre-2021 IPL and CPL deliveries.",
  },
  {
    id: "rizwan-rauf",
    batter: "Mohammad Rizwan",
    bowler: "Haris Rauf",
    tier: "franchise-unpartitioned",
    tierLabel: "Franchise span (pre-2021 incl.)",
    archetype: "compact-cauldron",
    archetypeLabel: "Six-team cauldron",
    exact2021To2026Balls: null,
    minConfirmedInWindowBalls: null,
    documentedBalls: 87,
    documentedSpan: "2019-2026",
    volumeHeadline: "87 balls (2019-2026)",
    distinctMatchesLabel: "Requires local Cricsheet count",
    leaguesCount: 2,
    leagues: [
      { league: "PSL", balls: 80, strictlyInWindow: false },
      { league: "BBL", balls: 7, strictlyInWindow: false },
    ],
    storyHook:
      "A familiar PSL death-overs battle that even followed both Pakistan stars overseas into Australia's Big Bash League.",
    caveat:
      "100% franchise-eligible; 2019-2020 deliveries must be removed via Cricsheet date filtering.",
  },
  {
    id: "rizwan-imad",
    batter: "Mohammad Rizwan",
    bowler: "Imad Wasim",
    tier: "franchise-unpartitioned",
    tierLabel: "Franchise span (pre-2021 incl.)",
    archetype: "compact-cauldron",
    archetypeLabel: "Six-team cauldron",
    exact2021To2026Balls: null,
    minConfirmedInWindowBalls: null,
    documentedBalls: 86,
    documentedSpan: "2016-2026",
    volumeHeadline: "86 balls (2016-2026)",
    distinctMatchesLabel: "Requires local Cricsheet count",
    leaguesCount: 1,
    leagues: [{ league: "PSL", balls: 86, strictlyInWindow: false }],
    storyHook:
      "A decade-long PSL middle-overs chess match forged by six teams playing each other twice every spring.",
    caveat:
      "100% franchise-eligible; spans 2016-2026 and requires Cricsheet filtering to isolate 2021-2026.",
  },
  {
    id: "babar-shaheen",
    batter: "Babar Azam",
    bowler: "Shaheen Shah Afridi",
    tier: "franchise-unpartitioned",
    tierLabel: "Franchise span (pre-2021 incl.)",
    archetype: "compact-cauldron",
    archetypeLabel: "Six-team cauldron",
    exact2021To2026Balls: null,
    minConfirmedInWindowBalls: null,
    documentedBalls: 83,
    documentedSpan: "2018-2026",
    volumeHeadline: "83 balls (2018-2026)",
    distinctMatchesLabel: "Requires local Cricsheet count",
    leaguesCount: 1,
    leagues: [{ league: "PSL", balls: 83, strictlyInWindow: false }],
    storyHook:
      "Pakistan's premier batting anchor versus its spearhead quick, replayed relentlessly in PSL prime time.",
    caveat:
      "100% franchise-eligible; includes 2018-2020 pre-window deliveries.",
  },
  {
    id: "pooran-chase",
    batter: "Nicholas Pooran",
    bowler: "Roston Chase",
    tier: "franchise-unpartitioned",
    tierLabel: "Franchise span (2020 incl.)",
    archetype: "compact-cauldron",
    archetypeLabel: "Six-team cauldron",
    exact2021To2026Balls: null,
    minConfirmedInWindowBalls: null,
    documentedBalls: 76,
    documentedSpan: "2020-2026",
    volumeHeadline: "76 balls (2020-2026)",
    distinctMatchesLabel: "Requires local Cricsheet count",
    scoringSummary: "8 dismissals at 8.88 average",
    leaguesCount: 1,
    leagues: [{ league: "CPL", balls: 76, strictlyInWindow: false }],
    storyHook:
      "A lopsided six-team CPL trap: Chase's off-spin has dismissed Pooran 8 times at an average of just 8.88.",
    caveat:
      "Only the 2020 CPL season sits outside the 2021-2026 cutoff, making this a strong Tier 1 contender once date-sliced.",
  },
  {
    id: "klaasen-narine",
    batter: "Heinrich Klaasen",
    bowler: "Sunil Narine",
    tier: "franchise-unpartitioned",
    tierLabel: "Franchise span (pre-2021 incl.)",
    archetype: "syndicate-nomad",
    archetypeLabel: "Multi-league nomad",
    exact2021To2026Balls: null,
    minConfirmedInWindowBalls: 19,
    documentedBalls: 73,
    documentedSpan: "2018-2026",
    volumeHeadline: "73 balls (2018-2026)",
    distinctMatchesLabel: "Requires local Cricsheet count",
    scoringSummary: "0 dismissals across 73 documented balls",
    leaguesCount: 2,
    leagues: [
      { league: "IPL", balls: 54, strictlyInWindow: false },
      { league: "ILT20", balls: 19, strictlyInWindow: true, teamsNote: "Strictly 2023-2026" },
    ],
    storyHook:
      "Spin's ultimate stress test: Klaasen has survived 73 documented balls against Narine across IPL and ILT20 without falling once.",
    caveat:
      "All 19 ILT20 deliveries are strictly 2023-2026; IPL portion includes pre-2021 meetings.",
  },
  {
    id: "pooran-rashid",
    batter: "Nicholas Pooran",
    bowler: "Rashid Khan",
    tier: "franchise-unpartitioned",
    tierLabel: "Franchise span (pre-2021 incl.)",
    archetype: "syndicate-nomad",
    archetypeLabel: "Multi-league nomad",
    exact2021To2026Balls: null,
    minConfirmedInWindowBalls: 12,
    documentedBalls: 73,
    documentedSpan: "2016-2026",
    volumeHeadline: "73 balls (2016-2026)",
    crossSourceNote: "64 IPL balls documented separately; at least 12 balls came in IPL 2026 alone.",
    distinctMatchesLabel: "Requires local Cricsheet count",
    leaguesCount: 3,
    leagues: [
      { league: "IPL", balls: 64, strictlyInWindow: false, teamsNote: "64 IPL balls documented separately; at least 12 in IPL 2026" },
      { league: "CPL", balls: null, strictlyInWindow: false, teamsNote: "Part of remaining non-IPL CricketViz tally" },
      { league: "BPL", balls: null, strictlyInWindow: false, teamsNote: "Part of remaining non-IPL CricketViz tally" },
    ],
    storyHook:
      "Left-handed power against wrist-spin control across IPL, CPL, and BPL, before the UAE franchise circuit put them on the same side.",
    teammateTwist:
      "Teammates at MI Emirates in ILT20 2026, preventing an extra wave of head-to-head deliveries in the UAE.",
    caveat:
      "Includes pre-2021 deliveries across IPL, CPL, and BPL; at least 12 balls occurred in IPL 2026.",
  },
  {
    id: "dekock-rabada",
    batter: "Quinton de Kock",
    bowler: "Kagiso Rabada",
    tier: "franchise-unpartitioned",
    tierLabel: "Franchise span (pre-2021 incl.)",
    archetype: "syndicate-nomad",
    archetypeLabel: "Multi-league nomad",
    exact2021To2026Balls: null,
    minConfirmedInWindowBalls: null,
    documentedBalls: 70,
    documentedSpan: "2019-2026",
    volumeHeadline: "70 balls (2019-2026)",
    distinctMatchesLabel: "Requires local Cricsheet count",
    leaguesCount: 2,
    leagues: [
      { league: "IPL", balls: null, strictlyInWindow: false, teamsNote: "Combined 70 balls across IPL and SA20 (includes pre-2021 IPL)" },
      { league: "SA20", balls: null, strictlyInWindow: true, teamsNote: "SA20 portion sits strictly in 2023-2026" },
    ],
    storyHook:
      "Two South African international teammates who rarely face each other in bilateral cricket, yet duel repeatedly in India and SA20.",
    caveat:
      "All SA20 deliveries sit strictly inside 2023-2026; exact IPL/SA20 split and pre-2021 IPL cut require Cricsheet extraction.",
  },
  {
    id: "pooran-joseph",
    batter: "Nicholas Pooran",
    bowler: "Alzarri Joseph",
    tier: "franchise-unpartitioned",
    tierLabel: "Franchise span (pre-2021 incl.)",
    archetype: "syndicate-nomad",
    archetypeLabel: "Multi-league nomad",
    exact2021To2026Balls: null,
    minConfirmedInWindowBalls: 23,
    documentedBalls: 64,
    documentedSpan: "2018-2026",
    volumeHeadline: "64 balls (2018-2026)",
    distinctMatchesLabel: "Requires local Cricsheet count",
    leaguesCount: 3,
    leagues: [
      { league: "CPL", balls: 38, strictlyInWindow: false },
      { league: "ILT20", balls: 23, strictlyInWindow: true, teamsNote: "Strictly 2023-2026" },
      { league: "IPL", balls: 3, strictlyInWindow: true },
    ],
    storyHook:
      "West Indies colleagues whose CPL skirmishes migrated seamlessly to the UAE's ILT20 and IPL.",
    caveat:
      "All 23 ILT20 balls are strictly 2023-2026; CPL tally includes pre-2021 meetings.",
  },
  {
    id: "pooran-raza",
    batter: "Nicholas Pooran",
    bowler: "Sikandar Raza",
    tier: "franchise-unpartitioned",
    tierLabel: "ILT20 floor confirmed",
    archetype: "syndicate-nomad",
    archetypeLabel: "Multi-league nomad",
    exact2021To2026Balls: null,
    minConfirmedInWindowBalls: 60,
    documentedBalls: 60,
    documentedSpan: "2023-2026+",
    volumeHeadline: "60+ balls (ILT20 alone)",
    crossSourceNote:
      "94-ball all-format career total includes 16 ODI balls and T20I balls that are excluded from franchise counts.",
    distinctMatchesLabel: "Requires local Cricsheet count",
    leaguesCount: 3,
    leagues: [
      { league: "ILT20", balls: 60, strictlyInWindow: true, teamsNote: "60 balls strictly within 2023-2026" },
      { league: "SA20", balls: null, strictlyInWindow: true, teamsNote: "Additional franchise meetings" },
      { league: "BPL", balls: null, strictlyInWindow: false, teamsNote: "Additional franchise meetings" },
    ],
    storyHook:
      "An ILT20 fixture staple: 60 confirmed deliveries in the UAE alone since 2023, plus clashes in SA20 and BPL.",
    caveat:
      "At least 60 balls are verified in 2023-2026 ILT20; public career pages mix in 16 ODI and T20I deliveries.",
  },
  {
    id: "rohit-narine",
    batter: "Rohit Sharma",
    bowler: "Sunil Narine",
    tier: "ipl-anchor",
    tierLabel: "Single-league IPL anchor",
    archetype: "ipl-staple",
    archetypeLabel: "IPL classic",
    exact2021To2026Balls: null,
    minConfirmedInWindowBalls: null,
    documentedBalls: 137,
    documentedSpan: "2011-2026",
    volumeHeadline: "137 IPL balls (2011-2026)",
    crossSourceNote:
      "Public all-format pages show 249 balls, but 112 of those are international (77 ODI + 35 T20I) and excluded here.",
    distinctMatchesLabel: "Requires local Cricsheet count",
    leaguesCount: 1,
    leagues: [{ league: "IPL", balls: 137, strictlyInWindow: false }],
    storyHook:
      "The textbook case for format filtering: Mumbai vs. Kolkata spans 137 IPL balls over 16 seasons, while public career totals nearly double it with internationals.",
    caveat:
      "Spans 2011-2026 with heavy pre-2021 volume; requires Cricsheet date cut to measure 2021-2026 alone.",
  },
  {
    id: "rahul-bumrah",
    batter: "KL Rahul",
    bowler: "Jasprit Bumrah",
    tier: "ipl-anchor",
    tierLabel: "Single-league IPL anchor",
    archetype: "ipl-staple",
    archetypeLabel: "IPL classic",
    exact2021To2026Balls: null,
    minConfirmedInWindowBalls: null,
    documentedBalls: 118,
    documentedSpan: "2014-2025",
    volumeHeadline: "118 IPL balls (2014-2025)",
    distinctMatchesLabel: "Requires local Cricsheet count",
    leaguesCount: 1,
    leagues: [{ league: "IPL", balls: 118, strictlyInWindow: false }],
    storyHook:
      "Two India mainstays who never meet in bilateral internationals, turning IPL clashes into their sole competitive arena.",
    caveat:
      "Heavy pre-2021 volume across 2014-2020; requires local Cricsheet date slicing.",
  },
  {
    id: "kohli-bumrah",
    batter: "Virat Kohli",
    bowler: "Jasprit Bumrah",
    tier: "ipl-anchor",
    tierLabel: "Single-league IPL anchor",
    archetype: "ipl-staple",
    archetypeLabel: "IPL classic",
    exact2021To2026Balls: null,
    minConfirmedInWindowBalls: null,
    documentedBalls: 108,
    documentedSpan: "2013-2026",
    volumeHeadline: "108 IPL balls (2013-2026)",
    distinctMatchesLabel: "Requires local Cricsheet count",
    leaguesCount: 1,
    leagues: [{ league: "IPL", balls: 108, strictlyInWindow: false }],
    storyHook:
      "Box-office IPL theater created purely by franchising: India's batting icon facing India's best quick every spring.",
    caveat:
      "Spans 2013-2026 with heavy pre-2021 volume; requires local Cricsheet date slicing.",
  },
  {
    id: "kohli-rashid",
    batter: "Virat Kohli",
    bowler: "Rashid Khan",
    tier: "ipl-anchor",
    tierLabel: "Single-league IPL anchor",
    archetype: "ipl-staple",
    archetypeLabel: "IPL classic",
    exact2021To2026Balls: null,
    minConfirmedInWindowBalls: 21,
    documentedBalls: 90,
    documentedSpan: "2018-2026",
    volumeHeadline: "90 IPL balls (2018-2026)",
    distinctMatchesLabel: "Requires local Cricsheet count",
    leaguesCount: 1,
    leagues: [
      {
        league: "IPL",
        balls: 90,
        strictlyInWindow: false,
        teamsNote: "21 balls in IPL 2026 alone (RCB vs. GT league stage, Qualifier 1, and Final)",
      },
    ],
    storyHook:
      "Shows how playoff rematches spike volume: RCB vs. Gujarat Titans met three times in IPL 2026, adding 21 balls in one edition.",
    caveat:
      "Includes 2018-2020 IPL deliveries; 21 balls are explicitly confirmed in IPL 2026 alone.",
  },
];

export const TIER1_SPOTLIGHT_IDS = ["hope-hosein", "pooran-narine", "babar-shadab"] as const;

export const FLOW_FEATURED_IDS = [
  "pooran-narine",
  "hope-hosein",
  "pollard-narine",
  "babar-shadab",
  "pooran-rashid",
  "pooran-joseph",
  "klaasen-narine",
  "dekock-rabada",
] as const;

export const DATA_BARRIERS = [
  {
    title: "No single 10-league date-filtered leaderboard",
    detail:
      "No public analytics portal publishes a global head-to-head ranking restricted exclusively to the 10 eligible franchise leagues between January 1, 2021 and December 31, 2026.",
  },
  {
    title: "Missing leagues and Super Overs",
    detail:
      "Cricsheet-based portals like CricketViz omit Major League Cricket (MLC) and distinct match counts, undercounting Pooran vs. Narine relative to the 168-ball all-T20 record.",
  },
  {
    title: "Format and pre-2021 mixing",
    detail:
      "Public head-to-head pages combine ODIs, T20Is, or domestic T20 Blast matches with franchise numbers (for example, 112 of Rohit vs. Narine's 249 balls are internationals).",
  },
  {
    title: "Two 2026 leagues are still in progress",
    detail:
      "As of December 15, 2026, the ILT20 2026 playoffs (December 16-20) and BBL 2026-27 (running through January 26, 2027) are still adding deliveries.",
  },
];

export const CRICSHEET_TOTALS = {
  indexedMatches: 3924,
  totalMatches: 3981,
  missingMatches: 57,
  coveragePct: 98.57,
  fullCoverageLeaguesCount: 6,
};
