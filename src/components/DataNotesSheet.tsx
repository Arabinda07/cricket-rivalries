import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/src/components/ui/sheet";
import { Separator } from "@/src/components/ui/separator";
import {
  CRICSHEET_TOTALS,
  DATA_BARRIERS,
  LEAGUES_META,
} from "@/src/data/franchiseData";

interface DataNotesSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DataNotesSheet({ open, onOpenChange }: DataNotesSheetProps) {
  const coreLeagues = LEAGUES_META.filter((l) => !l.isHistoricalOrSecondary);
  const historicalLeagues = LEAGUES_META.filter((l) => l.isHistoricalOrSecondary);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Data scope and caveats</SheetTitle>
          <SheetDescription>
            Audit across 13 global Men's franchise leagues (2008-2026) through December 15, 2026
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          <div className="space-y-3">
            <h4 className="broadsheet-body font-semibold text-[var(--foreground)]">
              Why public cricket portals disagree
            </h4>
            <p className="broadsheet-sm text-[var(--muted-foreground)]">
              Every figure in Franchise Circuit is strictly audited from Cricsheet-derived portals, CricketStudio, Wisden, and official match records without inventing missing ball counts or match totals:
            </p>
            <div className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
              {DATA_BARRIERS.map((barrier) => (
                <div key={barrier.title} className="py-3">
                  <p className="broadsheet-sm font-semibold text-[var(--foreground)]">
                    {barrier.title}
                  </p>
                  <p className="broadsheet-sm text-[var(--muted-foreground)] mt-0.5">
                    {barrier.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <Separator />

          {/* Core 10 Active Leagues */}
          <div className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h4 className="broadsheet-body font-semibold text-[var(--foreground)]">
                10 active flagship leagues (Cricsheet)
              </h4>
              <span className="broadsheet-sm font-semibold text-[var(--primary)] tabular-nums">
                {CRICSHEET_TOTALS.coreCoveragePct}% ({CRICSHEET_TOTALS.coreIndexedMatches.toLocaleString()}/
                {CRICSHEET_TOTALS.coreTotalMatches.toLocaleString()})
              </span>
            </div>

            <div className="border-t border-[var(--border)]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border)] broadsheet-sm text-[var(--muted-foreground)]">
                    <th className="py-2 pr-2 font-medium">League</th>
                    <th className="py-2 px-2 font-medium text-right">Indexed</th>
                    <th className="py-2 pl-2 font-medium text-right">Coverage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] broadsheet-sm">
                  {coreLeagues.map((lg) => (
                    <tr key={lg.code}>
                      <td className="py-2 pr-2 font-medium text-[var(--foreground)]">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="inline-block w-2 h-2 rounded-xs shrink-0"
                            style={{ backgroundColor: lg.color }}
                            aria-hidden="true"
                          />
                          <span>{lg.code}</span>
                          {lg.activeDec2026 && (
                            <span className="text-[var(--muted-foreground)] font-normal">
                              (active Dec 2026)
                            </span>
                          )}
                        </span>
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-[var(--muted-foreground)]">
                        {lg.indexedMatches.toLocaleString()} /{" "}
                        {lg.totalMatches.toLocaleString()}
                      </td>
                      <td className="py-2 pl-2 text-right tabular-nums font-medium text-[var(--foreground)]">
                        {lg.coveragePct.toFixed(2)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 3 Historical & Secondary Leagues */}
          <div className="space-y-3">
            <h4 className="broadsheet-body font-semibold text-[var(--foreground)]">
              3 historical & secondary franchise leagues
            </h4>
            <p className="broadsheet-sm text-[var(--muted-foreground)]">
              Added for the 2008-2026 expansion. Domestic county/state T20 competitions (T20 Blast, SMAT, Super Smash, CSA T20) remain excluded.
            </p>
            <div className="border-t border-[var(--border)]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border)] broadsheet-sm text-[var(--muted-foreground)]">
                    <th className="py-2 pr-2 font-medium">League</th>
                    <th className="py-2 px-2 font-medium text-right">Span & matches</th>
                    <th className="py-2 pl-2 font-medium text-right">Cricsheet</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] broadsheet-sm">
                  {historicalLeagues.map((lg) => (
                    <tr key={lg.code}>
                      <td className="py-2 pr-2 font-medium text-[var(--foreground)]">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="inline-block w-2 h-2 rounded-xs shrink-0"
                            style={{ backgroundColor: lg.color }}
                            aria-hidden="true"
                          />
                          <span>{lg.code}</span>
                        </span>
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-[var(--muted-foreground)]">
                        {lg.spanNote} (~{lg.totalMatches}M)
                      </td>
                      <td className="py-2 pl-2 text-right tabular-nums font-medium text-[var(--foreground)]">
                        {lg.coveragePct === 100
                          ? "100.00%"
                          : "Not hosted"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="p-4 rounded-md bg-[var(--secondary)]">
            <p className="broadsheet-sm font-semibold text-[var(--foreground)]">
              Scoring conventions applied
            </p>
            <p className="broadsheet-sm text-[var(--muted-foreground)] mt-1">
              Primary totals count batter balls faced (excluding wides, including no-balls) with Super Overs reported separately per T20 convention. The Hundred's 5-ball sets are counted uniformly at the delivery level.
            </p>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
