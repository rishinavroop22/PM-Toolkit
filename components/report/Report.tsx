"use client";

import { useMemo } from "react";
import { Printer, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useProject } from "@/components/common/useProject";
import { AISkeleton, AISuggestButton } from "@/components/common/AISuggestButton";
import { Badge } from "@/components/ui/badge";
import { postAI, useAIAction } from "@/lib/ai/useAI";
import { reportRequest } from "@/lib/ai/requests";
import type { ReportSummaryOutput } from "@/lib/ai/schemas";
import { tm, tn } from "@/components/common/Tex";
import { Logo } from "@/components/shell/Logo";
import { Gantt } from "@/components/schedule/Gantt";
import { StatusChip } from "@/components/schedule/EVATab";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { offsetToDate } from "@/lib/calc/cpm";
import { FP_TYPE_LABELS } from "@/lib/calc/fp";
import { BUCKET_LABELS, computeEffortSplit, type Bucket } from "@/lib/calc/effortSplit";
import { deviationPct, estimateVsActual } from "@/lib/calc/metrics";
import { IMPACT_LEVELS, RISK_CATEGORIES, riskExposure } from "@/lib/calc/risk";
import { deriveBaselines, deriveProject } from "@/lib/derive";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import { useProjects } from "@/lib/store/projects";
import { nowISO } from "@/lib/utils";
import { Facts, Muted, ReportSection, RTable, SubHead, Working } from "./parts";

const METHOD_LABEL: Record<string, string> = {
  average: "average of the methods",
  fp: "function points",
  loc: "LOC (three-point)",
  cocomo: "COCOMO-II",
  sweq: "the software equation",
  ucp: "use case points",
  oo: "OO estimation (Lorenz & Kidd)",
  custom: "a custom value",
};
const STATUS_LABEL = { open: "Open", monitoring: "Monitoring", occurred: "Occurred", closed: "Closed" } as const;

export function Report() {
  const { project: p, mutate } = useProject();
  const d = useMemo(() => deriveProject(p), [p]);
  const baselines = useProjects((s) => s.baselines);
  const avg = useMemo(() => deriveBaselines(baselines), [baselines]);
  const split = useMemo(() => computeEffortSplit(p.schedule.tasks), [p.schedule.tasks]);
  const c = p.currency;
  const { est, sched, risks, metrics, quote, scheduleCheck } = d;
  const cpm = sched.cpm;
  const eva = sched.eva;
  const unit = p.durationUnit;
  const money = (v: number) => formatCurrency(v, c);
  const summary = p.aiNotes?.reportSummary;
  const today = new Date().toISOString();

  // ── AI: executive summary draft (SPEC §6.4) — text only; every figure in it comes from the snapshot ──
  const [draftSummary, drafting] = useAIAction(
    () => postAI<ReportSummaryOutput>("report-summary", reportRequest(p, d)),
    (out) => {
      const before = p.aiNotes?.reportSummary;
      const text = [
        out.executiveSummary,
        out.keyFindings.length ? `Key findings:\n${out.keyFindings.map((x) => `• ${x}`).join("\n")}` : "",
        out.recommendations.length ? `Recommendations:\n${out.recommendations.map((x) => `• ${x}`).join("\n")}` : "",
      ]
        .filter(Boolean)
        .join("\n\n");
      mutate((dr) => {
        dr.aiNotes = { ...dr.aiNotes, reportSummary: { text, generatedAt: nowISO(), edited: false } };
      });
      if (before?.text)
        toast.success("Summary redrafted", {
          action: {
            label: "Undo",
            onClick: () =>
              mutate((dr) => {
                dr.aiNotes = { ...dr.aiNotes, reportSummary: before };
              }),
          },
        });
    },
  );

  let n = 0;
  const next = () => ++n;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <p className="text-muted">A4 report of every module. The browser&apos;s print dialog can save it as a PDF.</p>
        <Button variant="primary" onClick={() => window.print()}>
          <Printer /> Print / Save as PDF
        </Button>
      </div>

      <article className="force-light mx-auto w-full max-w-[880px] rounded-[14px] border border-border bg-surface px-6 py-10 shadow-[var(--card-shadow)] sm:px-14 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
        {/* Cover */}
        <header className="flex min-h-[60vh] flex-col justify-between gap-10 print:min-h-[250mm]">
          <div className="flex items-center justify-between">
            <Logo />
            <span className="text-small text-muted">Prepared {formatDate(today)}</span>
          </div>
          <div>
            <p className="text-small uppercase tracking-[0.12em] text-muted">Project report</p>
            <h1 className="mt-2 text-[40px] font-semibold leading-[48px] tracking-[-0.02em]">{p.name}</h1>
            {p.client && <p className="mt-2 text-h3 font-medium text-muted">for {p.client}</p>}
            {p.description && <p className="mt-6 max-w-[62ch] text-[15px] leading-6">{p.description}</p>}
          </div>
          <Facts
            cols={3}
            items={[
              ["Quote", quote ? money(quote.quote) : "—"],
              ["Agreed effort", Number.isFinite(est.agreedPM) ? `${formatNumber(est.agreedPM, 2)} PM` : "—"],
              ["Duration (CPM)", cpm.ok && cpm.duration > 0 ? `${cpm.duration} ${unit}` : "—"],
              ["Start", formatDate(p.startDate)],
              ["Delivery", cpm.ok && cpm.duration > 0 ? formatDate(offsetToDate(p.startDate, cpm.duration, unit)) : "—"],
              ["Labour rate", `${money(p.laborRatePerPM)} / PM`],
            ]}
          />
        </header>

        <ReportSection n={next()} title="Executive summary" breakBefore>
          <div className="print:hidden">
            {drafting ? (
              <AISkeleton rows={5} />
            ) : (
              <Textarea
                rows={summary?.text ? Math.min(16, Math.max(6, summary.text.split("\n").length + 2)) : 6}
                className={summary && !summary.edited ? "border-dashed border-ai/40" : undefined}
                aria-label="Executive summary"
                placeholder="Write a short summary for the client: scope, quote, schedule, top risks and current status — or let the assistant draft it from the numbers below."
                value={summary?.text ?? ""}
                onChange={(e) =>
                  mutate((dr) => {
                    const text = e.target.value;
                    dr.aiNotes = {
                      ...dr.aiNotes,
                      reportSummary: text ? { text, generatedAt: dr.aiNotes?.reportSummary?.generatedAt ?? nowISO(), edited: true } : undefined,
                    };
                  })
                }
              />
            )}
            <div className="mt-2 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {summary && !summary.edited && (
                  <Badge tone="ai">
                    <Sparkles /> AI draft
                  </Badge>
                )}
                <Muted>Editable. AI drafts are marked until you edit them; figures always come from the formulas.</Muted>
              </div>
              <AISuggestButton
                label={summary?.text ? "Redraft summary" : "Draft summary"}
                hint={summary?.text ? "Replaces the current text (you can undo)" : undefined}
                onClick={() => void draftSummary()}
                loading={drafting}
              />
            </div>
          </div>
          <div className="hidden whitespace-pre-line text-[14px] leading-6 print:block">{summary?.text || "No summary written."}</div>
        </ReportSection>

        {/* Estimation */}
        <ReportSection n={next()} title="Estimation">
          {est.fp && (
            <div className="flex flex-col gap-3">
              <SubHead>Function points</SubHead>
              <RTable
                caption="Function point counts"
                head={["Type", "Simple", "Average", "Complex", "Weighted"]}
                rows={[
                  ...est.fp.rows.map((r) => [
                    FP_TYPE_LABELS[r.type],
                    r.counts.simple,
                    r.counts.average,
                    r.counts.complex,
                    formatNumber(r.weighted, 0),
                  ]),
                  [<strong key="t">UFP</strong>, "", "", "", <strong key="v">{formatNumber(est.fp.ufp, 0)}</strong>],
                ]}
              />
              <Working
                steps={[
                  `UFP = \\sum \\text{count} \\times \\text{weight} = ${tn(est.fp.ufp, 0)}`,
                  `VAF = 0.65 + 0.01 \\times \\sum F_i = 0.65 + 0.01 \\times ${tn(est.fp.sumFi, 0)} = ${tn(est.fp.vaf, 2)}`,
                  `FP = UFP \\times VAF = ${tn(est.fp.ufp, 0)} \\times ${tn(est.fp.vaf, 2)} = ${tn(est.fp.fp, 2)}`,
                  `\\text{Effort} = \\frac{FP}{FP/PM} = \\frac{${tn(est.fp.fp, 2)}}{${tn(p.estimation.fp.fpPerPM, 2)}} = ${tn(est.fp.effortPM, 2)}\\text{ PM}`,
                ]}
              />
            </div>
          )}

          {est.loc && (
            <div className="flex flex-col gap-3">
              <SubHead>LOC (three-point)</SubHead>
              <RTable
                caption="LOC modules"
                head={["Module", "Optimistic", "Most likely", "Pessimistic", "Expected"]}
                rows={[
                  ...est.loc.modules.map((m) => [
                    m.name,
                    formatNumber(m.opt, 0),
                    formatNumber(m.likely, 0),
                    formatNumber(m.pess, 0),
                    formatNumber(m.expected, 0),
                  ]),
                  [<strong key="t">Total</strong>, "", "", "", <strong key="v">{formatNumber(est.loc.totalLOC, 0)}</strong>],
                ]}
              />
              <Working
                steps={[
                  `E = \\frac{S_{opt} + 4S_{m} + S_{pess}}{6}`,
                  `\\text{Effort} = \\frac{LOC}{LOC/PM} = \\frac{${tn(est.loc.totalLOC, 0)}}{${tn(p.estimation.loc.locPerPM, 0)}} = ${tn(est.loc.effortPM, 2)}\\text{ PM}`,
                  `\\text{Cost} = ${tn(est.loc.effortPM, 2)} \\times ${tm(p.laborRatePerPM, c)} = ${tm(est.loc.cost, c)}`,
                ]}
              />
            </div>
          )}

          {est.cocomo && (
            <div className="flex flex-col gap-3">
              <SubHead>COCOMO-II ({est.cocomo.kind === "post" ? "post-architecture" : "application composition"})</SubHead>
              {est.cocomo.kind === "post" ? (
                <Working
                  steps={[
                    `\\sum SF = ${tn(est.cocomo.result.sumSF, 2)},\\quad E = 0.91 + 0.01 \\times ${tn(est.cocomo.result.sumSF, 2)} = ${tn(est.cocomo.result.E, 4)}`,
                    `\\prod EM = ${tn(est.cocomo.result.piEM, 4)}`,
                    `PM = 2.94 \\times ${tn(est.ksloc, 2)}^{${tn(est.cocomo.result.E, 4)}} \\times ${tn(est.cocomo.result.piEM, 4)} = ${tn(est.cocomo.result.pm, 2)}`,
                    `TDEV = 3.67 \\times PM_{NS}^{\\,${tn(est.cocomo.result.F, 4)}} \\times \\frac{SCED\\%}{100} = ${tn(est.cocomo.result.tdev, 2)}\\text{ months}`,
                    `\\text{Staff} = \\frac{PM}{TDEV} = ${tn(est.cocomo.result.staff, 1)}`,
                  ]}
                />
              ) : (
                <Working
                  steps={[
                    `NOP = OP \\times \\frac{100 - \\%reuse}{100} = ${tn(est.cocomo.result.nop, 2)}`,
                    `PM = \\frac{NOP}{PROD} = \\frac{${tn(est.cocomo.result.nop, 2)}}{${tn(est.cocomo.result.prod, 0)}} = ${tn(est.cocomo.result.effortPM, 2)}`,
                  ]}
                />
              )}
            </div>
          )}

          {est.sweq && (
            <div className="flex flex-col gap-3">
              <SubHead>Software equation</SubHead>
              <Working
                steps={[
                  `t_{min} = 8.14 \\times (LOC / P)^{0.43} = ${tn(est.sweq.tMinMonths, 2)}\\text{ months}`,
                  `E = 180 \\times B \\times t^3 = ${tn(est.sweq.effortPM, 2)}\\text{ PM}`,
                ]}
              />
              {est.sweq.warnings.length > 0 && <Muted>Excluded from the comparison: {est.sweq.warnings.join(" ")}</Muted>}
            </div>
          )}

          {est.methods.length > 0 ? (
            <div className="flex flex-col gap-3">
              <SubHead>Comparison and agreed estimate</SubHead>
              <RTable
                caption="Effort by method"
                head={["Method", "Effort (PM)", "Cost"]}
                rows={est.methods.map((m) => [
                  m.excluded ? `${m.label} (excluded)` : m.label,
                  formatNumber(m.effortPM, 2),
                  money(m.effortPM * p.laborRatePerPM),
                ])}
              />
              <Facts
                cols={4}
                items={[
                  ["Mean", `${formatNumber(est.reconcile.mean, 2)} PM`],
                  ["Spread", `${formatNumber(est.reconcile.spreadPct, 1)}%`],
                  ["Agreed", Number.isFinite(est.agreedPM) ? `${formatNumber(est.agreedPM, 2)} PM` : "—"],
                  ["Base cost", Number.isFinite(est.baseCost) ? money(est.baseCost) : "—"],
                ]}
              />
              <Muted>
                {est.reconcile.warning ? "Estimates disagree by more than 20% — inputs should be rechecked. " : "Estimates agree within 20%. "}
                {p.estimation.agreed ? `Agreed effort is the ${METHOD_LABEL[p.estimation.agreed.method]}.` : "No estimate has been agreed yet."}
              </Muted>
            </div>
          ) : (
            <Muted>No estimates have been made.</Muted>
          )}

          {quote && (
            <div className="flex flex-col gap-3">
              <SubHead>Quote</SubHead>
              <Working
                steps={[
                  `\\text{Base cost} = ${tn(est.agreedPM, 2)}\\text{ PM} \\times ${tm(p.laborRatePerPM, c)} = ${tm(quote.baseCost, c)}`,
                  `\\text{Quote} = \\text{base cost} + \\text{contingency} = ${tm(quote.baseCost, c)} + ${tm(quote.contingency, c)} = ${tm(quote.quote, c)}`,
                ]}
              />
              {scheduleCheck?.shorter && (
                <Muted>
                  Schedule risk: the CPM plan ({formatNumber(scheduleCheck.cpmMonths, 1)} months) is{" "}
                  {formatNumber(scheduleCheck.compression.compressionPct, 0)}% shorter than COCOMO-II&apos;s nominal{" "}
                  {formatNumber(scheduleCheck.tdev, 1)} months.
                </Muted>
              )}
            </div>
          )}
        </ReportSection>

        {/* Schedule */}
        <ReportSection n={next()} title="Schedule" breakBefore>
          {cpm.ok && p.schedule.tasks.length > 0 ? (
            <>
              <Facts
                cols={3}
                items={[
                  ["Duration", `${cpm.duration} ${unit}`],
                  ["Critical path", cpm.criticalPaths[0]?.join(" → ") ?? "—"],
                  ["Delivery", formatDate(offsetToDate(p.startDate, cpm.duration, unit))],
                ]}
              />
              <div className="avoid-break">
                <Gantt tasks={p.schedule.tasks} cpm={cpm.tasks} duration={cpm.duration} startDate={p.startDate} unit={unit} compact />
              </div>
              <RTable
                caption="Tasks with CPM times"
                head={["Task", "Dur", "Depends", "ES", "EF", "LS", "LF", "Slack", "Budget"]}
                left={[0, 2]}
                highlight={(i) => !!cpm.tasks[p.schedule.tasks[i].id]?.critical}
                rows={p.schedule.tasks.map((t) => {
                  const ct = cpm.tasks[t.id];
                  return [
                    `${t.id} · ${t.name}`,
                    t.duration,
                    t.dependsOn.join(", ") || "–",
                    ct?.ES,
                    ct?.EF,
                    ct?.LS,
                    ct?.LF,
                    ct?.slack,
                    money(t.budget),
                  ];
                })}
              />
              <Muted>Shaded rows are on the critical path. Times are in {unit} from the start date.</Muted>
              {split.total > 0 && (
                <Muted>
                  Effort split by budget:{" "}
                  {(["frontEnd", "coding", "testing"] as Bucket[])
                    .map((b) => `${BUCKET_LABELS[b]} ${formatNumber(split.byBucket[b].pct, 0)}%`)
                    .join(" · ")}{" "}
                  (guideline 40-20-40).
                </Muted>
              )}
            </>
          ) : (
            <Muted>{cpm.ok ? "No tasks have been planned." : "The task list has errors, so no schedule could be computed."}</Muted>
          )}
        </ReportSection>

        {/* Risks */}
        <ReportSection n={next()} title="Risks" breakBefore>
          {risks.sorted.length ? (
            <>
              <RTable
                caption="Risk table sorted by exposure"
                head={["#", "Risk", "Cat.", "P", "Impact", "Cost", "RE", "Status"]}
                left={[0, 1, 2, 4, 7]}
                highlight={(i) => i < risks.managed.length}
                rows={risks.sorted.map((r, i) => [
                  i + 1,
                  r.title,
                  r.category,
                  `${Math.round(r.probability * 100)}%`,
                  IMPACT_LEVELS[r.impactLevel],
                  money(r.costImpact),
                  money(riskExposure(r)),
                  STATUS_LABEL[r.status],
                ])}
              />
              <Muted>
                Shaded rows ({risks.managed.length}) are above the cutoff and managed with an RMMM plan. Contingency = Σ RE of managed risks ={" "}
                {money(risks.managedExposure)}; total exposure of all risks {money(risks.totalExposure)}.
              </Muted>
              {risks.managed.length > 0 && (
                <div className="flex flex-col gap-4">
                  <SubHead>RMMM plan</SubHead>
                  {risks.managed.map((r, i) => (
                    <div key={r.id} className="avoid-break rounded-lg border border-border p-4">
                      <p className="font-semibold">
                        <span className="mr-2 font-mono text-muted">{i + 1}</span>
                        {r.title}
                        <span className="ml-2 text-small font-normal text-muted">
                          {RISK_CATEGORIES[r.category]} · RE {money(riskExposure(r))}
                        </span>
                      </p>
                      <dl className="mt-2 grid gap-3 text-[13px] sm:grid-cols-3">
                        {(
                          [
                            ["Mitigation", r.rmmm.mitigation],
                            ["Monitoring", r.rmmm.monitoring],
                            ["Management", r.rmmm.management],
                          ] as const
                        ).map(([k, v]) => (
                          <div key={k}>
                            <dt className="text-small text-muted">{k}</dt>
                            <dd className="mt-0.5 whitespace-pre-line">{v || <span className="text-muted">Not written yet.</span>}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <Muted>No risks have been identified.</Muted>
          )}
        </ReportSection>

        {/* EVA */}
        <ReportSection n={next()} title="Earned value" breakBefore>
          {eva ? (
            <>
              <div className="flex flex-wrap gap-2">
                <StatusChip status={eva.scheduleStatus} what="Schedule" />
                <StatusChip status={eva.costStatus} what="Cost" />
              </div>
              <RTable
                caption="Earned value figures"
                head={["Measure", "Value", "Formula"]}
                left={[0, 2]}
                rows={[
                  ["Budget at completion (BAC)", money(eva.BAC), "—"],
                  ["Planned value (BCWS)", money(eva.BCWS), "—"],
                  ["Earned value (BCWP)", money(eva.BCWP), "—"],
                  ["Actual cost (ACWP)", money(eva.ACWP), "—"],
                  ["Schedule variance (SV)", money(eva.SV), "BCWP − BCWS"],
                  ["Schedule performance (SPI)", formatNumber(eva.SPI, 4), "BCWP / BCWS"],
                  ["Cost variance (CV)", money(eva.CV), "BCWP − ACWP"],
                  ["Cost performance (CPI)", formatNumber(eva.CPI, 4), "BCWP / ACWP"],
                  ["Estimate at completion (EAC)", money(eva.EAC), "BAC / CPI"],
                  ["Estimate to complete (ETC)", money(eva.ETC), "EAC − ACWP"],
                  ["Variance at completion (VAC)", money(eva.VAC), "BAC − EAC"],
                  ["% complete", `${formatNumber(eva.pctComplete * 100, 2)}%`, "BCWP / BAC"],
                ]}
              />
              {p.aiNotes?.statusExplanation?.text && <p className="text-[14px] leading-6">{p.aiNotes.statusExplanation.text}</p>}
            </>
          ) : (
            <Muted>Tracking has not started.</Muted>
          )}
        </ReportSection>

        {/* Metrics */}
        <ReportSection n={next()} title="Metrics">
          {metrics && p.metrics ? (
            <>
              <Facts
                cols={4}
                items={[
                  ["DRE", formatNumber(metrics.dre, 2)],
                  ["Errors / KLOC", formatNumber(metrics.size.errorsPerKLOC, 2)],
                  ["Defects / KLOC", formatNumber(metrics.size.defectsPerKLOC, 2)],
                  ["LOC / PM", formatNumber(metrics.size.locPerPM, 0)],
                  ["Cost / LOC", formatCurrency(metrics.size.costPerLOC, c, 2)],
                  ["FP / PM", formatNumber(metrics.fn.fpPerPM, 2)],
                  ["Cost / FP", money(metrics.fn.costPerFP)],
                  ["Errors / FP", formatNumber(metrics.fn.errorsPerFP, 3)],
                ]}
              />
              <Working
                steps={[
                  `DRE = \\frac{E}{E + D} = \\frac{${tn(p.metrics.errorsBeforeRelease, 0)}}{${tn(p.metrics.errorsBeforeRelease, 0)} + ${tn(p.metrics.defectsAfterRelease, 0)}} = ${tn(metrics.dre, 4)}`,
                ]}
              />
              <SubHead>Estimate vs actual</SubHead>
              <RTable
                caption="Estimate versus actual"
                head={["Measure", "Estimate", "Actual", "Deviation"]}
                rows={estimateVsActual(
                  {
                    effortPM: Number.isFinite(est.agreedPM) ? est.agreedPM : est.reconcile.mean,
                    cost: Number.isFinite(est.baseCost) ? est.baseCost : est.reconcile.mean * p.laborRatePerPM,
                    size: est.loc?.totalLOC ?? NaN,
                  },
                  p.metrics,
                ).map((r) => {
                  const f = (v: number) => (r.label === "Cost" ? money(v) : formatNumber(v, r.label.startsWith("Size") ? 0 : 2));
                  return [
                    r.label,
                    f(r.estimate),
                    f(r.actual),
                    Number.isFinite(r.deviationPct) ? `${r.deviationPct > 0 ? "+" : ""}${r.deviationPct.toFixed(1)}%` : "—",
                  ];
                })}
              />
            </>
          ) : (
            <Muted>No actuals have been recorded yet.</Muted>
          )}
        </ReportSection>

        {/* Baselines */}
        <ReportSection n={next()} title="Baseline comparison">
          {baselines.length === 0 ? (
            <Muted>No baselines have been saved yet.</Muted>
          ) : !metrics ? (
            <Muted>
              {avg.count} baseline{avg.count === 1 ? "" : "s"} saved (average {formatNumber(avg.locPerPM, 0)} LOC/PM, {formatNumber(avg.fpPerPM, 2)}{" "}
              FP/PM). Record actuals to compare this project.
            </Muted>
          ) : (
            <>
              <RTable
                caption="This project against the baseline averages"
                head={["Metric", "This project", `Baseline avg (${avg.count})`, "Difference"]}
                rows={(
                  [
                    ["LOC / PM", metrics.size.locPerPM, avg.locPerPM, 0],
                    ["FP / PM", metrics.fn.fpPerPM, avg.fpPerPM, 2],
                    ["Cost / FP", metrics.fn.costPerFP, avg.costPerFP, -1],
                    ["Errors / KLOC", metrics.size.errorsPerKLOC, avg.errorsPerKLOC, 2],
                    ["Defects / KLOC", metrics.size.defectsPerKLOC, avg.defectsPerKLOC, 2],
                    ["DRE", metrics.dre, avg.dre, 2],
                  ] as [string, number, number, number][]
                ).map(([label, mine, base, digits]) => {
                  const f = (v: number) => (digits < 0 ? money(v) : formatNumber(v, digits));
                  const dev = deviationPct(base, mine);
                  return [label, f(mine), f(base), Number.isFinite(dev) ? `${dev > 0 ? "+" : ""}${dev.toFixed(1)}%` : "—"];
                })}
              />
              <Muted>Difference = (this project − baseline average) / baseline average × 100.</Muted>
            </>
          )}
        </ReportSection>

        <footer className="mt-14 border-t border-border pt-4 text-small font-normal text-muted">
          Generated by PM Toolkit. Every figure is computed by the formulas in Pressman &amp; Maxim,{" "}
          <em>Software Engineering: A Practitioner&apos;s Approach</em> (8th ed.); AI only suggests inputs and drafts text.
        </footer>
      </article>
    </div>
  );
}
