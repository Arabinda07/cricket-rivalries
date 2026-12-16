import type {
  ConglomerateId,
  FranchiseLeagueCode,
  InternationalFormatCode,
} from "../src/types/corpus.js";

export interface FranchiseFeedConfig {
  code: FranchiseLeagueCode;
  name: string;
  region: string;
  color: string;
  zipFile: string;
  /** Official scheduled Men's matches across seasons up to Dec 2026 for coverage transparency */
  expectedMatches: number;
  statusNote: string;
}

export interface InternationalFeedConfig {
  code: InternationalFormatCode;
  name: string;
  zipFile: string;
}

export const CRICSHEET_BASE_URL = "https://cricsheet.org/downloads/";
export const CRICSHEET_PEOPLE_URL = "https://cricsheet.org/register/people.csv";

export const FRANCHISE_FEEDS: FranchiseFeedConfig[] = [
  {
    code: "IPL",
    name: "Indian Premier League",
    region: "India",
    color: "#1D4ED8",
    zipFile: "ipl_male_json.zip",
    expectedMatches: 1243,
    statusNote: "Complete ball-by-ball archive since inaugural 2008 season",
  },
  {
    code: "CPL",
    name: "Caribbean Premier League",
    region: "Caribbean",
    color: "#B91C1C",
    zipFile: "cpl_male_json.zip",
    expectedMatches: 454,
    statusNote: "Nearly complete since 2013; minor early-season gaps",
  },
  {
    code: "PSL",
    name: "Pakistan Super League",
    region: "Pakistan",
    color: "#0F6A43",
    zipFile: "psl_male_json.zip",
    expectedMatches: 357,
    statusNote: "Complete ball-by-ball archive since 2016 launch",
  },
  {
    code: "BBL",
    name: "Big Bash League",
    region: "Australia",
    color: "#0284C7",
    zipFile: "bbl_male_json.zip",
    expectedMatches: 676,
    statusNote: "Deep ball-by-ball coverage since 2011 launch",
  },
  {
    code: "BPL",
    name: "Bangladesh Premier League",
    region: "Bangladesh",
    color: "#047857",
    zipFile: "bpl_male_json.zip",
    expectedMatches: 547,
    statusNote: "Strong post-2016 archive; early 2012-2015 editions partially absent",
  },
  {
    code: "LPL",
    name: "Lanka Premier League",
    region: "Sri Lanka",
    color: "#4338CA",
    zipFile: "lpl_male_json.zip",
    expectedMatches: 143,
    statusNote: "Complete since 2020 launch",
  },
  {
    code: "SA20",
    name: "SA20",
    region: "South Africa",
    color: "#D97706",
    zipFile: "sat_male_json.zip",
    expectedMatches: 135,
    statusNote: "Complete since 2023 IPL-owned expansion",
  },
  {
    code: "ILT20",
    name: "International League T20",
    region: "UAE",
    color: "#B45309",
    zipFile: "ilt_male_json.zip",
    expectedMatches: 164,
    statusNote: "Complete since 2023 UAE franchise launch",
  },
  {
    code: "MLC",
    name: "Major League Cricket",
    region: "United States",
    color: "#334155",
    zipFile: "mlc_male_json.zip",
    expectedMatches: 109,
    statusNote: "Complete ball-by-ball archive since 2023 US launch",
  },
  {
    code: "The Hundred",
    name: "The Hundred (Men's)",
    region: "England & Wales",
    color: "#7C3AED",
    zipFile: "hnd_male_json.zip",
    expectedMatches: 201,
    statusNote: "Complete 100-ball archive since 2021",
  },
  {
    code: "MSL",
    name: "Mzansi Super League",
    region: "South Africa (2018-19)",
    color: "#475569",
    zipFile: "msl_male_json.zip",
    expectedMatches: 56,
    statusNote: "Complete 2-season predecessor to SA20",
  },
];

export const INTERNATIONAL_FEEDS: InternationalFeedConfig[] = [
  {
    code: "T20I",
    name: "Men's T20 Internationals",
    zipFile: "t20s_male_json.zip",
  },
  {
    code: "ODI",
    name: "Men's One-Day Internationals",
    zipFile: "odis_male_json.zip",
  },
  {
    code: "Test",
    name: "Men's Test Matches",
    zipFile: "tests_male_json.zip",
  },
];

export const QUARANTINED_NON_CRICSHEET = [
  {
    code: "AFG-INTL",
    name: "Afghanistan Men's Internationals",
    span: "All eras",
    reason:
      "Cricsheet intentionally omits Men's Afghanistan international matches (0 matches across T20I, ODI, and Test archives). Afghan franchise stars are accurately tagged Afghanistan via canonical IDs while their international ball counts remain transparently 0 in Cricsheet.",
  },
  {
    code: "CLT20",
    name: "Champions League T20",
    span: "2009-2014",
    reason:
      "Not distributed in Cricsheet ball-by-ball archives. Quarantined from primary database counts so every displayed ball remains match-ID auditable.",
  },
  {
    code: "GT20",
    name: "Global T20 Canada",
    span: "2018-2024",
    reason:
      "Not distributed in Cricsheet Men's franchise feeds. Excluded from primary corpus metrics rather than blended from secondary news tables.",
  },
];

/**
 * Verified canonical Cricsheet people.csv identifiers for Afghanistan Men's internationals.
 * Necessary because Cricsheet excludes Afghanistan Men's international archives, which
 * otherwise leaves Afghan franchise regulars misclassified as "Domestic / Uncapped" or "ICC World XI".
 */
export const AFGHANISTAN_CANONICAL_IDS: ReadonlySet<string> = new Set([
  "5f547c8b", // Rashid Khan
  "62af8546", // Mohammad Nabi
  "7d92277a", // Mujeeb Ur Rahman
  "efc04be7", // Noor Ahmad
  "0bacade8", // Rahmanullah Gurbaz
  "c0c411cb", // Naveen-ul-Haq
  "8d5d991e", // Qais Ahmad
  "e9c7f0d0", // Fazalhaq Farooqi
  "8f6dd463", // Azmatullah Omarzai
  "1212cbec", // Najibullah Zadran
  "786b7fe8", // Zahir Khan
  "62175638", // Karim Janat
  "9f77963a", // Gulbadin Naib
  "9ca68676", // AM Ghazanfar
  "d4550956", // Ibrahim Zadran
  "d6dcb0c9", // Mohammad Shahzad
  "3c28853f", // Sediqullah Atal
  "2cbdd22f", // Izharulhaq Naveed
  "3b2114a5", // Darwish Rasooli
  "dca1ac2e", // Amir Hamza
  "e3829b2a", // Usman Ghani
  "fccebff9", // Shapoor Zadran
  "75b8e198", // Nangeyalia Kharote
  "c6cc27f4", // Wahidullah Zadran
  "2a3a3786", // Aftab Alam
  "093ae70b", // Hamid Hassan
  "7e678d00", // Sharafuddin Ashraf
]);

export const CONGLOMERATE_LABELS: Record<ConglomerateId, string> = {
  MI: "MI / Reliance",
  KKR: "Knight Riders Group",
  CSK: "Super Kings",
  CAPITALS: "Capitals (GMR/JSW)",
  ROYALS: "Royals Group",
  SUN: "Sun Group",
  RPSG: "RPSG Super Giants",
  PUNJAB: "Punjab / KPH",
  INDEPENDENT: "Independent",
};

/**
 * Primary corporate ownership genealogy mapping raw Cricsheet team names
 * across all franchise circuits to their controlling Multi-Club Ownership (MCO) parent.
 */
const TEAM_TO_CONGLOMERATE: Record<string, ConglomerateId> = {
  // MI / Reliance
  "mumbai indians": "MI",
  "mi cape town": "MI",
  "mi emirates": "MI",
  "mi new york": "MI",
  "mi london": "MI",

  // Knight Riders Group
  "kolkata knight riders": "KKR",
  "trinbago knight riders": "KKR",
  "abu dhabi knight riders": "KKR",
  "los angeles knight riders": "KKR",

  // Super Kings
  "chennai super kings": "CSK",
  "joburg super kings": "CSK",
  "texas super kings": "CSK",

  // Capitals (GMR / JSW)
  "delhi capitals": "CAPITALS",
  "delhi daredevils": "CAPITALS",
  "pretoria capitals": "CAPITALS",
  "dubai capitals": "CAPITALS",
  "seattle orcas": "CAPITALS",

  // Royals Sports Group
  "rajasthan royals": "ROYALS",
  "barbados royals": "ROYALS",
  "paarl royals": "ROYALS",

  // Sun Group
  "sunrisers hyderabad": "SUN",
  "sunrisers eastern cape": "SUN",
  "sunrisers leeds": "SUN",

  // RPSG Group
  "lucknow super giants": "RPSG",
  "durban's super giants": "RPSG",
  "durbans super giants": "RPSG",
  "rising pune supergiant": "RPSG",
  "rising pune supergiants": "RPSG",

  // Punjab / KPH Dream Cricket
  "punjab kings": "PUNJAB",
  "kings xi punjab": "PUNJAB",
  "saint lucia kings": "PUNJAB",
  "st lucia kings": "PUNJAB",
};

export function resolveConglomerate(teamName: string): ConglomerateId {
  const normalized = teamName.trim().toLowerCase();
  return TEAM_TO_CONGLOMERATE[normalized] ?? "INDEPENDENT";
}
