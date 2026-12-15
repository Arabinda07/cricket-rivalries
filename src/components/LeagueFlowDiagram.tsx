import { useState, useMemo } from "react";
import { ArrowUpRight } from "lucide-react";
import {
  FLOW_FEATURED_2008_IDS,
  FLOW_FEATURED_2021_IDS,
  LEAGUE_BY_CODE,
  RIVALRIES,
  type EraMode,
  type LeagueCode,
  type RivalryRecord,
} from "@/src/data/franchiseData";

interface LeagueFlowDiagramProps {
  era: EraMode;
  onSelectRivalry: (rivalry: RivalryRecord) => void;
  onSelectLeague: (league: LeagueCode) => void;
}

const FLOW_LEAGUES_2021: LeagueCode[] = [
  "IPL",
  "CPL",
  "ILT20",
  "PSL",
  "MLC",
  "SA20",
  "BBL",
  "BPL",
];

const FLOW_LEAGUES_2008: LeagueCode[] = [
  "IPL",
  "CPL",
  "CLT20",
  "ILT20",
  "PSL",
  "MLC",
  "BBL",
  "BPL",
];

export function LeagueFlowDiagram({
  era,
  onSelectRivalry,
  onSelectLeague,
}: LeagueFlowDiagramProps) {
  const [hoveredRivalryId, setHoveredRivalryId] = useState<string | null>(null);
  const [hoveredLeague, setHoveredLeague] = useState<LeagueCode | null>(null);

  const flowLeagues = era === "2008-2026" ? FLOW_LEAGUES_2008 : FLOW_LEAGUES_2021;

  const featuredRivalries = useMemo(() => {
    const ids =
      era === "2008-2026" ? FLOW_FEATURED_2008_IDS : FLOW_FEATURED_2021_IDS;
    return ids.map((id) => RIVALRIES.find((r) => r.id === id)!).filter(Boolean);
  }, [era]);

  const width = 1020;
  const height = 432;
  const leftLabelX = 278;
  const leftNodeX = 292;
  const rightNodeX = 784;
  const rightLabelX = 798;
  const topPad = 24;
  const bottomPad = 24;
  const usableHeight = height - topPad - bottomPad;

  const leftRowStep = usableHeight / featuredRivalries.length;
  const rightRowStep = usableHeight / flowLeagues.length;

  const rivalryYMap = useMemo(() => {
    const map: Record<string, number> = {};
    featuredRivalries.forEach((r, idx) => {
      map[r.id] = topPad + idx * leftRowStep + leftRowStep / 2;
    });
    return map;
  }, [featuredRivalries, leftRowStep]);

  const leagueYMap = useMemo(() => {
    const map = {} as Record<LeagueCode, number>;
    flowLeagues.forEach((code, idx) => {
      map[code] = topPad + idx * rightRowStep + rightRowStep / 2;
    });
    return map;
  }, [flowLeagues, rightRowStep]);

  const links = useMemo(() => {
    const items: {
      key: string;
      rivalry: RivalryRecord;
      league: LeagueCode;
      balls: number | null;
      strictlyInWindow: boolean;
      strokeWidth: number;
      pathD: string;
      color: string;
    }[] = [];

    featuredRivalries.forEach((rivalry) => {
      const y1 = rivalryYMap[rivalry.id];
      rivalry.leagues.forEach((seg) => {
        if (!flowLeagues.includes(seg.league)) return;
        const y2 = leagueYMap[seg.league];
        const cx1 = leftNodeX + (rightNodeX - leftNodeX) * 0.44;
        const cx2 = leftNodeX + (rightNodeX - leftNodeX) * 0.56;
        const pathD = `M ${leftNodeX} ${y1} C ${cx1} ${y1}, ${cx2} ${y2}, ${rightNodeX} ${y2}`;
        const visualWeight =
          seg.balls !== null ? Math.max(2.2, Math.min(13, seg.balls / 9.5)) : 2.5;
        items.push({
          key: `${rivalry.id}-${seg.league}`,
          rivalry,
          league: seg.league,
          balls: seg.balls,
          strictlyInWindow: seg.strictlyInWindow,
          strokeWidth: visualWeight,
          pathD,
          color: LEAGUE_BY_CODE[seg.league].color,
        });
      });
    });

    return items;
  }, [featuredRivalries, flowLeagues, rivalryYMap, leagueYMap]);

  const isHighlightedLink = (rivalryId: string, league: LeagueCode) => {
    if (!hoveredRivalryId && !hoveredLeague) return true;
    if (hoveredRivalryId) return rivalryId === hoveredRivalryId;
    if (hoveredLeague) return league === hoveredLeague;
    return false;
  };

  const isHighlightedRivalry = (rivalry: RivalryRecord) => {
    if (!hoveredRivalryId && !hoveredLeague) return true;
    if (hoveredRivalryId) return rivalry.id === hoveredRivalryId;
    if (hoveredLeague)
      return rivalry.leagues.some((l) => l.league === hoveredLeague);
    return false;
  };

  const isHighlightedLeague = (league: LeagueCode) => {
    if (!hoveredRivalryId && !hoveredLeague) return true;
    if (hoveredLeague) return league === hoveredLeague;
    if (hoveredRivalryId) {
      const r = featuredRivalries.find((item) => item.id === hoveredRivalryId);
      return Boolean(r?.leagues.some((l) => l.league === league));
    }
    return false;
  };

  const formatLeftSubtitle = (r: RivalryRecord) => {
    if (r.unverifiedBallVolume) {
      return `7 T20 dismissals · ${r.leaguesCount} leagues`;
    }
    if (era === "2021-2026" && r.exact2021To2026Balls !== null) {
      return `${r.exact2021To2026Balls}${r.id === "pooran-narine" ? "+" : ""} balls (2021-26) · ${r.leaguesCount} leagues`;
    }
    return `${r.documentedBalls}${r.id === "pooran-narine" || r.id === "pollard-narine" || r.id === "pollard-bravo" || r.id === "dhoni-malinga" ? "+" : ""} balls (${r.documentedSpan}) · ${r.leaguesCount} leagues`;
  };

  const activeCaption = useMemo(() => {
    if (hoveredRivalryId) {
      const r = featuredRivalries.find((item) => item.id === hoveredRivalryId);
      if (r) {
        const leagueList = r.leagues
          .map((l) =>
            l.balls !== null ? `${l.league} (${l.balls}B)` : `${l.league} (unsplit)`
          )
          .join(" · ");
        return `${r.batter} vs. ${r.bowler}: ${r.leaguesCount} leagues (${leagueList}). Click to open full dossier.`;
      }
    }
    if (hoveredLeague) {
      const matching = featuredRivalries.filter((r) =>
        r.leagues.some((l) => l.league === hoveredLeague)
      );
      const meta = LEAGUE_BY_CODE[hoveredLeague];
      return `${meta.name} (${meta.spanNote}): connects ${matching.length} featured multi-league rivalries. Click to filter the full index below.`;
    }
    return era === "2008-2026"
      ? "Showing all-time multi-league pioneers from CLT20 (2009) through MLC and ILT20 (2026). Hover any pair or league to trace overlap."
      : "Showing 2021-2026 multi-league rivalries across active circuits. Solid curves show documented balls; dashed curves mark verified meetings with unsplit totals.";
  }, [hoveredRivalryId, hoveredLeague, featuredRivalries, era]);

  return (
    <div className="border-t border-b border-[var(--border)] bg-[var(--card)]">
      {/* Desktop interactive SVG League-Flow stage */}
      <div className="hidden md:block px-5 pt-5 pb-3">
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-[var(--border)]">
          <span className="broadsheet-sm font-medium text-[var(--muted-foreground)]">
            {era === "2008-2026"
              ? "All-time multi-league pioneers (2008-2026)"
              : "Active multi-league rivalries (2021-2026)"}
          </span>
          <span className="broadsheet-sm text-[var(--muted-foreground)]">
            Click a pair to inspect jerseys · Click a league to filter all rivalries
          </span>
          <span className="broadsheet-sm font-medium text-[var(--muted-foreground)]">
            Franchise circuit
          </span>
        </div>

        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto select-none"
          role="img"
          aria-label="Interactive league-flow diagram connecting eight multi-league cricket rivalries to eight global franchise T20 leagues."
        >
          <g>
            {links.map((link) => {
              const active = isHighlightedLink(link.rivalry.id, link.league);
              const idle = !hoveredRivalryId && !hoveredLeague;
              return (
                <path
                  key={link.key}
                  d={link.pathD}
                  fill="none"
                  stroke={link.color}
                  strokeWidth={link.strokeWidth}
                  strokeDasharray={link.balls === null ? "5 5" : undefined}
                  strokeLinecap="round"
                  style={{
                    opacity: idle ? 0.34 : active ? 0.88 : 0.06,
                    transition: "opacity 160ms cubic-bezier(0.22, 1, 0.36, 1)",
                  }}
                />
              );
            })}
          </g>

          {/* Left nodes: Rivalries */}
          <g>
            {featuredRivalries.map((rivalry) => {
              const y = rivalryYMap[rivalry.id];
              const active = isHighlightedRivalry(rivalry);
              const isHighlightedAccent =
                rivalry.tier === "exact-2021-2026" ||
                rivalry.id === "gayle-narine";
              return (
                <g
                  key={rivalry.id}
                  className="cursor-pointer"
                  onMouseEnter={() => {
                    setHoveredRivalryId(rivalry.id);
                    setHoveredLeague(null);
                  }}
                  onMouseLeave={() => setHoveredRivalryId(null)}
                  onClick={() => onSelectRivalry(rivalry)}
                  style={{
                    opacity: active ? 1 : 0.28,
                    transition: "opacity 160ms cubic-bezier(0.22, 1, 0.36, 1)",
                  }}
                >
                  <rect
                    x={0}
                    y={y - 21}
                    width={leftNodeX + 6}
                    height={42}
                    fill="transparent"
                  />
                  <text
                    x={leftLabelX}
                    y={y - 3}
                    textAnchor="end"
                    fill="#111315"
                    fontSize="15"
                    fontWeight="600"
                    fontFamily="DM Sans, sans-serif"
                  >
                    {rivalry.batter} vs. {rivalry.bowler}
                  </text>
                  <text
                    x={leftLabelX}
                    y={y + 15}
                    textAnchor="end"
                    fill={isHighlightedAccent ? "#0F6A43" : "#525866"}
                    fontSize="13"
                    fontWeight="500"
                    fontFamily="DM Sans, sans-serif"
                    className="tabular-nums"
                  >
                    {formatLeftSubtitle(rivalry)}
                  </text>
                  <circle
                    cx={leftNodeX}
                    cy={y}
                    r={isHighlightedAccent ? 4.5 : 3.5}
                    fill={isHighlightedAccent ? "#0F6A43" : "#111315"}
                  />
                </g>
              );
            })}
          </g>

          {/* Right nodes: Leagues */}
          <g>
            {flowLeagues.map((code) => {
              const y = leagueYMap[code];
              const meta = LEAGUE_BY_CODE[code];
              const active = isHighlightedLeague(code);
              const pairCount = featuredRivalries.filter((r) =>
                r.leagues.some((l) => l.league === code)
              ).length;
              return (
                <g
                  key={code}
                  className="cursor-pointer"
                  onMouseEnter={() => {
                    setHoveredLeague(code);
                    setHoveredRivalryId(null);
                  }}
                  onMouseLeave={() => setHoveredLeague(null)}
                  onClick={() => onSelectLeague(code)}
                  style={{
                    opacity: active ? 1 : 0.28,
                    transition: "opacity 160ms cubic-bezier(0.22, 1, 0.36, 1)",
                  }}
                >
                  <rect
                    x={rightNodeX - 6}
                    y={y - 21}
                    width={width - rightNodeX + 6}
                    height={42}
                    fill="transparent"
                  />
                  <rect
                    x={rightNodeX - 4}
                    y={y - 10}
                    width={8}
                    height={20}
                    rx={2}
                    fill={meta.color}
                  />
                  <text
                    x={rightLabelX}
                    y={y - 2}
                    textAnchor="start"
                    fill="#111315"
                    fontSize="15"
                    fontWeight="700"
                    fontFamily="DM Sans, sans-serif"
                  >
                    {code}
                  </text>
                  <text
                    x={rightLabelX}
                    y={y + 15}
                    textAnchor="start"
                    fill="#525866"
                    fontSize="13"
                    fontFamily="DM Sans, sans-serif"
                    className="tabular-nums"
                  >
                    {meta.code === "CLT20" ? "2009-14" : meta.region} · {pairCount}{" "}
                    {pairCount === 1 ? "pair" : "pairs"}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Mobile clean scannable fallback */}
      <div className="md:hidden divide-y divide-[var(--border)]">
        {featuredRivalries.map((rivalry) => (
          <button
            key={rivalry.id}
            type="button"
            onClick={() => onSelectRivalry(rivalry)}
            className="w-full text-left px-4 py-3.5 transition-colors duration-150 hover:bg-[var(--secondary)] active:bg-[var(--secondary)] cursor-pointer"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="broadsheet-body font-semibold text-[var(--foreground)]">
                  {rivalry.batter} vs. {rivalry.bowler}
                </p>
                <p className="broadsheet-sm text-[var(--muted-foreground)] tabular-nums mt-0.5">
                  {rivalry.volumeHeadline} · {rivalry.leaguesCount} leagues
                </p>
              </div>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--muted-foreground)] mt-1" />
            </div>
            <div className="mt-2.5 flex items-center gap-1.5 h-2 w-full overflow-hidden rounded-xs bg-[var(--secondary)]">
              {rivalry.leagues.map((seg) => (
                <span
                  key={seg.league}
                  style={{
                    backgroundColor: LEAGUE_BY_CODE[seg.league].color,
                    flexGrow: seg.balls ?? 14,
                    opacity: seg.balls === null ? 0.45 : 0.9,
                  }}
                  className="h-full block"
                />
              ))}
            </div>
            <p className="broadsheet-sm text-[var(--muted-foreground)] mt-1.5">
              {rivalry.leagues.map((l) => l.league).join(" · ")}
            </p>
          </button>
        ))}
      </div>

      {/* Live editorial caption strip */}
      <div className="border-t border-[var(--border)] bg-[var(--secondary)]/65 px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <p className="broadsheet-sm text-[var(--foreground)] tabular-nums">
          {activeCaption}
        </p>
        <div className="hidden lg:flex items-center gap-4 shrink-0 broadsheet-sm text-[var(--muted-foreground)]">
          <span className="inline-flex items-center gap-2">
            <span className="inline-block w-5 h-[3px] rounded-full bg-[#111315]/70" />
            Documented balls
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="inline-block w-5 border-t-2 border-dashed border-[#111315]/70" />
            Verified clash (unsplit or non-Cricsheet)
          </span>
        </div>
      </div>
    </div>
  );
}
