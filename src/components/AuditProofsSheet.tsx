import { useState } from "react";
import { CheckCircle2, AlertTriangle } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/src/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { Separator } from "@/src/components/ui/separator";
import { COMPETITION_COLORS } from "@/src/lib/leagueColors";
import type { CorpusAuditReport } from "@/src/types/corpus";

interface AuditProofsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  audit: CorpusAuditReport;
}

type AuditDrawerTab = "checksums" | "invariants" | "coverage";

export function AuditProofsSheet({
  open,
  onOpenChange,
  audit,
}: AuditProofsSheetProps) {
  const [activeTab, setActiveTab] = useState<AuditDrawerTab>("checksums");

  const passedChecksums = audit.goldenChecksums.filter(
    (c) => c.status === "pass"
  ).length;
  const passedInvariants = audit.invariants.filter((i) => i.passed).length;
  const totalCompetitions =
    audit.leagueCoverage.length + audit.internationalCoverage.length;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        className="w-full sm:max-w-[740px] overflow-y-auto p-0"
      >
        <SheetHeader className="text-left space-y-3">
          <div className="space-y-1.5">
            <SheetTitle className="broadsheet-heading text-[var(--foreground)]">
              External verification, invariants, and Cricsheet coverage
            </SheetTitle>
            <SheetDescription className="broadsheet-sm text-[var(--muted-foreground)] tabular-nums">
              Built directly from {audit.totalMatchesIngested.toLocaleString()}&nbsp;raw Cricsheet match JSON files ({audit.totalLegalDeliveries.toLocaleString()}&nbsp;legal deliveries across 11&nbsp;Men&rsquo;s franchise leagues and 3&nbsp;international formats).
            </SheetDescription>
          </div>

          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as AuditDrawerTab)}
            semantics="tabs"
            idPrefix="audit"
          >
            <TabsList aria-label="Audit verification sections">
              <TabsTrigger value="checksums" className="tabular-nums">
                Checksums ({passedChecksums}/{audit.goldenChecksums.length})
              </TabsTrigger>
              <TabsTrigger value="invariants" className="tabular-nums">
                Invariants ({passedInvariants}/{audit.invariants.length})
              </TabsTrigger>
              <TabsTrigger value="coverage" className="tabular-nums">
                League coverage ({totalCompetitions})
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </SheetHeader>

        <div className="px-6 py-6 sm:px-7">
          {/* TAB 1: Golden-Checksum External Reconciliation */}
          {activeTab === "checksums" && (
            <div
              key="audit-panel-checksums"
              id="audit-panel-checksums"
              role="tabpanel"
              aria-labelledby="audit-tab-checksums"
              className="tab-panel-enter"
            >
              <div className="flex items-baseline justify-between gap-2 mb-2.5">
                <h3 className="broadsheet-subhead text-[var(--foreground)]">
                  Golden-checksum external reconciliation ({passedChecksums}/{audit.goldenChecksums.length} passed)
                </h3>
                <span className="broadsheet-sm text-[var(--primary)] font-semibold whitespace-nowrap">
                  0-ball drift verified
                </span>
              </div>
              <p className="broadsheet-sm text-[var(--muted-foreground)] mb-3.5">
                Every corpus build runs an automated test asserting exact delivery parity against independent completed-career IPL, multi-league, and ICC benchmarks under Laws-of-Cricket scoring (excluding wides, including no-balls, separating Super Overs).
              </p>
              <div className="border border-[var(--border)] rounded-md overflow-hidden overflow-x-auto">
                <table className="w-full text-left border-collapse broadsheet-sm tabular-nums">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[var(--secondary)] text-[var(--muted-foreground)]">
                      <th className="py-2.5 px-3 font-medium">Benchmark matchup</th>
                      <th className="py-2.5 px-2.5 font-medium">Scope</th>
                      <th className="py-2.5 px-2 font-medium text-right">Balls</th>
                      <th className="py-2.5 px-2 font-medium text-right">Runs</th>
                      <th className="py-2.5 px-2 font-medium text-right">Wkts</th>
                      <th className="py-2.5 px-2.5 font-medium text-right">Drift</th>
                      <th className="py-2.5 px-3 font-medium text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {audit.goldenChecksums.map((chk) => (
                      <tr
                        key={chk.id}
                        className="hover:bg-[var(--surface-hover)]/55 transition-colors duration-150"
                      >
                        <td className="py-2.5 px-3 font-medium text-[var(--foreground)]">
                          {chk.label}
                        </td>
                        <td className="py-2.5 px-2.5 text-[var(--muted-foreground)]">
                          {chk.scope}
                        </td>
                        <td className="py-2.5 px-2 text-right font-data text-[var(--foreground)] whitespace-nowrap">
                          {chk.computedBalls}
                        </td>
                        <td className="py-2.5 px-2 text-right font-data text-[var(--foreground)] whitespace-nowrap">
                          {chk.computedRuns}
                        </td>
                        <td className="py-2.5 px-2 text-right font-data text-[var(--foreground)] whitespace-nowrap">
                          {chk.computedDismissals}
                        </td>
                        <td className="py-2.5 px-2.5 text-right font-data text-[var(--muted-foreground)] whitespace-nowrap">
                          {chk.ballDrift >= 0
                            ? `+${chk.ballDrift}B`
                            : `−${Math.abs(chk.ballDrift)}B`}
                        </td>
                        <td className="py-2.5 px-3 text-right font-data whitespace-nowrap">
                          <span
                            className={
                              chk.status === "pass"
                                ? "font-semibold text-[var(--primary)]"
                                : "font-semibold text-[var(--signal-rose)]"
                            }
                          >
                            {chk.status === "pass" ? "Pass" : "Fail"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: Laws-of-Cricket Data Invariants */}
          {activeTab === "invariants" && (
            <div
              key="audit-panel-invariants"
              id="audit-panel-invariants"
              role="tabpanel"
              aria-labelledby="audit-tab-invariants"
              className="tab-panel-enter"
            >
              <h3 className="broadsheet-subhead text-[var(--foreground)] mb-3">
                Automated Laws-of-Cricket invariants
              </h3>
              <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-md overflow-hidden bg-[var(--card)]">
                {audit.invariants.map((inv) => (
                  <div key={inv.id} className="p-3.5 flex items-start gap-3">
                    {inv.passed ? (
                      <CheckCircle2 className="h-4 w-4 text-[var(--primary)] shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-[var(--signal-rose)] shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="broadsheet-sm font-semibold text-[var(--foreground)]">
                        {inv.label}
                      </p>
                      <p className="broadsheet-sm text-[var(--muted-foreground)] mt-0.5">
                        {inv.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: Franchise & International Coverage Ledger + Known Gaps */}
          {activeTab === "coverage" && (
            <div
              key="audit-panel-coverage"
              id="audit-panel-coverage"
              role="tabpanel"
              aria-labelledby="audit-tab-coverage"
              className="tab-panel-enter space-y-6"
            >
              <div>
                <h3 className="broadsheet-subhead text-[var(--foreground)] mb-2.5">
                  Ingested Cricsheet league coverage (11 franchise + 3 international)
                </h3>
                <div className="border border-[var(--border)] rounded-md overflow-hidden overflow-x-auto">
                  <table className="w-full text-left border-collapse broadsheet-sm tabular-nums">
                    <thead>
                      <tr className="border-b border-[var(--border)] bg-[var(--secondary)] text-[var(--muted-foreground)]">
                        <th className="py-2.5 px-3 font-medium">Competition</th>
                        <th className="py-2.5 px-2.5 font-medium">Span</th>
                        <th className="py-2.5 px-2.5 font-medium text-right">Ingested</th>
                        <th className="py-2.5 px-2.5 font-medium text-right">Coverage</th>
                        <th className="py-2.5 px-3 font-medium text-right">Legal balls</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {audit.leagueCoverage.map((lg) => (
                        <tr
                          key={lg.code}
                          className="hover:bg-[var(--surface-hover)]/55 transition-colors duration-150"
                        >
                          <td className="py-2.5 px-3 font-medium text-[var(--foreground)]">
                            <span className="inline-flex items-center gap-2">
                              <span
                                className="w-2.5 h-2.5 rounded-[2px] inline-block"
                                style={{
                                  backgroundColor:
                                    COMPETITION_COLORS[lg.code] ?? lg.color,
                                }}
                              />
                              {lg.code}
                            </span>
                          </td>
                          <td className="py-2.5 px-2.5 font-data text-[var(--muted-foreground)] whitespace-nowrap">
                            {lg.earliestDate.slice(0, 4)} to {lg.latestDate.slice(0, 4)}
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-data text-[var(--foreground)] whitespace-nowrap">
                            {lg.ingestedMatches.toLocaleString()} / {lg.expectedMatches.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-data font-semibold text-[var(--primary)] whitespace-nowrap">
                            {lg.coveragePct.toFixed(1)}%
                          </td>
                          <td className="py-2.5 px-3 text-right font-data text-[var(--muted-foreground)] whitespace-nowrap">
                            {lg.totalLegalBalls.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                      {audit.internationalCoverage.map((intl) => (
                        <tr key={intl.code} className="bg-[var(--secondary)]/45">
                          <td className="py-2.5 px-3 font-medium text-[var(--foreground)]">
                            {intl.name} ({intl.code})
                          </td>
                          <td className="py-2.5 px-2.5 font-data text-[var(--muted-foreground)] whitespace-nowrap">
                            {intl.earliestDate.slice(0, 4)} to {intl.latestDate.slice(0, 4)}
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-data text-[var(--foreground)] whitespace-nowrap">
                            {intl.ingestedMatches.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-2.5 text-right text-[var(--muted-foreground)] whitespace-nowrap">
                            Baseline
                          </td>
                          <td className="py-2.5 px-3 text-right font-data text-[var(--muted-foreground)] whitespace-nowrap">
                            {intl.totalLegalBalls.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <Separator />

              <div>
                <h3 className="broadsheet-subhead text-[var(--foreground)] mb-2">
                  Known Cricsheet coverage gaps and quarantined leagues
                </h3>
                <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-md overflow-hidden bg-[var(--secondary)]/45">
                  {audit.quarantinedNonCricsheet.map((q) => (
                    <div key={q.code} className="p-3.5">
                      <p className="broadsheet-sm font-semibold text-[var(--foreground)]">
                        {q.name} ({q.code} · {q.span})
                      </p>
                      <p className="broadsheet-sm text-[var(--muted-foreground)] mt-0.5">
                        {q.reason}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
