"use client";

import { useMemo, useState } from "react";
import { LayoutGroup, motion } from "motion/react";
import { Grid3x3 } from "lucide-react";
import { useProject } from "@/components/common/useProject";
import { SectionCard } from "@/components/common/SectionCard";
import { EmptyState } from "@/components/common/EmptyState";
import { NumberInput } from "@/components/common/NumberInput";
import { Tooltip } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { IMPACT_LEVELS, PROBABILITY_BANDS, cellHeat, probabilityBand, riskExposure } from "@/lib/calc/risk";
import { formatCurrency } from "@/lib/format";
import type { Risk, RiskStatus } from "@/lib/types";
import { cn } from "@/lib/utils";
import { STATUS_LABEL, setRiskStatus } from "./shared";

/** Heat as a single-hue (danger) sequential scale; text stays in ink tokens. */
const HEAT_BG = [
  "color-mix(in srgb, var(--danger) 4%, var(--surface))",
  "color-mix(in srgb, var(--danger) 10%, var(--surface))",
  "color-mix(in srgb, var(--danger) 18%, var(--surface))",
  "color-mix(in srgb, var(--danger) 28%, var(--surface))",
  "color-mix(in srgb, var(--danger) 40%, var(--surface))",
];

export function RiskMatrix() {
  const { project, mutate } = useProject();
  const risks = project.risks.filter((r) => r.approved);
  const [openId, setOpenId] = useState<string | null>(null);
  const open = project.risks.find((r) => r.id === openId) ?? null;
  const order = useMemo(() => new Map([...risks].sort((a, b) => riskExposure(b) - riskExposure(a)).map((r, i) => [r.id, i + 1])), [risks]);

  if (risks.length === 0)
    return (
      <EmptyState icon={Grid3x3} accent="var(--accent-risks)" title="No risks to plot">
        Add risks on the Risk table tab and they appear here by probability and impact.
      </EmptyState>
    );

  const patch = (id: string, p: Partial<Risk>) =>
    mutate((d) => {
      const r = d.risks.find((x) => x.id === id);
      if (r) Object.assign(r, p);
    });

  return (
    <SectionCard title="Risk matrix" description="Probability band × impact. Numbers are each risk's rank by exposure; click one to edit it.">
      <LayoutGroup>
        <div className="overflow-x-auto">
          <div className="grid min-w-[640px] grid-cols-[120px_repeat(5,minmax(0,1fr))] gap-1.5">
            {([1, 2, 3, 4] as const).map((impact) => (
              <div key={impact} className="contents">
                <div className="flex flex-col justify-center pr-2 text-right">
                  <span className="text-[13px] font-medium">{IMPACT_LEVELS[impact]}</span>
                  <span className="font-mono text-[11px] text-muted">impact {impact}</span>
                </div>
                {PROBABILITY_BANDS.map((_, band) => {
                  const here = risks.filter((r) => probabilityBand(r.probability) === band && r.impactLevel === impact);
                  return (
                    <div
                      key={band}
                      className="flex min-h-20 flex-wrap content-center items-center justify-center gap-1.5 rounded-lg border border-border/60 p-2"
                      style={{ background: HEAT_BG[cellHeat(band, impact)] }}
                    >
                      {here.map((r) => (
                        <Tooltip
                          key={r.id}
                          content={
                            <span>
                              <span className="font-medium">{r.title || "Untitled risk"}</span>
                              <br />
                              <span className="font-mono text-[11px] text-muted">
                                P {Math.round(r.probability * 100)}% · RE {formatCurrency(riskExposure(r), project.currency)}
                              </span>
                            </span>
                          }
                        >
                          <motion.button
                            layoutId={`risk-dot-${r.id}`}
                            type="button"
                            onClick={() => setOpenId(r.id)}
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ type: "spring", stiffness: 420, damping: 24 }}
                            aria-label={`${r.title || "Risk"}: probability ${Math.round(r.probability * 100)}%, ${IMPACT_LEVELS[r.impactLevel]}`}
                            className={cn(
                              "grid size-8 place-items-center rounded-full border-2 border-surface bg-risks font-mono text-[12px] font-semibold text-[#0b1020] shadow-md transition-transform hover:scale-110",
                              r.status === "closed" && "bg-muted",
                              r.status === "occurred" && "bg-danger text-white",
                            )}
                          >
                            {order.get(r.id)}
                          </motion.button>
                        </Tooltip>
                      ))}
                    </div>
                  );
                })}
              </div>
            ))}
            <div />
            {PROBABILITY_BANDS.map((b) => (
              <div key={b} className="pt-1 text-center font-mono text-[11px] text-muted">
                {b}
              </div>
            ))}
            <div />
            <div className="col-span-5 text-center text-small text-muted">Probability</div>
          </div>
        </div>
      </LayoutGroup>
      <ul className="mt-4 grid gap-1 text-small font-normal text-muted sm:grid-cols-2">
        {[...risks]
          .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
          .map((r) => (
            <li key={r.id}>
              <span className="font-mono text-text">{order.get(r.id)}</span> {r.title || "Untitled risk"}
            </li>
          ))}
      </ul>

      <Dialog open={!!open} onOpenChange={(o) => !o && setOpenId(null)}>
        <DialogContent>
          {open && (
            <>
              <DialogHeader>
                <DialogTitle>Edit risk</DialogTitle>
                <DialogDescription>Changes move the dot to its new cell.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Risk" htmlFor="rd-title" className="sm:col-span-2">
                  <Input id="rd-title" value={open.title} onChange={(e) => patch(open.id, { title: e.target.value })} />
                </Field>
                <Field label="Probability (%)" htmlFor="rd-p">
                  <NumberInput id="rd-p" value={Math.round(open.probability * 1000) / 10} max={100} step={5} suffix="%" onChange={(n) => patch(open.id, { probability: n / 100 })} />
                </Field>
                <Field label="Impact" htmlFor="rd-i">
                  <Select value={String(open.impactLevel)} onValueChange={(v) => patch(open.id, { impactLevel: Number(v) as Risk["impactLevel"] })}>
                    <SelectTrigger id="rd-i">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {([1, 2, 3, 4] as const).map((k) => (
                        <SelectItem key={k} value={String(k)}>
                          {k} · {IMPACT_LEVELS[k]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Cost impact" htmlFor="rd-c">
                  <NumberInput id="rd-c" value={open.costImpact} step={10000} onChange={(n) => patch(open.id, { costImpact: n })} />
                </Field>
                <Field label="Status" htmlFor="rd-s">
                  <Select value={open.status} onValueChange={(v) => mutate((d) => setRiskStatus(d, open.id, v as RiskStatus))}>
                    <SelectTrigger id="rd-s">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(STATUS_LABEL) as RiskStatus[]).map((k) => (
                        <SelectItem key={k} value={k}>
                          {STATUS_LABEL[k]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </SectionCard>
  );
}
