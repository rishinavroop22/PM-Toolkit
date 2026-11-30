"use client";

import { useMemo } from "react";
import { Boxes } from "lucide-react";
import { motion } from "motion/react";
import { useProject } from "@/components/common/useProject";
import { ResultCard } from "@/components/common/ResultCard";
import { SectionCard } from "@/components/common/SectionCard";
import { NumberInput } from "@/components/common/NumberInput";
import { EmptyState } from "@/components/common/EmptyState";
import { Callout } from "@/components/common/Callout";
import { fmt } from "@/components/common/fmt";
import { tm, tn } from "@/components/common/Tex";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { UI_MULTIPLIERS, computeOO } from "@/lib/calc/oo";
import { formatNumber } from "@/lib/format";
import type { OOInput, OOUIType } from "@/lib/types";
import { cn } from "@/lib/utils";

export function OOTab() {
  const { project, mutate } = useProject();
  const c = project.currency;
  const o = project.estimation.oo;
  const r = useMemo(() => (o ? computeOO(o) : null), [o]);

  if (!o || !r) {
    return (
      <EmptyState
        icon={Boxes}
        accent="var(--accent-estimation)"
        title="OO estimate not set up"
        actions={
          <Button
            onClick={() =>
              mutate((d) => {
                d.estimation.oo = { keyClasses: 10, uiType: "gui", personDaysPerClass: 18, daysPerPM: 20 };
              })
            }
          >
            Start
          </Button>
        }
      >
        Lorenz &amp; Kidd: count the key business classes, multiply by a UI factor to get support classes, then cost each class in
        person-days.
      </EmptyState>
    );
  }

  const set = <K extends keyof OOInput>(k: K, v: OOInput[K]) =>
    mutate((d) => {
      if (d.estimation.oo) d.estimation.oo[k] = v;
    });
  const cost = r.effortPM * project.laborRatePerPM;
  const pdOut = o.personDaysPerClass < 15 || o.personDaysPerClass > 20;
  // A small visual of key vs support classes, capped so very large counts stay readable.
  const shown = Math.min(Math.round(r.totalClasses), 120);
  const shownKey = Math.min(Math.round(o.keyClasses), shown);

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex min-w-0 flex-col gap-6">
        <SectionCard title="Inputs" description="Support classes = key × (multiplier − 1). Effort = total classes × person-days per class.">
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="oo-key">Key classes</Label>
              <NumberInput id="oo-key" value={o.keyClasses} min={0} step={1} className="w-40" onChange={(n) => set("keyClasses", Math.round(n))} />
              <p className="text-small font-normal text-muted">The core business classes from the analysis model.</p>
            </div>

            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-small font-medium">User interface</legend>
              <div role="radiogroup" aria-label="User interface type" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {(Object.keys(UI_MULTIPLIERS) as OOUIType[]).map((k) => {
                  const active = o.uiType === k;
                  return (
                    <button
                      key={k}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => set("uiType", k)}
                      className={cn(
                        "flex flex-col items-start rounded-lg border px-3 py-2 text-left transition-colors",
                        active ? "border-primary/50 bg-primary/8" : "border-border hover:bg-surface-2",
                      )}
                    >
                      <span className="text-[13px] font-medium">{UI_MULTIPLIERS[k].label}</span>
                      <span className="font-mono text-small text-muted">× {UI_MULTIPLIERS[k].multiplier}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="flex flex-wrap gap-6">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="oo-pd">Person-days per class</Label>
                <NumberInput id="oo-pd" value={o.personDaysPerClass} min={1} step={1} suffix="days" className="w-40" onChange={(n) => set("personDaysPerClass", n)} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="oo-dpm">Working days per person-month</Label>
                <NumberInput id="oo-dpm" value={o.daysPerPM} min={1} step={1} suffix="days" className="w-40" onChange={(n) => set("daysPerPM", n)} />
              </div>
            </div>
            {pdOut && (
              <Callout tone="warning">Lorenz &amp; Kidd suggest 15–20 person-days per class; {formatNumber(o.personDaysPerClass, 0)} is outside that range.</Callout>
            )}
          </div>
        </SectionCard>

        {shown > 0 && (
          <SectionCard
            title="Classes"
            description={`${formatNumber(o.keyClasses, 0)} key + ${formatNumber(r.supportClasses, 1)} support = ${formatNumber(r.totalClasses, 1)} classes`}
          >
            <ul className="flex flex-wrap gap-1.5" aria-hidden>
              {Array.from({ length: shown }, (_, i) => (
                <motion.li
                  key={i}
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.2, delay: Math.min(i, 40) * 0.01 }}
                  className={cn("size-4 rounded-[4px]", i < shownKey ? "bg-[var(--accent-estimation)]" : "border border-[var(--accent-estimation)]/50 bg-[var(--accent-estimation)]/10")}
                />
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap gap-4 text-small text-muted">
              <span className="flex items-center gap-1.5">
                <span className="size-3 rounded-[3px] bg-[var(--accent-estimation)]" /> Key
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-3 rounded-[3px] border border-[var(--accent-estimation)]/50 bg-[var(--accent-estimation)]/10" /> Support
              </span>
              {r.totalClasses > 120 && <span>Showing the first 120.</span>}
            </div>
          </SectionCard>
        )}
      </div>

      <aside className="flex flex-col gap-4 xl:sticky xl:top-20 xl:self-start">
        <ResultCard
          label="Total classes"
          value={r.totalClasses}
          format={fmt.n(1)}
          working={[
            { tex: `\\text{Support} = ${tn(o.keyClasses, 0)} \\times (${tn(r.multiplier, 2)} - 1) = ${tn(r.supportClasses, 2)}` },
            { tex: `\\text{Total} = ${tn(o.keyClasses, 0)} \\times ${tn(r.multiplier, 2)} = ${tn(r.totalClasses, 2)}` },
          ]}
        />
        <ResultCard
          label="Effort"
          value={r.effortPM}
          format={fmt.n(2)}
          unit="person-months"
          emphasis
          working={[
            { tex: `\\text{Days} = ${tn(r.totalClasses, 2)} \\times ${tn(o.personDaysPerClass, 0)} = ${tn(r.effortDays, 1)}` },
            { tex: `E = \\dfrac{${tn(r.effortDays, 1)}}{${tn(o.daysPerPM, 0)}} = ${tn(r.effortPM, 2)}\\ \\text{PM}` },
          ]}
        />
        <ResultCard label="Cost" value={cost} format={fmt.money(c)} working={[{ tex: `${tn(r.effortPM, 2)} \\times ${tm(project.laborRatePerPM, c)} = ${tm(cost, c)}` }]} />
      </aside>
    </div>
  );
}
