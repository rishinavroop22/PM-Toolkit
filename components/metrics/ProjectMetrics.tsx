"use client";

import { useMemo } from "react";
import { ChartColumn, Plus, Save, Trash } from "lucide-react";
import { toast } from "sonner";
import { useProject } from "@/components/common/useProject";
import { SectionCard } from "@/components/common/SectionCard";
import { ResultCard } from "@/components/common/ResultCard";
import { NumberInput } from "@/components/common/NumberInput";
import { EmptyState } from "@/components/common/EmptyState";
import { Callout } from "@/components/common/Callout";
import { fmt } from "@/components/common/fmt";
import { tn } from "@/components/common/Tex";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/label";
import { baselineFromMetrics, estimateVsActual } from "@/lib/calc/metrics";
import { deriveEstimation, deriveMetrics } from "@/lib/derive";
import { formatCurrency, formatNumber } from "@/lib/format";
import { useProjects } from "@/lib/store/projects";
import type { ProjectMetricsInput } from "@/lib/types";
import { cn } from "@/lib/utils";

const EMPTY: ProjectMetricsInput = {
  errorsBeforeRelease: 0,
  defectsAfterRelease: 0,
  actualLOC: 0,
  actualEffortPM: 0,
  actualCost: 0,
};

export function ProjectMetrics() {
  const { project, mutate } = useProject();
  const c = project.currency;
  const est = useMemo(() => deriveEstimation(project), [project]);
  const r = useMemo(() => deriveMetrics(project, est), [project, est]);
  const addBaseline = useProjects((s) => s.addBaseline);
  const m = project.metrics;

  if (!m || !r)
    return (
      <EmptyState
        icon={ChartColumn}
        accent="var(--accent-metrics)"
        title="No actuals yet"
        actions={
          <Button
            onClick={() =>
              mutate((d) => {
                d.metrics = { ...EMPTY };
              })
            }
          >
            <Plus /> Enter actuals
          </Button>
        }
      >
        Once the project ships, record errors, defects, size, effort and cost to measure quality and compare against the estimate.
      </EmptyState>
    );

  const set = <K extends keyof ProjectMetricsInput>(k: K, v: ProjectMetricsInput[K]) =>
    mutate((d) => {
      if (d.metrics) d.metrics[k] = v;
    });

  const E = m.errorsBeforeRelease;
  const D = m.defectsAfterRelease;
  const kloc = r.size.kloc;
  const fpEstimated = m.actualFP === undefined && Number.isFinite(r.fn.fp);

  // Estimate side: agreed estimate if any, else the mean of the methods (SPEC §5.4).
  const estPM = Number.isFinite(est.agreedPM) ? est.agreedPM : est.reconcile.mean;
  const estCost = Number.isFinite(est.baseCost) ? est.baseCost : estPM * project.laborRatePerPM;
  const estSize = est.loc?.totalLOC ?? NaN;
  const eva = estimateVsActual({ effortPM: estPM, cost: estCost, size: estSize }, m);
  const phases = m.phaseErrors ?? [];

  return (
    <div className="flex flex-col gap-6">
      <SectionCard title="Actuals" description="Measured after release. Optional fields can be left blank.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Errors before release (E)" htmlFor="m-e">
            <NumberInput id="m-e" value={E} onChange={(n) => set("errorsBeforeRelease", n)} />
          </Field>
          <Field label="Defects after release (D)" htmlFor="m-d">
            <NumberInput id="m-d" value={D} onChange={(n) => set("defectsAfterRelease", n)} />
          </Field>
          <Field label="Actual LOC" htmlFor="m-loc">
            <NumberInput id="m-loc" value={m.actualLOC} step={100} onChange={(n) => set("actualLOC", n)} />
          </Field>
          <Field label="Actual FP" htmlFor="m-fp" hint={est.fp ? `Blank uses the estimate (${formatNumber(est.fp.fp, 2)})` : "Optional"}>
            <NumberInput
              id="m-fp"
              value={m.actualFP}
              placeholder={est.fp ? formatNumber(est.fp.fp, 2) : "—"}
              onChange={(n) => set("actualFP", n)}
              onClear={() => set("actualFP", undefined)}
            />
          </Field>
          <Field label="Actual effort (PM)" htmlFor="m-pm">
            <NumberInput id="m-pm" value={m.actualEffortPM} step={0.5} onChange={(n) => set("actualEffortPM", n)} />
          </Field>
          <Field label={`Actual cost (${c})`} htmlFor="m-cost">
            <NumberInput id="m-cost" value={m.actualCost} step={10000} onChange={(n) => set("actualCost", n)} />
          </Field>
          <Field label="Documentation pages" htmlFor="m-doc" hint="Optional">
            <NumberInput id="m-doc" value={m.docPages} onChange={(n) => set("docPages", n)} onClear={() => set("docPages", undefined)} />
          </Field>
          <Field label="People" htmlFor="m-ppl" hint="Optional">
            <NumberInput id="m-ppl" value={m.people} onChange={(n) => set("people", n)} onClear={() => set("people", undefined)} />
          </Field>
        </div>

        <div className="mt-5 border-t border-border pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[13px] font-medium">Errors found per phase</h3>
              <p className="text-small font-normal text-muted">Optional, in phase order. Gives the per-phase DRE.</p>
            </div>
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                mutate((d) => {
                  if (d.metrics) d.metrics.phaseErrors = [...(d.metrics.phaseErrors ?? []), 0];
                })
              }
            >
              <Plus /> Add phase
            </Button>
          </div>
          {phases.length > 0 && (
            <ol className="mt-3 flex flex-wrap gap-3">
              {phases.map((e, i) => (
                <li key={i} className="flex items-center gap-1.5">
                  <span className="w-14 text-small text-muted">Phase {i + 1}</span>
                  <NumberInput
                    className="w-24"
                    aria-label={`Errors found in phase ${i + 1}`}
                    value={e}
                    onChange={(n) =>
                      mutate((d) => {
                        if (d.metrics?.phaseErrors) d.metrics.phaseErrors[i] = n;
                      })
                    }
                  />
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Remove phase ${i + 1}`}
                    onClick={() =>
                      mutate((d) => {
                        if (d.metrics?.phaseErrors) d.metrics.phaseErrors.splice(i, 1);
                      })
                    }
                  >
                    <Trash />
                  </Button>
                </li>
              ))}
            </ol>
          )}
        </div>
      </SectionCard>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <ResultCard
          label="Defect removal efficiency"
          value={r.dre}
          format={fmt.ratio(2)}
          emphasis
          tone={r.dre >= 0.9 ? "success" : r.dre >= 0.75 ? "warning" : "danger"}
          hint="Share of all defects caught before release (1.0 is ideal)"
          working={[{ tex: `DRE = \\frac{E}{E + D} = \\frac{${tn(E, 0)}}{${tn(E, 0)} + ${tn(D, 0)}} = ${tn(r.dre, 4)}` }]}
        />
        <ResultCard
          label="Errors per KLOC"
          value={r.size.errorsPerKLOC}
          format={fmt.n(2)}
          working={[{ tex: `\\frac{E}{KLOC} = \\frac{${tn(E, 0)}}{${tn(kloc, 2)}} = ${tn(r.size.errorsPerKLOC, 2)}` }]}
        />
        <ResultCard
          label="Defects per KLOC"
          value={r.size.defectsPerKLOC}
          format={fmt.n(2)}
          working={[{ tex: `\\frac{D}{KLOC} = \\frac{${tn(D, 0)}}{${tn(kloc, 2)}} = ${tn(r.size.defectsPerKLOC, 2)}` }]}
        />
        <ResultCard
          label="Productivity"
          value={r.size.locPerPM}
          format={fmt.n(0)}
          unit="LOC/PM"
          working={[{ tex: `\\frac{LOC}{PM} = \\frac{${tn(m.actualLOC, 0)}}{${tn(m.actualEffortPM, 2)}} = ${tn(r.size.locPerPM, 2)}` }]}
        />
      </div>

      {r.phaseDRE.length > 0 && (
        <SectionCard title="DRE by phase" description="DRE_i = E_i / (E_i + E_{i+1}) — how well each phase caught errors before the next one.">
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {r.phaseDRE.map((v, i) => (
              <li key={i}>
                <ResultCard
                  label={`Phase ${i + 1}`}
                  value={v}
                  format={fmt.ratio(2)}
                  working={[
                    {
                      tex: `DRE_{${i + 1}} = \\frac{E_{${i + 1}}}{E_{${i + 1}} + E_{${i + 2}}} = \\frac{${tn(phases[i], 0)}}{${tn(phases[i], 0)} + ${tn(phases[i + 1], 0)}} = ${tn(v, 4)}`,
                    },
                  ]}
                />
              </li>
            ))}
          </ul>
        </SectionCard>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title="Size-oriented" description={`Normalised by ${formatNumber(kloc, 2)} KLOC.`}>
          <MetricList
            rows={[
              { label: "Errors / KLOC", value: formatNumber(r.size.errorsPerKLOC, 2) },
              { label: "Defects / KLOC", value: formatNumber(r.size.defectsPerKLOC, 2) },
              { label: "Cost / LOC", value: formatCurrency(r.size.costPerLOC, c, 2) },
              { label: "Cost / KLOC", value: formatCurrency(r.size.costPerKLOC, c) },
              { label: "Doc pages / KLOC", value: formatNumber(r.size.docPagesPerKLOC, 2) },
              { label: "Errors / PM", value: formatNumber(r.size.errorsPerPM, 2) },
              { label: "LOC / PM", value: formatNumber(r.size.locPerPM, 2) },
            ]}
          />
        </SectionCard>
        <SectionCard
          title="Function-oriented"
          description={
            Number.isFinite(r.fn.fp)
              ? `Normalised by ${formatNumber(r.fn.fp, 2)} FP${fpEstimated ? " (estimated — enter actual FP to replace it)" : ""}.`
              : "Needs FP — enter actual FP or complete the FP estimate."
          }
        >
          <MetricList
            rows={[
              { label: "Errors / FP", value: formatNumber(r.fn.errorsPerFP, 3) },
              { label: "Defects / FP", value: formatNumber(r.fn.defectsPerFP, 3) },
              { label: "Cost / FP", value: formatCurrency(r.fn.costPerFP, c) },
              { label: "Doc pages / FP", value: formatNumber(r.fn.docPagesPerFP, 3) },
              { label: "FP / PM", value: formatNumber(r.fn.fpPerPM, 2) },
            ]}
          />
        </SectionCard>
      </div>

      <SectionCard
        title="Estimate vs actual"
        description={
          Number.isFinite(est.agreedPM)
            ? "Against the agreed estimate."
            : "No agreed estimate yet — comparing against the mean of the estimation methods."
        }
        bodyClassName="px-0"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-[13px]">
            <caption className="sr-only">Estimated and actual effort, cost and size with deviation</caption>
            <thead>
              <tr className="border-b border-border text-left text-small text-muted">
                <th className="py-2 pl-5 font-medium">Measure</th>
                <th className="px-3 py-2 text-right font-medium">Estimate</th>
                <th className="px-3 py-2 text-right font-medium">Actual</th>
                <th className="py-2 pr-5 text-right font-medium">Deviation</th>
              </tr>
            </thead>
            <tbody>
              {eva.map((row) => {
                const money = row.label === "Cost";
                const f = (v: number) => (money ? formatCurrency(v, c) : formatNumber(v, row.label.startsWith("Size") ? 0 : 2));
                const dev = row.deviationPct;
                const big = Number.isFinite(dev) && Math.abs(dev) > 10;
                return (
                  <tr key={row.label} className="border-b border-border/60 last:border-0">
                    <th scope="row" className="py-2.5 pl-5 text-left font-medium">
                      {row.label}
                    </th>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">{f(row.estimate)}</td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">{f(row.actual)}</td>
                    <td className={cn("py-2.5 pr-5 text-right font-mono tabular-nums", big ? (dev > 0 ? "text-danger" : "text-warning") : "text-success")}>
                      {Number.isFinite(dev) ? `${dev > 0 ? "+" : ""}${dev.toFixed(1)}%` : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="px-5 pt-3 text-small font-normal text-muted">
          Deviation = (actual − estimate) / estimate × 100. More than ±10% is flagged; positive means the project took more than planned.
        </p>
      </SectionCard>

      <Callout
        tone="info"
        title="Close the loop"
        action={
          <Button
            size="sm"
            onClick={() => {
              addBaseline(baselineFromMetrics(project.name, r));
              toast.success("Saved as a baseline", { description: "New projects will default to these productivity figures." });
            }}
          >
            <Save /> Save as baseline
          </Button>
        }
      >
        Saving this project&apos;s metrics as a baseline feeds its LOC/PM and FP/PM into future estimates.
      </Callout>
    </div>
  );
}

function MetricList({ rows }: { rows: { label: string; value: string }[] }) {
  return (
    <dl className="divide-y divide-border/60">
      {rows.map((row) => (
        <div key={row.label} className="flex items-baseline justify-between gap-4 py-2">
          <dt className="text-muted">{row.label}</dt>
          <dd className="font-mono tabular-nums">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
