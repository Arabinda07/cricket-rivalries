import { useState, useMemo } from "react";
import { ArrowUpRight } from "lucide-react";
import {
  FLOW_FEATURED_IDS,
  LEAGUE_BY_CODE,
  RIVALRIES,
  type LeagueCode,
  type RivalryRecord,
} from "@/src/data/franchiseData";

interface LeagueFlowDiagramProps {
  onSelectRivalry: (rivalry: RivalryRecord) => void;
  onSelectLeague: (league: LeagueCode) => void;
}

const FLOW_LEAGUES: LeagueCode[] = [
  "IPL",
  "CPL",
  "ILT20",
  "PSL",
  "MLC",
  "SA20",
  "BBL",
  "BPL",
];

export function LeagueFlowDiagram({
  onSelectRivalry,
  onSelectLeague,
}: LeagueFlowDiagramProps) {
  const [hoveredRivalryId, setHoveredRivalryId] = useState<string | null>(null);
  const [hoveredLeague, setHoveredLeague] = useState<LeagueCode | null>(null);

  const featuredRivalries = useMemo(
    () =>
      FLOW_FEATURED_IDS.map((id) => RIVALRIES.find((r) => r.id === id)!).filter(
        Boolean
      ),
    []
  );

  // SVG coordinate layout (desktop 1020 x 430 coordinate space with generous label room)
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
  const rightRowStep = usableHeight / FLOW_LEAGUES.length;

  const rivalryYMap = useMemo(() => {
    const map: Record<string, number> = {};
    featuredRivalries.forEach((r, idx) => {
      map[r.id] = topPad + idx * leftRowStep + leftRowStep / 2;
    });
    return map;
  }, [featuredRivalries, leftRowStep]);

  const leagueYMap = useMemo(() => {
    const map = {} as Record<LeagueCode, number>;
    FLOW_LEAGUES.forEach((code, idx) => {
      map[code] = topPad + idx * rightRowStep + rightRowStep / 2;
    });
    return map;
  }, [rightRowStep]);

  // Build flow links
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
        if (!FLOW_LEAGUES.includes(seg.league)) return;
        const y2 = leagueYMap[seg.league];
        const cx1 = leftNodeX + (rightNodeX - leftNodeX) * 0.44;
        const cx2 = leftNodeX + (rightNodeX - leftNodeX) * 0.56;
        const pathD = `M ${leftNodeX} ${y1} C ${cx1} ${y1}, ${cx2} ${y2}, ${rightNodeX} ${y2}`;
        const visualWeight =
          seg.balls !== null ? Math.max(2.2, Math.min(13, seg.balls / 8.5)) : 2.5;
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
  }, [featuredRivalries, rivalryYMap, leagueYMap]);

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

  const activeCaption = useMemo(() => {
    if (hoveredRivalryId) {
      const r = featuredRivalries.find((item) => item.id === hoveredRivalryId);
      if (r) {
        const leagueList = r.leagues
          .map((l) => (l.balls !== null ? `${l.league} (${l.balls}B)` : `${l.league} (unindexed)`))
          .join(" · ");
        return `${r.batter} vs. ${r.bowler}: ${r.leaguesCount} leagues (${leagueList}). Click to open full dossier.`;
      }
    }
    if (hoveredLeague) {
      const matching = featuredRivalries.filter((r) =>
        r.leagues.some((l) => l.league === hoveredLeague)
      );
      const meta = LEAGUE_BY_CODE[hoveredLeague];
      return `${meta.name} (${meta.region}): connects ${matching.length} featured multi-league rivalries. Click to filter the full index below.`;
    }
    return "Hover any rivalry or league to trace cross-continent overlap. Solid curves show documented ball counts; dashed curves mark verified meetings with unsplit or unindexed totals.";
  }, [hoveredRivalryId, hoveredLeague, featuredRivalries]);

  return (
    <div className="border-t border-b border-[var(--border)] bg-[var(--card)]">
      {/* Desktop interactive SVG League-Flow stage */}
      <div className="hidden md:block px-5 pt-5 pb-3">
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-[var(--border)]">
          <span className="broadsheet-sm font-medium text-[var(--muted-foreground)]">
            Multi-league rivalry pair
          </span>
          <span className="broadsheet-sm text-[var(--muted-foreground)]">
            Click a pair to inspect jerseys · Click a league to filter all 18 rivalries
          </span>
          <span className="broadsheet-sm font-medium text-[var(--muted-foreground)]">
            Franchise circuit
          </span>
        </div>

        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto select-none"
          role="img"
          aria-label="Interactive league-flow diagram connecting eight multi-league cricket rivalries to eight franchise T20 leagues."
        >
          {/* Flow paths */}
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
              const isTier1 = rivalry.tier === "exact-2021-2026";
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
                    fill={isTier1 ? "#0F6A43" : "#525866"}
                    fontSize="13"
                    fontWeight="500"
                    fontFamily="DM Sans, sans-serif"
                    className="tabular-nums"
                  >
                    {rivalry.exact2021To2026Balls !== null
                      ? `${rivalry.exact2021To2026Balls}${rivalry.id === "pooran-narine" ? "+" : ""} balls (2021-26) · ${rivalry.leaguesCount} leagues`
                      : `${rivalry.documentedBalls} balls (${rivalry.documentedSpan}) · ${rivalry.leaguesCount} leagues`}
                  </text>
                  <circle
                    cx={leftNodeX}
                    cy={y}
                    r={isTier1 ? 4.5 : 3.5}
                    fill={isTier1 ? "#0F6A43" : "#111315"}
                  />
                </g>
              );
            })}
          </g>

          {/* Right nodes: Leagues */}
          <g>
            {FLOW_LEAGUES.map((code) => {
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
                    {meta.region} · {pairCount} {pairCount === 1 ? "pair" : "pairs"}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Mobile clean scannable fallback (no tiny squished SVG on narrow screens) */}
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
                  title={`${seg.league}: ${seg.balls !== null ? `${seg.balls} balls` : "verified clash"}`}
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
            Verified clash (unindexed split)
          </span>
        </div>
      </div>
    </div>
  );
}
