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
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Data scope and caveats</SheetTitle>
          <SheetDescription>
            Audit across 10 Men's franchise T20 leagues (2021-2026) as of December 15, 2026
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Why hatched bars exist */}
          <div className="space-y-3">
            <h4 className="broadsheet-body font-semibold text-[var(--foreground)]">
              Why public cricket portals disagree
            </h4>
            <p className="broadsheet-sm text-[var(--muted-foreground)]">
              Every figure in Franchise Circuit is strictly audited from Cricsheet-derived portals and official match reports without inventing missing ball counts or distinct match totals. Four real-world barriers explain why some rivalries display hatched spans:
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

          {/* 10-league Cricsheet coverage table */}
          <div className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h4 className="broadsheet-body font-semibold text-[var(--foreground)]">
                Cricsheet 10-league coverage
              </h4>
              <span className="broadsheet-sm font-semibold text-[var(--primary)] tabular-nums">
                {CRICSHEET_TOTALS.coveragePct}% ({CRICSHEET_TOTALS.indexedMatches.toLocaleString()}/
                {CRICSHEET_TOTALS.totalMatches.toLocaleString()})
              </span>
            </div>
            <p className="broadsheet-sm text-[var(--muted-foreground)]">
              Six leagues have 100% historical coverage; all 57 missing matches sit in older pre-2021 editions of BPL, BBL, CPL, and PSL. Excludes T20Is, ODIs, T20 Blast, SMAT, and Super Smash.
            </p>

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
                  {LEAGUES_META.map((lg) => (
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
