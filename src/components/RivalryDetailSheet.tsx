import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/src/components/ui/sheet";
import { Separator } from "@/src/components/ui/separator";
import { LEAGUE_BY_CODE, type RivalryRecord } from "@/src/data/franchiseData";

interface RivalryDetailSheetProps {
  rivalry: RivalryRecord | null;
  onClose: () => void;
}

export function RivalryDetailSheet({
  rivalry,
  onClose,
}: RivalryDetailSheetProps) {
  return (
    <Sheet open={rivalry !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent>
        {rivalry && (
          <>
            <SheetHeader>
              <SheetTitle>
                {rivalry.batter} vs. {rivalry.bowler}
              </SheetTitle>
              <SheetDescription>
                {rivalry.tierLabel} · {rivalry.archetypeLabel} ·{" "}
                {rivalry.leaguesCount}{" "}
                {rivalry.leaguesCount === 1 ? "league" : "leagues"}
              </SheetDescription>
            </SheetHeader>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {/* Primary numerical summary */}
              <div className="grid grid-cols-2 gap-4 pb-5 border-b border-[var(--border)]">
                <div>
                  <p className="broadsheet-sm text-[var(--muted-foreground)]">
                    {rivalry.unverifiedBallVolume
                      ? "Verified all-time record"
                      : rivalry.exact2021To2026Balls !== null
                        ? "Verified 2021-2026 balls"
                        : "Documented franchise span"}
                  </p>
                  <p className="broadsheet-heading text-[var(--foreground)] tabular-nums mt-0.5">
                    {rivalry.unverifiedBallVolume
                      ? "7 dismissals"
                      : rivalry.exact2021To2026Balls !== null
                        ? `${rivalry.exact2021To2026Balls}${rivalry.id === "pooran-narine" ? "+" : ""}`
                        : `${rivalry.documentedBalls}${
                            rivalry.id === "pollard-narine" ||
                            rivalry.id === "pooran-raza" ||
                            rivalry.id === "pollard-bravo" ||
                            rivalry.id === "dhoni-malinga"
                              ? "+"
                              : ""
                          }`}
                  </p>
                  <p className="broadsheet-sm text-[var(--muted-foreground)] tabular-nums">
                    {rivalry.unverifiedBallVolume
                      ? `Span: ${rivalry.documentedSpan}`
                      : rivalry.exact2021To2026Balls !== null
                        ? `${rivalry.documentedBalls} career franchise (${rivalry.documentedSpan})`
                        : `Span: ${rivalry.documentedSpan}`}
                  </p>
                </div>

                <div>
                  <p className="broadsheet-sm text-[var(--muted-foreground)]">
                    Audit status
                  </p>
                  <p className="broadsheet-body font-semibold text-[var(--foreground)] mt-1.5">
                    {rivalry.distinctMatchesLabel}
                  </p>
                  {rivalry.scoringSummary && (
                    <p className="broadsheet-sm text-[var(--muted-foreground)] tabular-nums mt-1">
                      {rivalry.scoringSummary}
                    </p>
                  )}
                </div>
              </div>

              {/* Editorial story */}
              <div className="space-y-2.5">
                <h4 className="broadsheet-body font-semibold text-[var(--foreground)]">
                  Why they keep meeting
                </h4>
                <p className="broadsheet-body text-[var(--foreground)]/90">
                  {rivalry.storyHook}
                </p>
                {rivalry.crossSourceNote && (
                  <p className="broadsheet-sm text-[var(--muted-foreground)]">
                    {rivalry.crossSourceNote}
                  </p>
                )}
              </div>

              {rivalry.teammateTwist && (
                <div className="p-4 rounded-md bg-[var(--accent)] border border-[#c5e0d3]">
                  <p className="broadsheet-sm font-semibold text-[var(--accent-foreground)]">
                    Teammate overlap plot twist
                  </p>
                  <p className="broadsheet-sm text-[var(--foreground)] mt-1">
                    {rivalry.teammateTwist}
                  </p>
                </div>
              )}

              <Separator />

              {/* League-by-league breakdown */}
              <div>
                <h4 className="broadsheet-body font-semibold text-[var(--foreground)] mb-3">
                  League-by-league breakdown
                </h4>
                <div className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
                  {rivalry.leagues.map((seg) => {
                    const meta = LEAGUE_BY_CODE[seg.league];
                    return (
                      <div key={seg.league} className="py-3">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="inline-block w-2.5 h-2.5 rounded-xs shrink-0"
                              style={{ backgroundColor: meta.color }}
                              aria-hidden="true"
                            />
                            <span className="broadsheet-body font-semibold text-[var(--foreground)] truncate">
                              {meta.name}
                            </span>
                          </div>
                          <span className="broadsheet-body font-semibold text-[var(--foreground)] tabular-nums shrink-0">
                            {seg.balls !== null
                              ? `${seg.balls} balls`
                              : "Verified clash"}
                          </span>
                        </div>
                        <p className="broadsheet-sm text-[var(--muted-foreground)] mt-1">
                          {seg.strictlyInWindow
                            ? "Strictly 2021-2026"
                            : meta.isHistoricalOrSecondary
                              ? meta.spanNote
                              : "Includes pre-2021 span"}
                          {seg.teamsNote ? ` · ${seg.teamsNote}` : ""}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Jersey swaps if verified */}
              {rivalry.jerseyClashes && rivalry.jerseyClashes.length > 0 && (
                <div>
                  <h4 className="broadsheet-body font-semibold text-[var(--foreground)] mb-3">
                    Documented jersey pairings
                  </h4>
                  <div className="space-y-3">
                    {rivalry.jerseyClashes.map((clash) => (
                      <div
                        key={`${clash.league}-${clash.seasons}`}
                        className="pb-3 border-b border-[var(--border)] last:border-b-0"
                      >
                        <div className="flex items-center justify-between gap-2 broadsheet-sm">
                          <span className="font-semibold text-[var(--foreground)]">
                            {clash.league} ({clash.seasons})
                          </span>
                          <span
                            className={
                              clash.status === "teammates-2026" ||
                              clash.status === "former-teammates"
                                ? "font-semibold text-[var(--primary)]"
                                : "text-[var(--muted-foreground)]"
                            }
                          >
                            {clash.status === "verified-opponents"
                              ? "Verified opponents"
                              : clash.status === "teammates-2026"
                                ? "2026 teammates"
                                : clash.status === "former-teammates"
                                  ? "Teammates & rivals"
                                  : "XI pending Cricsheet"}
                          </span>
                        </div>
                        <p className="broadsheet-sm text-[var(--foreground)] mt-1">
                          {clash.status === "teammates-2026"
                            ? `${clash.batterTeam} (shared dressing room)`
                            : `${clash.batterTeam} vs. ${clash.bowlerTeam}`}
                        </p>
                        <p className="broadsheet-sm text-[var(--muted-foreground)] mt-0.5">
                          {clash.note}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Evidence caveat */}
              <div className="p-4 rounded-md bg-[var(--secondary)]">
                <p className="broadsheet-sm font-semibold text-[var(--foreground)]">
                  Verification note
                </p>
                <p className="broadsheet-sm text-[var(--muted-foreground)] mt-1">
                  {rivalry.caveat}
                </p>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
