"use client";

import { useMemo } from "react";
import { Check, Scale } from "lucide-react";
import { useProject } from "@/components/common/useProject";
import { ResultCard } from "@/components/common/ResultCard";
import { SectionCard } from "@/components/common/SectionCard";
import { NumberInput } from "@/components/common/NumberInput";
import { EmptyState } from "@/components/common/EmptyState";
import { Callout } from "@/components/common/Callout";
import { EffortChart } from "./EffortChart";
import { fmt } from "@/components/common/fmt";
import { tm, tn } from "@/components/common/Tex";
import { Badge } from "@/components/ui/badge";
import { deriveEstimation } from "@/lib/derive";
import { agreedEffort } from "@/lib/calc/reconcile";
import { formatCurrency, formatNumber } from "@/lib/format";
import type { EstimationMethod } from "@/lib/types";
import { cn } from "@/lib/utils";

const PICKABLE: EstimationMethod[] = ["average", "fp", "loc", "cocomo", "sweq", "ucp", "oo", "custom"];

export function CompareTab() {
  const { project, mutate } = useProject();
  const c = project.currency;
  const d = useMemo(() => deriveEstimation(project), [project]);
  const rec = d.reconcile;
  const agreed = project.estimation.agreed;

  if (d.methods.length === 0) {
    return (
      <EmptyState icon={Scale} accent="var(--accent-estimation)" title="Nothing to compare yet">
        Fill in at least one estimation method — FP, LOC or COCOMO-II — and the estimates line up here.
      </EmptyState>
    );
  }

  const choose = (method: EstimationMethod, custom?: number) =>
    mutate((dr) => {
      const pm = method === "custom" ? (custom ?? dr.estimation.agreed?.effortPM ?? rec.mean) : agreedEffort(method, rec);
      dr.estimation.agreed = { method, effortPM: Number.isFinite(pm) ? pm : 0 };
    });

  const optionPM = (m: EstimationMethod) => (m === "custom" ? (agreed?.method === "custom" ? agreed.effortPM : NaN) : agreedEffort(m, rec));
  const optionLabel: Record<EstimationMethod, string> = {
    average: "Average of all methods",
    fp: "Function points",
    loc: "LOC (three-point)",
    cocomo: "COCOMO-II",
    sweq: "Software equation",
    ucp: "Use case points",
    oo: "OO (Lorenz & Kidd)",
    custom: "Custom value",
  };
  const available = PICKABLE.filter((m) => m === "average" || m === "custom" || Number.isFinite(optionPM(m)));

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {d.methods.map((m) => (
          <div key={m.method} className={cn("card p-4", m.excluded && "border-dashed opacity-70")}>
            <div className="flex items-start justify-between gap-2">
              <span className="text-small text-muted">{m.label}</span>
              {m.excluded && <Badge tone="warning">excluded</Badge>}
            </div>
            <p className="mt-1.5 font-mono text-[22px] font-semibold leading-7 tabular-nums">
              {formatNumber(m.effortPM, 2)} <span className="font-sans text-small font-medium text-muted">PM</span>
            </p>
            <p className="mt-1 text-small font-normal text-muted">
              {m.excluded ?? formatCurrency(m.effortPM * project.laborRatePerPM, c)}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <SectionCard
          title="Effort by method"
          description="Person-months. The dashed line is the mean of the methods that count."
        >
          <EffortChart methods={d.methods} mean={rec.mean} />

          <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-border pt-4 sm:grid-cols-4">
            {[
              ["Mean", rec.mean, "PM"],
              ["Min", rec.min, "PM"],
              ["Max", rec.max, "PM"],
              ["Spread", rec.spreadPct, "%"],
            ].map(([l, v, u]) => (
              <div key={l as string}>
                <dt className="text-small text-muted">{l}</dt>
                <dd className={cn("font-mono text-[17px] font-semibold tabular-nums", l === "Spread" && rec.warning && "text-warning")}>
                  {formatNumber(v as number, l === "Spread" ? 1 : 2)}
                  <span className="ml-1 font-sans text-small font-medium text-muted">{u}</span>
                </dd>
              </div>
            ))}
          </dl>
          {rec.warning ? (
            <Callout tone="warning" className="mt-4" title="Estimates disagree — recheck inputs.">
              The spread between methods is {formatNumber(rec.spreadPct, 1)}%, above the 20% threshold.
            </Callout>
          ) : (
            rec.estimates.length > 1 && (
              <Callout tone="success" className="mt-4">
                Methods agree within {formatNumber(rec.spreadPct, 1)}% — a good sign the inputs are consistent.
              </Callout>
            )
          )}
        </SectionCard>

        <aside className="flex flex-col gap-4 xl:sticky xl:top-20 xl:self-start">
          <SectionCard title="Agree an estimate" description="This drives the base cost, the Overview and the quote.">
            <div role="radiogroup" aria-label="Agreed estimate" className="flex flex-col gap-1.5">
              {available.map((m) => {
                const active = agreed?.method === m;
                const pm = optionPM(m);
                return (
                  <div
                    key={m}
                    className={cn(
                      "flex items-center gap-3 rounded-lg border px-3 py-2 transition-colors",
                      active ? "border-primary/50 bg-primary/8" : "border-border hover:bg-surface-2",
                    )}
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => choose(m)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <span
                        className={cn(
                          "grid size-4 shrink-0 place-items-center rounded-full border",
                          active ? "border-primary bg-primary text-white" : "border-muted/60",
                        )}
                      >
                        {active && <Check className="size-3" />}
                      </span>
                      <span className="flex-1 text-[13px]">{optionLabel[m]}</span>
                      {m !== "custom" && <span className="font-mono text-[13px] tabular-nums">{formatNumber(pm, 2)}</span>}
                    </button>
                    {m === "custom" && (
                      <NumberInput
                        aria-label="Custom effort in person-months"
                        value={agreed?.method === "custom" ? agreed.effortPM : undefined}
                        placeholder={formatNumber(rec.mean, 1)}
                        step={0.5}
                        suffix="PM"
                        className="w-28"
                        onChange={(n) => choose("custom", n)}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </SectionCard>
          {agreed ? (
            <>
              <ResultCard
                label="Agreed effort"
                value={d.agreedPM}
                format={fmt.n(2)}
                unit="person-months"
                emphasis
                hint={optionLabel[agreed.method]}
              />
              <ResultCard
                label="Base cost"
                value={d.baseCost}
                format={fmt.money(c)}
                hint="Before risk contingency"
                working={[
                  {
                    tex: `\\text{Base cost} = E_{agreed} \\times \\text{rate} = ${tn(d.agreedPM, 2)} \\times ${tm(project.laborRatePerPM, c)} = ${tm(d.baseCost, c)}`,
                  },
                ]}
              />
            </>
          ) : (
            <Callout tone="info">Pick an option to set the agreed estimate.</Callout>
          )}
        </aside>
      </div>
    </div>
  );
}
