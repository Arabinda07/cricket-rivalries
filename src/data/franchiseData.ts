export type EraMode = "2008-2026" | "2021-2026";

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
  | "The Hundred"
  | "CLT20"
  | "MSL"
  | "GT20";

export type EvidenceTier =
  | "exact-2021-2026"
  | "franchise-unpartitioned"
  | "ipl-anchor"
  | "historical-verified";

export type StructuralArchetype =
  | "syndicate-nomad"
  | "early-globetrotter"
  | "compact-cauldron"
  | "ipl-lifer";

export interface LeagueMeta {
  code: LeagueCode;
  name: string;
  region: string;
  color: string;
  earliestDate: string;
  spanNote: string;
  indexedMatches: number;
  totalMatches: number;
  missingMatches: number;
  coveragePct: number;
  activeDec2026?: boolean;
  isHistoricalOrSecondary?: boolean;
}

export interface LeagueBreakdownSegment {
  league: LeagueCode;
  balls: number | null;
  strictlyInWindow: boolean;
  teamsNote?: string;
}

export interface JerseyClash {
  league: LeagueCode;
  seasons: string;
  batterTeam: string;
  bowlerTeam: string;
  batterColor: string;
  bowlerColor: string;
  status: "verified-opponents" | "teammates-2026" | "former-teammates" | "needs-cricsheet-xi";
  note: string;
}

export interface RivalryRecord {
  id: string;
  batter: string;
  bowler: string;
  eraScope: "both" | "all-time-only";
  tier: EvidenceTier;
  tierLabel: string;
  archetype: StructuralArchetype;
  archetypeLabel: string;
  exact2021To2026Balls: number | null;
  minConfirmedInWindowBalls: number | null;
  /** Documented franchise ball count (0 when only dismissal record is publicly verified, e.g. Gayle vs. Bravo) */
  documentedBalls: number;
  /** True when aggregate ball count is not published in audited public portals */
  unverifiedBallVolume?: boolean;
  documentedSpan: string;
  volumeHeadline: string;
  crossSourceNote?: string;
  distinctMatchesLabel: string;
  scoringSummary?: string;
  /** Optional structured scoring metrics for the 2008-2026 Pioneers vs. Lifers spotlight */
  metrics?: {
    runsLabel: string;
    dismissalsLabel: string;
    strikeRateLabel: string;
    strikeRateValue?: number;
    dotBallPctLabel?: string;
  };
  leaguesCount: number;
  leagues: LeagueBreakdownSegment[];
  storyHook: string;
  teammateTwist?: string;
  caveat: string;
  jerseyClashes?: JerseyClash[];
  yearlySeries?: { year: number; balls: number; note?: string }[];
}

export interface ExplosionYearPoint {
  year: number;
  activeCount: number;
  wave: "Wave 1: IPL & CLT20" | "Wave 2: Global Expansion" | "Wave 3: Multi-Club Boom";
  activeLeagues: LeagueCode[];
  launched: LeagueCode[];
  retired: LeagueCode[];
  headline: string;
  detail: string;
}

export const LEAGUES_META: LeagueMeta[] = [
  {
    code: "IPL",
    name: "Indian Premier League",
    region: "India",
    color: "#1D4ED8",
    earliestDate: "April 2008",
    spanNote: "2008-present",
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
    spanNote: "2013-present",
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
    spanNote: "2016-present",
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
    spanNote: "2023-present",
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
    spanNote: "2023-present",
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
    spanNote: "2023-present",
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
    spanNote: "2011-present",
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
    spanNote: "2012-present",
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
    spanNote: "2020-present",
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
    spanNote: "2021-present",
    indexedMatches: 201,
    totalMatches: 201,
    missingMatches: 0,
    coveragePct: 100.0,
  },
  {
    code: "CLT20",
    name: "Champions League Twenty20",
    region: "India & South Africa",
    color: "#854D0E",
    earliestDate: "October 2009",
    spanNote: "2009-2014 (6 editions)",
    indexedMatches: 0,
    totalMatches: 126,
    missingMatches: 126,
    coveragePct: 0.0,
    isHistoricalOrSecondary: true,
  },
  {
    code: "MSL",
    name: "Mzansi Super League",
    region: "South Africa",
    color: "#0E7490",
    earliestDate: "November 2018",
    spanNote: "2018-2019 (2 editions)",
    indexedMatches: 56,
    totalMatches: 56,
    missingMatches: 0,
    coveragePct: 100.0,
    isHistoricalOrSecondary: true,
  },
  {
    code: "GT20",
    name: "Global T20 Canada",
    region: "Canada",
    color: "#9F1239",
    earliestDate: "June 2018",
    spanNote: "2018-19, 2023-24 (4 editions)",
    indexedMatches: 0,
    totalMatches: 94,
    missingMatches: 94,
    coveragePct: 0.0,
    isHistoricalOrSecondary: true,
  },
];

export const LEAGUE_BY_CODE: Record<LeagueCode, LeagueMeta> = LEAGUES_META.reduce(
  (acc, item) => {
    acc[item.code] = item;
    return acc;
  },
  {} as Record<LeagueCode, LeagueMeta>
);

export const FRANCHISE_EXPLOSION_TIMELINE: ExplosionYearPoint[] = [
  {
    year: 2008,
    activeCount: 1,
    wave: "Wave 1: IPL & CLT20",
    activeLeagues: ["IPL"],
    launched: ["IPL"],
    retired: [],
    headline: "IPL invents modern franchise cricket",
    detail:
      "The inaugural IPL season creates India-vs-India matchups between national teammates who never oppose each other in bilateral cricket.",
  },
  {
    year: 2009,
    activeCount: 2,
    wave: "Wave 1: IPL & CLT20",
    activeLeagues: ["IPL", "CLT20"],
    launched: ["CLT20"],
    retired: [],
    headline: "CLT20 sparks the global transfer race",
    detail:
      "Kieron Pollard's 54 off 18 for Trinidad & Tobago in the inaugural CLT20 triggers a bidding war and lands him with Mumbai Indians for IPL 2010.",
  },
  {
    year: 2010,
    activeCount: 2,
    wave: "Wave 1: IPL & CLT20",
    activeLeagues: ["IPL", "CLT20"],
    launched: [],
    retired: [],
    headline: "First cross-league jersey dilemmas",
    detail:
      "Players qualified for both home domestic clubs and IPL franchises begin choosing their IPL squads in CLT20, previewing modern club loyalty.",
  },
  {
    year: 2011,
    activeCount: 3,
    wave: "Wave 1: IPL & CLT20",
    activeLeagues: ["IPL", "CLT20", "BBL"],
    launched: ["BBL"],
    retired: [],
    headline: "Big Bash League opens Australia's city franchises",
    detail:
      "BBL debuts in December 2011 as Mumbai Indians win the 2011 CLT20 title with Pollard and Malinga leading the charge.",
  },
  {
    year: 2012,
    activeCount: 4,
    wave: "Wave 1: IPL & CLT20",
    activeLeagues: ["IPL", "CLT20", "BBL", "BPL"],
    launched: ["BPL"],
    retired: [],
    headline: "BPL launches and Sunil Narine arrives",
    detail:
      "Bangladesh Premier League debuts in February 2012; Sunil Narine joins Kolkata Knight Riders and begins his 15-year run against Kohli, Rohit, Warner, and Gayle.",
  },
  {
    year: 2013,
    activeCount: 5,
    wave: "Wave 2: Global Expansion",
    activeLeagues: ["IPL", "CLT20", "BBL", "BPL", "CPL"],
    launched: ["CPL"],
    retired: [],
    headline: "CPL creates the early Caribbean-India corridor",
    detail:
      "Caribbean Premier League launches in July 2013, allowing Gayle, Pollard, Bravo, and Narine to stack hundreds of franchise balls across continents.",
  },
  {
    year: 2014,
    activeCount: 5,
    wave: "Wave 2: Global Expansion",
    activeLeagues: ["IPL", "CLT20", "BBL", "BPL", "CPL"],
    launched: [],
    retired: ["CLT20"],
    headline: "Final edition of Champions League T20",
    detail:
      "After six editions and roughly 126 matches across India and South Africa, governing boards discontinue CLT20.",
  },
  {
    year: 2015,
    activeCount: 4,
    wave: "Wave 2: Global Expansion",
    activeLeagues: ["IPL", "BBL", "BPL", "CPL"],
    launched: [],
    retired: [],
    headline: "Standalone national leagues mature",
    detail:
      "With CLT20 gone, overseas T20 specialists pivot toward playing three or four separate national franchise leagues every year.",
  },
  {
    year: 2016,
    activeCount: 5,
    wave: "Wave 2: Global Expansion",
    activeLeagues: ["IPL", "BBL", "BPL", "CPL", "PSL"],
    launched: ["PSL"],
    retired: [],
    headline: "PSL creates a six-team rematch cauldron",
    detail:
      "Pakistan Super League launches in February 2016, locking Pakistan stars like Babar, Rizwan, Shaheen, and Shadab into dense double round-robin duels.",
  },
  {
    year: 2017,
    activeCount: 5,
    wave: "Wave 2: Global Expansion",
    activeLeagues: ["IPL", "BBL", "BPL", "CPL", "PSL"],
    launched: [],
    retired: [],
    headline: "Early franchise globetrotters hit peak volume",
    detail:
      "West Indies stars stack repeat duels across IPL, CPL, BPL, and PSL while Babar Azam vs. Shadab Khan logs its first PSL deliveries.",
  },
  {
    year: 2018,
    activeCount: 7,
    wave: "Wave 2: Global Expansion",
    activeLeagues: ["IPL", "BBL", "BPL", "CPL", "PSL", "GT20", "MSL"],
    launched: ["GT20", "MSL"],
    retired: [],
    headline: "Secondary circuits debut in Canada and South Africa",
    detail:
      "Global T20 Canada (22 matches) and South Africa's Mzansi Super League launch, expanding the calendar to seven active Men's circuits.",
  },
  {
    year: 2019,
    activeCount: 7,
    wave: "Wave 2: Global Expansion",
    activeLeagues: ["IPL", "BBL", "BPL", "CPL", "PSL", "GT20", "MSL"],
    launched: [],
    retired: ["MSL"],
    headline: "Final season of Mzansi Super League",
    detail:
      "MSL wraps its two-season run (56 matches, 100% indexed in Cricsheet), while Pooran vs. Narine begins its IPL chapter.",
  },
  {
    year: 2020,
    activeCount: 6,
    wave: "Wave 2: Global Expansion",
    activeLeagues: ["IPL", "BBL", "BPL", "CPL", "PSL", "LPL"],
    launched: ["LPL"],
    retired: [],
    headline: "Lanka Premier League launches in Sri Lanka",
    detail:
      "LPL debuts in November 2020 as Shai Hope vs. Akeal Hosein logs its first three CPL deliveries before exploding after 2021.",
  },
  {
    year: 2021,
    activeCount: 7,
    wave: "Wave 3: Multi-Club Boom",
    activeLeagues: ["IPL", "BBL", "BPL", "CPL", "PSL", "LPL", "The Hundred"],
    launched: ["The Hundred"],
    retired: [],
    headline: "The Hundred launches and the 2021-26 audit opens",
    detail:
      "England's 100-ball franchise tournament begins in July 2021, expanding the global white-ball calendar into August.",
  },
  {
    year: 2022,
    activeCount: 7,
    wave: "Wave 3: Multi-Club Boom",
    activeLeagues: ["IPL", "BBL", "BPL", "CPL", "PSL", "LPL", "The Hundred"],
    launched: [],
    retired: [],
    headline: "IPL expands to 10 teams; multi-club buying spree begins",
    detail:
      "IPL ownership groups acquire sister teams in UAE, South Africa, and the United States ahead of a three-league launch in 2023.",
  },
  {
    year: 2023,
    activeCount: 11,
    wave: "Wave 3: Multi-Club Boom",
    activeLeagues: [
      "IPL",
      "BBL",
      "BPL",
      "CPL",
      "PSL",
      "LPL",
      "The Hundred",
      "ILT20",
      "SA20",
      "MLC",
      "GT20",
    ],
    launched: ["ILT20", "SA20", "MLC", "GT20"],
    retired: [],
    headline: "Peak global expansion: 11 active Men's circuits",
    detail:
      "ILT20, SA20, and Major League Cricket all launch in a single year alongside GT20 Canada's return, turning club rivalries into a year-round tour.",
  },
  {
    year: 2024,
    activeCount: 11,
    wave: "Wave 3: Multi-Club Boom",
    activeLeagues: [
      "IPL",
      "BBL",
      "BPL",
      "CPL",
      "PSL",
      "LPL",
      "The Hundred",
      "ILT20",
      "SA20",
      "MLC",
      "GT20",
    ],
    launched: [],
    retired: ["GT20"],
    headline: "Syndicate proxy wars go coast-to-coast",
    detail:
      "MI New York vs. LA Knight Riders (MLC) joins MI Emirates vs. ADKR (ILT20) and LSG vs. KKR (IPL), sending Pooran vs. Narine across five leagues.",
  },
  {
    year: 2025,
    activeCount: 10,
    wave: "Wave 3: Multi-Club Boom",
    activeLeagues: [
      "IPL",
      "BBL",
      "BPL",
      "CPL",
      "PSL",
      "LPL",
      "The Hundred",
      "ILT20",
      "SA20",
      "MLC",
    ],
    launched: [],
    retired: [],
    headline: "Single-year clash density peaks",
    detail:
      "Shai Hope faces Akeal Hosein for 49 verified deliveries in 2025 alone across CPL, ILT20, and PSL.",
  },
  {
    year: 2026,
    activeCount: 10,
    wave: "Wave 3: Multi-Club Boom",
    activeLeagues: [
      "IPL",
      "BBL",
      "BPL",
      "CPL",
      "PSL",
      "LPL",
      "The Hundred",
      "ILT20",
      "SA20",
      "MLC",
    ],
    launched: [],
    retired: [],
    headline: "Rivals in April, teammates by September",
    detail:
      "Hyper-franchising hits full irony in 2026: Pooran & Narine team up at TKR, Babar & Shadab share the Desert Vipers room, and Pooran & Rashid unite at MI Emirates.",
  },
];

export const RIVALRIES: RivalryRecord[] = [
  // =========================================================================
  // NEW 2008-2026 ALL-TIME PIONEERS & EARLY GLOBETROTTERS (DEEP RESEARCH)
  // =========================================================================
  {
    id: "gayle-narine",
    batter: "Chris Gayle",
    bowler: "Sunil Narine",
    eraScope: "all-time-only",
    tier: "historical-verified",
    tierLabel: "All-time franchise record",
    archetype: "early-globetrotter",
    archetypeLabel: "Early globetrotter",
    exact2021To2026Balls: null,
    minConfirmedInWindowBalls: null,
    documentedBalls: 206,
    documentedSpan: "2012-2021",
    volumeHeadline: "206 T20 balls (69 IPL)",
    crossSourceNote:
      "IPL subset accounts for 69 balls, 65 runs, and 2 dismissals; the remaining 137 balls come from CPL, BPL, and global club T20s. Both are West Indies teammates who never faced each other in ODIs or T20Is.",
    distinctMatchesLabel: "Multi-league T20 record (exact match count unverified)",
    scoringSummary: "177 runs, 6 dismissals, SR 85.9, 55.8% dot balls",
    metrics: {
      runsLabel: "177 runs",
      dismissalsLabel: "6 dismissals",
      strikeRateLabel: "85.9 SR",
      strikeRateValue: 85.9,
      dotBallPctLabel: "55.8% dot balls",
    },
    leaguesCount: 4,
    leagues: [
      {
        league: "IPL",
        balls: 69,
        strictlyInWindow: false,
        teamsNote: "69 balls, 65 runs, 2 dismissals (RCB / PBKS vs. KKR)",
      },
      {
        league: "CPL",
        balls: null,
        strictlyInWindow: false,
        teamsNote: "Jamaica Tallawahs / St Kitts vs. Trinbago Knight Riders",
      },
      {
        league: "BPL",
        balls: null,
        strictlyInWindow: false,
        teamsNote: "Additional overseas franchise clashes",
      },
      {
        league: "CLT20",
        balls: null,
        strictlyInWindow: false,
        teamsNote: "Early club clashes before CLT20 ended in 2014",
      },
    ],
    storyHook:
      "The original franchise blueprint: Narine's mystery spin choked the Universe Boss to an 85.9 strike rate and 55.8% dot balls across 206 deliveries spanning four circuits.",
    caveat:
      "Aggregate 206-ball / 177-run / 6-dismissal tally is verified across BigHitCricket and CricketViz, while non-IPL per-league splits require raw Cricsheet and CLT20 parsing.",
    jerseyClashes: [
      {
        league: "IPL",
        seasons: "2012-2021",
        batterTeam: "RCB / Punjab Kings",
        bowlerTeam: "Kolkata Knight Riders",
        batterColor: "#DC2626",
        bowlerColor: "#581C87",
        status: "verified-opponents",
        note: "69 IPL balls, 65 runs, 2 dismissals across a decade of marquee clashes.",
      },
      {
        league: "CPL",
        seasons: "2013-2021",
        batterTeam: "Jamaica Tallawahs / St Kitts",
        bowlerTeam: "Trinbago Knight Riders",
        batterColor: "#15803D",
        bowlerColor: "#B91C1C",
        status: "verified-opponents",
        note: "Annual Caribbean headliners driving most of their non-IPL volume.",
      },
      {
        league: "CLT20",
        seasons: "2012-2014",
        batterTeam: "RCB / Jamaica",
        bowlerTeam: "Trinidad & Tobago / KKR",
        batterColor: "#854D0E",
        bowlerColor: "#581C87",
        status: "needs-cricsheet-xi",
        note: "CLT20 is absent from Cricsheet downloads, requiring archival scorecards.",
      },
    ],
  },
  {
    id: "kohli-jadeja",
    batter: "Virat Kohli",
    bowler: "Ravindra Jadeja",
    eraScope: "all-time-only",
    tier: "historical-verified",
    tierLabel: "IPL lifer (2009-2025)",
    archetype: "ipl-lifer",
    archetypeLabel: "IPL lifer",
    exact2021To2026Balls: null,
    minConfirmedInWindowBalls: null,
    documentedBalls: 160,
    documentedSpan: "2009-2025",
    volumeHeadline: "160 IPL balls",
    distinctMatchesLabel: "CricketStudio IPL verified (2009-2025)",
    scoringSummary: "179 runs, 3 dismissals, SR 111.9 (8 fours, 5 sixes)",
    metrics: {
      runsLabel: "179 runs",
      dismissalsLabel: "3 dismissals",
      strikeRateLabel: "111.9 SR",
      strikeRateValue: 111.9,
    },
    leaguesCount: 1,
    leagues: [
      {
        league: "IPL",
        balls: 160,
        strictlyInWindow: false,
        teamsNote: "Royal Challengers Bengaluru vs. CSK / Rajasthan / Gujarat Lions",
      },
    ],
    storyHook:
      "The highest-volume India-vs-India rivalry verified in IPL ball-by-ball records: 17 seasons of RCB facing Jadeja's darts without ever meeting in international cricket.",
    caveat:
      "Verified on CricketStudio through IPL 2025 (160 balls, 179 runs, 3 outs); single-league IPL record spanning pre-2021 and post-2021 seasons.",
    jerseyClashes: [
      {
        league: "IPL",
        seasons: "2009-2025",
        batterTeam: "Royal Challengers Bengaluru",
        bowlerTeam: "Chennai Super Kings (plus RR / GL)",
        batterColor: "#DC2626",
        bowlerColor: "#EAB308",
        status: "verified-opponents",
        note: "160 balls, 179 runs, 8 fours, 5 sixes, and 3 dismissals across 17 seasons.",
      },
    ],
  },
  {
    id: "kohli-narine",
    batter: "Virat Kohli",
    bowler: "Sunil Narine",
    eraScope: "all-time-only",
    tier: "historical-verified",
    tierLabel: "IPL lifer (2012-2026)",
    archetype: "ipl-lifer",
    archetypeLabel: "IPL lifer",
    exact2021To2026Balls: null,
    minConfirmedInWindowBalls: null,
    documentedBalls: 153,
    documentedSpan: "2012-2026",
    volumeHeadline: "153 IPL balls",
    crossSourceNote:
      "CricketStudio records 153 IPL balls (162 runs, 4 outs, SR 105.9); broader trackers including overlapping multi-format logs show up to 179 balls.",
    distinctMatchesLabel: "CricketStudio IPL verified (2012-2026)",
    scoringSummary: "162 runs, 4 dismissals, SR 105.9",
    metrics: {
      runsLabel: "162 runs",
      dismissalsLabel: "4 dismissals",
      strikeRateLabel: "105.9 SR",
      strikeRateValue: 105.9,
    },
    leaguesCount: 1,
    leagues: [
      {
        league: "IPL",
        balls: 153,
        strictlyInWindow: false,
        teamsNote: "Royal Challengers Bengaluru vs. Kolkata Knight Riders (2012-2026)",
      },
    ],
    storyHook:
      "Fifteen consecutive seasons of Bengaluru vs. Kolkata: Narine has kept Kohli near a run-a-ball across 153 IPL deliveries.",
    caveat:
      "CricketStudio verifies 153 IPL balls (2012-2026); some mixed-format trackers report up to 179 balls due to international overlap.",
  },
  {
    id: "kohli-ashwin",
    batter: "Virat Kohli",
    bowler: "Ravichandran Ashwin",
    eraScope: "all-time-only",
    tier: "historical-verified",
    tierLabel: "IPL lifer (2009-2025)",
    archetype: "ipl-lifer",
    archetypeLabel: "IPL lifer",
    exact2021To2026Balls: null,
    minConfirmedInWindowBalls: null,
    documentedBalls: 149,
    documentedSpan: "2009-2025",
    volumeHeadline: "149 IPL balls",
    distinctMatchesLabel: "CricketStudio IPL verified",
    scoringSummary: "181 runs, 1 dismissal, avg 181.0, SR 121.5",
    metrics: {
      runsLabel: "181 runs",
      dismissalsLabel: "1 dismissal",
      strikeRateLabel: "121.5 SR",
      strikeRateValue: 121.5,
    },
    leaguesCount: 1,
    leagues: [
      {
        league: "IPL",
        balls: 149,
        strictlyInWindow: false,
        teamsNote: "RCB vs. CSK / PBKS / Delhi Capitals / Rajasthan Royals",
      },
    ],
    storyHook:
      "Two pillars of Indian Test cricket locked in a 149-ball IPL chess match where Ashwin has dismissed Kohli only once across five different jerseys.",
    caveat:
      "Verified IPL total on CricketStudio (149 balls, 181 runs, 1 dismissal); spans pre-2021 and post-2021 IPL editions.",
  },
  {
    id: "dhoni-malinga",
    batter: "MS Dhoni",
    bowler: "Lasith Malinga",
    eraScope: "all-time-only",
    tier: "historical-verified",
    tierLabel: "IPL + CLT20 classic",
    archetype: "ipl-lifer",
    archetypeLabel: "IPL lifer",
    exact2021To2026Balls: null,
    minConfirmedInWindowBalls: null,
    documentedBalls: 145,
    documentedSpan: "2008-2019",
    volumeHeadline: "145+ IPL balls (+CLT20)",
    crossSourceNote:
      "Ball-by-ball archives log 145 to 166 IPL balls (~185 runs, 3-4 dismissals, SR 127.6) depending on wide/no-ball conventions, plus CSK vs. MI meetings in CLT20.",
    distinctMatchesLabel: "IPL & CLT20 death-overs classic",
    scoringSummary: "~185 runs, 3-4 dismissals, SR 127.6",
    metrics: {
      runsLabel: "~185 runs",
      dismissalsLabel: "3-4 dismissals",
      strikeRateLabel: "127.6 SR",
      strikeRateValue: 127.6,
    },
    leaguesCount: 2,
    leagues: [
      {
        league: "IPL",
        balls: 145,
        strictlyInWindow: false,
        teamsNote: "Chennai Super Kings / RPS vs. Mumbai Indians (2008-2019)",
      },
      {
        league: "CLT20",
        balls: null,
        strictlyInWindow: false,
        teamsNote: "CSK vs. Mumbai Indians in CLT20 (absent from Cricsheet)",
      },
    ],
    storyHook:
      "The defining death-overs rivalry of franchise cricket's first decade: Dhoni's helicopter finisher against Malinga's slingy yorkers in IPL finals and CLT20.",
    caveat:
      "Database counts range from 145 to 166 balls due to wide/no-ball and CLT20 log differences; CLT20 matches are not hosted in Cricsheet.",
  },
  {
    id: "rohit-mishra",
    batter: "Rohit Sharma",
    bowler: "Amit Mishra",
    eraScope: "all-time-only",
    tier: "historical-verified",
    tierLabel: "IPL lifer (2008-2021)",
    archetype: "ipl-lifer",
    archetypeLabel: "IPL lifer",
    exact2021To2026Balls: null,
    minConfirmedInWindowBalls: null,
    documentedBalls: 128,
    documentedSpan: "2008-2021",
    volumeHeadline: "128 IPL balls",
    distinctMatchesLabel: "Wisden IPL verified",
    scoringSummary: "87 runs, 7 dismissals, SR ~96.0",
    metrics: {
      runsLabel: "87 runs",
      dismissalsLabel: "7 dismissals",
      strikeRateLabel: "96.0 SR",
      strikeRateValue: 96.0,
    },
    leaguesCount: 1,
    leagues: [
      {
        league: "IPL",
        balls: 128,
        strictlyInWindow: false,
        teamsNote: "Deccan Chargers / Mumbai Indians vs. Delhi / SRH",
      },
    ],
    storyHook:
      "One of the IPL's longest-running spin traps: leg-spinner Amit Mishra dismissed Rohit Sharma seven times across 128 deliveries.",
    caveat:
      "Verified via Wisden IPL head-to-head audit; falls primarily in the 2008-2021 era.",
  },
  {
    id: "warner-narine",
    batter: "David Warner",
    bowler: "Sunil Narine",
    eraScope: "all-time-only",
    tier: "historical-verified",
    tierLabel: "IPL lifer (2012-2023)",
    archetype: "ipl-lifer",
    archetypeLabel: "IPL lifer",
    exact2021To2026Balls: null,
    minConfirmedInWindowBalls: null,
    documentedBalls: 123,
    documentedSpan: "2012-2023",
    volumeHeadline: "123 IPL balls",
    distinctMatchesLabel: "CricketStudio IPL verified (2012-2023)",
    scoringSummary: "195 runs, 2 dismissals, SR 158.5",
    metrics: {
      runsLabel: "195 runs",
      dismissalsLabel: "2 dismissals",
      strikeRateLabel: "158.5 SR",
      strikeRateValue: 158.5,
    },
    leaguesCount: 1,
    leagues: [
      {
        league: "IPL",
        balls: 123,
        strictlyInWindow: false,
        teamsNote: "Delhi / Sunrisers Hyderabad vs. Kolkata Knight Riders (2012-2023)",
      },
    ],
    storyHook:
      "The rare batter who solved Sunil Narine: while Gayle, Kohli, Rohit, and Dhoni all struggled under 106 SR, Warner hammered 195 runs at 158.5 with only two outs.",
    caveat:
      "CricketStudio verified IPL record (2012-2023); Warner's post-2023 overseas stints did not add verified Narine IPL volume.",
    jerseyClashes: [
      {
        league: "IPL",
        seasons: "2012-2023",
        batterTeam: "Sunrisers Hyderabad / Delhi",
        bowlerTeam: "Kolkata Knight Riders",
        batterColor: "#EA580C",
        bowlerColor: "#581C87",
        status: "verified-opponents",
        note: "123 balls, 195 runs, 2 dismissals, SR 158.5: the statistical outlier against Narine.",
      },
    ],
  },
  {
    id: "raina-harbhajan",
    batter: "Suresh Raina",
    bowler: "Harbhajan Singh",
    eraScope: "all-time-only",
    tier: "historical-verified",
    tierLabel: "IPL lifer (2008-2021)",
    archetype: "ipl-lifer",
    archetypeLabel: "IPL lifer",
    exact2021To2026Balls: null,
    minConfirmedInWindowBalls: null,
    documentedBalls: 120,
    documentedSpan: "2008-2021",
    volumeHeadline: "120 IPL balls",
    distinctMatchesLabel: "CricketViz IPL verified",
    scoringSummary: "132 runs, 5 dismissals, SR 110.0",
    metrics: {
      runsLabel: "132 runs",
      dismissalsLabel: "5 dismissals",
      strikeRateLabel: "110.0 SR",
      strikeRateValue: 110.0,
    },
    leaguesCount: 1,
    leagues: [
      {
        league: "IPL",
        balls: 120,
        strictlyInWindow: false,
        teamsNote: "CSK / Gujarat Lions vs. Mumbai Indians (later teammates at CSK)",
      },
    ],
    storyHook:
      "The early CSK vs. Mumbai Indians grudge match: Harbhajan dismissed Raina five times across 120 IPL balls before joining him in yellow at CSK in 2018.",
    teammateTwist:
      "Early precursor to modern teammate flips: Harbhajan moved from Mumbai Indians to Chennai Super Kings in 2018 to share a dressing room with Raina.",
    caveat:
      "Verified 120-ball IPL record across CricketViz and CricTracker; predates the 2021-2026 window.",
  },
  {
    id: "kohli-bravo",
    batter: "Virat Kohli",
    bowler: "Dwayne Bravo",
    eraScope: "all-time-only",
    tier: "historical-verified",
    tierLabel: "IPL lifer (2008-2022)",
    archetype: "ipl-lifer",
    archetypeLabel: "IPL lifer",
    exact2021To2026Balls: null,
    minConfirmedInWindowBalls: null,
    documentedBalls: 103,
    documentedSpan: "2008-2022",
    volumeHeadline: "103 IPL balls",
    distinctMatchesLabel: "CricketStudio IPL verified",
    scoringSummary: "157 runs, 1 dismissal, SR 152.4",
    metrics: {
      runsLabel: "157 runs",
      dismissalsLabel: "1 dismissal",
      strikeRateLabel: "152.4 SR",
      strikeRateValue: 152.4,
    },
    leaguesCount: 1,
    leagues: [
      {
        league: "IPL",
        balls: 103,
        strictlyInWindow: false,
        teamsNote: "RCB vs. Mumbai Indians / CSK / Gujarat Lions",
      },
    ],
    storyHook:
      "Bravo's slower-ball mastery troubled almost every T20 batter alive, yet Kohli struck at 152.4 over 103 IPL deliveries with just a single dismissal.",
    caveat:
      "Verified IPL tally on CricketStudio (103 balls, 157 runs, 1 out); spans 2008-2022.",
  },
  {
    id: "rohit-jadeja",
    batter: "Rohit Sharma",
    bowler: "Ravindra Jadeja",
    eraScope: "all-time-only",
    tier: "historical-verified",
    tierLabel: "IPL lifer (2008-2026)",
    archetype: "ipl-lifer",
    archetypeLabel: "IPL lifer",
    exact2021To2026Balls: null,
    minConfirmedInWindowBalls: null,
    documentedBalls: 91,
    documentedSpan: "2008-2026",
    volumeHeadline: "91 IPL balls",
    distinctMatchesLabel: "CricketStudio IPL verified",
    scoringSummary: "97 runs, 3 dismissals, SR 106.6",
    metrics: {
      runsLabel: "97 runs",
      dismissalsLabel: "3 dismissals",
      strikeRateLabel: "106.6 SR",
      strikeRateValue: 106.6,
    },
    leaguesCount: 1,
    leagues: [
      {
        league: "IPL",
        balls: 91,
        strictlyInWindow: false,
        teamsNote: "Deccan Chargers / Mumbai Indians vs. CSK / RR / GL",
      },
    ],
    storyHook:
      "Another India-vs-India rivalry born purely out of IPL franchise loyalty: Mumbai's skipper held to 106.6 SR by CSK's left-arm orthodox spearhead.",
    caveat:
      "CricketStudio verified IPL total (91 balls, 97 runs, 3 outs); includes pre-2021 seasons.",
  },
  {
    id: "dhoni-narine",
    batter: "MS Dhoni",
    bowler: "Sunil Narine",
    eraScope: "all-time-only",
    tier: "historical-verified",
    tierLabel: "IPL lifer (2012-2025)",
    archetype: "ipl-lifer",
    archetypeLabel: "IPL lifer",
    exact2021To2026Balls: null,
    minConfirmedInWindowBalls: null,
    documentedBalls: 91,
    documentedSpan: "2012-2025",
    volumeHeadline: "88-91 IPL balls",
    distinctMatchesLabel: "IPL ball-by-ball logs",
    scoringSummary: "39-48 runs, 2 dismissals, SR 44.3-52.2",
    metrics: {
      runsLabel: "39-48 runs",
      dismissalsLabel: "2 dismissals",
      strikeRateLabel: "44.3-52.2 SR",
      strikeRateValue: 48.0,
    },
    leaguesCount: 1,
    leagues: [
      {
        league: "IPL",
        balls: 91,
        strictlyInWindow: false,
        teamsNote: "Chennai Super Kings / RPS vs. Kolkata Knight Riders",
      },
    ],
    storyHook:
      "The most claustrophobic choke in IPL history: across roughly 15 overs of career bowling, Narine restricted MS Dhoni to a strike rate near 50.",
    caveat:
      "Public trackers vary slightly between 88 and 91 balls (39-48 runs) depending on seasonal cutoff and wide-ball logging.",
  },
  {
    id: "pollard-bravo",
    batter: "Kieron Pollard",
    bowler: "Dwayne Bravo",
    eraScope: "all-time-only",
    tier: "historical-verified",
    tierLabel: "Early globetrotter (IPL + CPL + CLT20)",
    archetype: "early-globetrotter",
    archetypeLabel: "Early globetrotter",
    exact2021To2026Balls: null,
    minConfirmedInWindowBalls: null,
    documentedBalls: 88,
    documentedSpan: "2012-2022+",
    volumeHeadline: "88+ IPL balls (+CPL & CLT20)",
    crossSourceNote:
      "CricketStudio logs 88 IPL balls (130 runs, 3 outs, SR 147.7, 36% dots); Overgraph logs 89 balls (136 runs, SR 152.8). Reversed (Bravo batting vs. Pollard): 32 T20 balls, 60 runs, SR 187.5, 0 outs.",
    distinctMatchesLabel: "IPL verified (2012-2022); CPL & CLT20 unsplit",
    scoringSummary: "130-136 runs, 3 dismissals, SR 147.7-152.8 (IPL)",
    metrics: {
      runsLabel: "130-136 runs (IPL)",
      dismissalsLabel: "3 dismissals (IPL)",
      strikeRateLabel: "147.7 SR",
      strikeRateValue: 147.7,
    },
    leaguesCount: 3,
    leagues: [
      {
        league: "IPL",
        balls: 88,
        strictlyInWindow: false,
        teamsNote: "Mumbai Indians vs. Chennai Super Kings / Gujarat Lions (2012-2022)",
      },
      {
        league: "CPL",
        balls: null,
        strictlyInWindow: false,
        teamsNote: "Barbados / St Lucia vs. Trinbago Knight Riders (later TKR teammates)",
      },
      {
        league: "CLT20",
        balls: null,
        strictlyInWindow: false,
        teamsNote: "Teammates at Trinidad & Tobago (2009), later MI vs. CSK opponents",
      },
    ],
    storyHook:
      "Best friends from Trinidad who pioneered the 'rivals in April, teammates in September' lifestyle a decade before multi-club syndicates existed.",
    teammateTwist:
      "Won hearts together for Trinidad & Tobago in the 2009 CLT20, clashed fiercely in MI vs. CSK IPL classics, and later reunited as Trinbago Knight Riders teammates in CPL.",
    caveat:
      "88-89 IPL balls are verified on CricketStudio/Overgraph; exact CPL and CLT20 delivery counts require non-Cricsheet scorecard parsing.",
    jerseyClashes: [
      {
        league: "CLT20",
        seasons: "2009-2014",
        batterTeam: "Trinidad & Tobago / Mumbai Indians",
        bowlerTeam: "Trinidad & Tobago / CSK",
        batterColor: "#1D4ED8",
        bowlerColor: "#EAB308",
        status: "former-teammates",
        note: "Shared the 2009 T&T CLT20 breakout before facing off as MI vs. CSK opponents.",
      },
      {
        league: "IPL",
        seasons: "2012-2022",
        batterTeam: "Mumbai Indians",
        bowlerTeam: "Chennai Super Kings / Gujarat Lions",
        batterColor: "#1D4ED8",
        bowlerColor: "#EAB308",
        status: "verified-opponents",
        note: "88 IPL balls, 130 runs, 12 fours, 7 sixes, 3 dismissals (SR 147.7).",
      },
      {
        league: "CPL",
        seasons: "2013-2022",
        batterTeam: "Barbados / St Lucia / TKR",
        bowlerTeam: "Trinbago Knight Riders / St Kitts",
        batterColor: "#B91C1C",
        bowlerColor: "#B91C1C",
        status: "former-teammates",
        note: "Alternated between fierce CPL opponents and TKR championship teammates.",
      },
    ],
  },
  {
    id: "gayle-bravo",
    batter: "Chris Gayle",
    bowler: "Dwayne Bravo",
    eraScope: "all-time-only",
    tier: "historical-verified",
    tierLabel: "All-time dismissal record",
    archetype: "early-globetrotter",
    archetypeLabel: "Early globetrotter",
    exact2021To2026Balls: null,
    minConfirmedInWindowBalls: null,
    documentedBalls: 0,
    unverifiedBallVolume: true,
    documentedSpan: "2008-2021",
    volumeHeadline: "7 T20 dismissals (record)",
    distinctMatchesLabel: "All-time T20 record (exact ball count unverified)",
    scoringSummary: "7 T20 dismissals: most by any bowler against Chris Gayle",
    metrics: {
      runsLabel: "Ball count unverified",
      dismissalsLabel: "7 dismissals (record)",
      strikeRateLabel: "Unverified publicly",
    },
    leaguesCount: 5,
    leagues: [
      { league: "IPL", balls: null, strictlyInWindow: false, teamsNote: "KKR / RCB / PBKS vs. MI / CSK / GL" },
      { league: "CPL", balls: null, strictlyInWindow: false, teamsNote: "Jamaica Tallawahs / St Kitts vs. TKR" },
      { league: "BPL", balls: null, strictlyInWindow: false, teamsNote: "Bangladesh Premier League clashes" },
      { league: "PSL", balls: null, strictlyInWindow: false, teamsNote: "Pakistan Super League clashes" },
      { league: "CLT20", balls: null, strictlyInWindow: false, teamsNote: "Early club clashes (absent from Cricsheet)" },
    ],
    storyHook:
      "Dwayne Bravo owns the all-time T20 record for dismissing Chris Gayle (7 times) across IPL, CPL, and global franchise circuits.",
    caveat:
      "7 T20 dismissals is verified across public records, but no public aggregator isolates a clean franchise-only ball count across all five circuits.",
  },

  // =========================================================================
  // CORE 18 AUDITED 2021-2026 RIVALRIES (BOTH ERAS)
  // =========================================================================
  {
    id: "hope-hosein",
    batter: "Shai Hope",
    bowler: "Akeal Hosein",
    eraScope: "both",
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
    eraScope: "both",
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
    scoringSummary:
      "75 runs, 1 dismissal, SR 111.9 (CricketViz 2021-2026); 207 runs, SR 123.2 (all-T20)",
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
    eraScope: "both",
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
    eraScope: "both",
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
    eraScope: "both",
    tier: "franchise-unpartitioned",
    tierLabel: "Franchise span (pre-2021 incl.)",
    archetype: "early-globetrotter",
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
    eraScope: "both",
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
    eraScope: "both",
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
    eraScope: "both",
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
    eraScope: "both",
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
    eraScope: "both",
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
    eraScope: "both",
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
    eraScope: "both",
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
    eraScope: "both",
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
    eraScope: "both",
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
    eraScope: "both",
    tier: "ipl-anchor",
    tierLabel: "IPL lifer (2011-2026)",
    archetype: "ipl-lifer",
    archetypeLabel: "IPL lifer",
    exact2021To2026Balls: null,
    minConfirmedInWindowBalls: null,
    documentedBalls: 140,
    documentedSpan: "2011-2026",
    volumeHeadline: "140 IPL balls (137 CricketViz)",
    crossSourceNote:
      "CricketStudio logs 140 IPL balls (147 runs, 8 dismissals, SR 105.0); CricketViz logs 137. Public all-format pages show 249 balls because 112 are international (77 ODI + 35 T20I).",
    distinctMatchesLabel: "CricketStudio IPL verified (2012-2026)",
    scoringSummary: "147 runs, 8 dismissals, SR 105.0 (CricketStudio IPL)",
    metrics: {
      runsLabel: "147 runs",
      dismissalsLabel: "8 dismissals",
      strikeRateLabel: "105.0 SR",
      strikeRateValue: 105.0,
    },
    leaguesCount: 1,
    leagues: [{ league: "IPL", balls: 140, strictlyInWindow: false }],
    storyHook:
      "The textbook case for format filtering: Mumbai vs. Kolkata spans 140 IPL balls (8 dismissals), while public career totals nearly double it with internationals.",
    caveat:
      "CricketStudio logs 140 IPL balls (CricketViz 137) across 2011-2026; requires Cricsheet date cut to isolate 2021-2026 alone.",
  },
  {
    id: "rahul-bumrah",
    batter: "KL Rahul",
    bowler: "Jasprit Bumrah",
    eraScope: "both",
    tier: "ipl-anchor",
    tierLabel: "IPL lifer (2014-2025)",
    archetype: "ipl-lifer",
    archetypeLabel: "IPL lifer",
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
    eraScope: "both",
    tier: "ipl-anchor",
    tierLabel: "IPL lifer (2013-2026)",
    archetype: "ipl-lifer",
    archetypeLabel: "IPL lifer",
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
    eraScope: "both",
    tier: "ipl-anchor",
    tierLabel: "IPL lifer (2018-2026)",
    archetype: "ipl-lifer",
    archetypeLabel: "IPL lifer",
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

export const TIER1_SPOTLIGHT_IDS = [
  "hope-hosein",
  "pooran-narine",
  "babar-shadab",
] as const;

export const ALL_TIME_SPOTLIGHT_IDS = [
  "gayle-narine",
  "kohli-jadeja",
  "pollard-bravo",
  "warner-narine",
] as const;

export const FLOW_FEATURED_2021_IDS = [
  "pooran-narine",
  "hope-hosein",
  "pollard-narine",
  "babar-shadab",
  "pooran-rashid",
  "pooran-joseph",
  "klaasen-narine",
  "dekock-rabada",
] as const;

export const FLOW_FEATURED_2008_IDS = [
  "gayle-narine",
  "pooran-narine",
  "pollard-narine",
  "pollard-bravo",
  "gayle-bravo",
  "hope-hosein",
  "babar-shadab",
  "dhoni-malinga",
] as const;

export const DATA_BARRIERS = [
  {
    title: "No single multi-league date-filtered leaderboard",
    detail:
      "No public analytics portal publishes a global head-to-head ranking restricted cleanly to major franchise leagues across either 2008-2026 or 2021-2026.",
  },
  {
    title: "Historical archive blind spots (CLT20 & GT20 Canada)",
    detail:
      "Champions League T20 (2009-2014, ~126 matches) and Global T20 Canada (94 matches) are not hosted in Cricsheet's core downloads, while Mzansi Super League (2018-2019, 56 matches) has 100% Cricsheet coverage.",
  },
  {
    title: "Missing modern leagues, Super Overs, and portal drift",
    detail:
      "CricketViz omits Major League Cricket (MLC) and Super Overs (undercounting Pooran vs. Narine), while CricketStudio and CricketViz differ by 2-3 balls on long IPL spans (e.g. Rohit vs. Narine 140 vs. 137).",
  },
  {
    title: "Format contamination and active December 2026 leagues",
    detail:
      "Career head-to-head pages mix ODIs and T20Is into franchise totals (112 of Rohit vs. Narine's 249 balls are international), and ILT20 2026 playoffs plus BBL 2026-27 remain in progress as of December 15, 2026.",
  },
];

export const CRICSHEET_TOTALS = {
  coreIndexedMatches: 3924,
  coreTotalMatches: 3981,
  coreCoveragePct: 98.57,
  expandedIndexedMatches: 3980,
  expandedTotalMatches: 4257,
  expandedCoveragePct: 93.49,
  mslMatches: 56,
  clt20ApproxMatches: 126,
  gt20Matches: 94,
};
