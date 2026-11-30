"use client";

import { useMemo } from "react";
import { Users } from "lucide-react";
import { useProject } from "@/components/common/useProject";
import { ResultCard } from "@/components/common/ResultCard";
import { SectionCard } from "@/components/common/SectionCard";
import { NumberInput } from "@/components/common/NumberInput";
import { EmptyState } from "@/components/common/EmptyState";
import { fmt } from "@/components/common/fmt";
import { tm, tn } from "@/components/common/Tex";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ACTOR_WEIGHTS, ENVIRONMENTAL_FACTORS, TECHNICAL_FACTORS, UC_WEIGHTS, computeUCP } from "@/lib/calc/ucp";
import type { UCPInput, UCPLevel } from "@/lib/types";
import { RatingList } from "./RatingList";

const LEVELS: { key: UCPLevel; label: string; ucHint: string; actorHint: string }[] = [
  { key: "simple", label: "Simple", ucHint: "≤ 3 transactions", actorHint: "Another system via an API" },
  { key: "average", label: "Average", ucHint: "4–7 transactions", actorHint: "System via a protocol, or a text UI" },
  { key: "complex", label: "Complex", ucHint: "> 7 transactions", actorHint: "A person using a GUI" },
];

export function defaultUCP(): UCPInput {
  return {
    useCases: { simple: 0, average: 0, complex: 0 },
    actors: { simple: 0, average: 0, complex: 0 },
    technical: TECHNICAL_FACTORS.map(() => 3),
    environmental: ENVIRONMENTAL_FACTORS.map(() => 3),
    hoursPerUCP: 20,
    hoursPerPM: 160,
  };
}

export function UCPTab() {
  const { project, mutate } = useProject();
  const c = project.currency;
  const u = project.estimation.ucp;
  const r = useMemo(() => (u ? computeUCP(u) : null), [u]);

  if (!u || !r) {
    return (
      <EmptyState
        icon={Users}
        accent="var(--accent-estimation)"
        title="Use case points not set up"
        actions={
          <Button
            onClick={() =>
              mutate((d) => {
                d.estimation.ucp = defaultUCP();
              })
            }
          >
            Start
          </Button>
        }
      >
        Size the system from its use cases and actors, then adjust for technical complexity and the team&apos;s environment.
      </EmptyState>
    );
  }

  const set = (fn: (x: UCPInput) => void) =>
    mutate((d) => {
      if (d.estimation.ucp) fn(d.estimation.ucp);
    });
  const cost = r.effortPM * project.laborRatePerPM;
  const levels = ["simple", "average", "complex"] as const;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex min-w-0 flex-col gap-6">
        <SectionCard title="Use cases and actors" description="Count them by complexity. Weights: use cases 5 / 10 / 15, actors 1 / 2 / 3.">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-[13px]">
              <caption className="sr-only">Use case and actor counts</caption>
              <thead>
                <tr className="border-b border-border text-left text-small text-muted">
                  <th className="py-2 pr-2 font-medium">Complexity</th>
                  <th className="px-2 py-2 font-medium">Use cases</th>
                  <th className="px-2 py-2 font-medium">Actors</th>
                </tr>
              </thead>
              <tbody>
                {LEVELS.map((l) => (
                  <tr key={l.key} className="border-b border-border/60 align-top">
                    <th scope="row" className="py-2 pr-2 text-left font-medium">
                      {l.label}
                    </th>
                    <td className="px-2 py-2">
                      <NumberInput
                        value={u.useCases[l.key]}
                        min={0}
                        step={1}
                        suffix={`× ${UC_WEIGHTS[l.key]}`}
                        className="w-36"
                        aria-label={`${l.label} use cases`}
                        onChange={(n) => set((x) => (x.useCases[l.key] = Math.round(n)))}
                      />
                      <p className="mt-1 text-[11px] text-muted">{l.ucHint}</p>
                    </td>
                    <td className="px-2 py-2">
                      <NumberInput
                        value={u.actors[l.key]}
                        min={0}
                        step={1}
                        suffix={`× ${ACTOR_WEIGHTS[l.key]}`}
                        className="w-36"
                        aria-label={`${l.label} actors`}
                        onChange={(n) => set((x) => (x.actors[l.key] = Math.round(n)))}
                      />
                      <p className="mt-1 text-[11px] text-muted">{l.actorHint}</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>

        <SectionCard
          title="Technical factors"
          description="Rate 0 (irrelevant) to 5 (essential). TCF = 0.6 + 0.01 × Σ(weight × rating)."
          actions={<span className="font-mono text-small text-muted">Σ = {tn(r.tFactor, 1)}</span>}
        >
          <RatingList idPrefix="ucp-t" factors={TECHNICAL_FACTORS} values={u.technical} onChange={(i, v) => set((x) => (x.technical[i] = v))} />
        </SectionCard>

        <SectionCard
          title="Environmental factors"
          description="Rate 0 (none) to 5 (strong). ECF = 1.4 − 0.03 × Σ(weight × rating); negative weights raise effort."
          actions={<span className="font-mono text-small text-muted">Σ = {tn(r.eFactor, 1)}</span>}
        >
          <RatingList idPrefix="ucp-e" factors={ENVIRONMENTAL_FACTORS} values={u.environmental} onChange={(i, v) => set((x) => (x.environmental[i] = v))} />
        </SectionCard>
      </div>

      <aside className="flex flex-col gap-4 xl:sticky xl:top-20 xl:self-start">
        <div className="card flex flex-col gap-4 p-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ucp-h">Hours per use case point</Label>
            <NumberInput id="ucp-h" value={u.hoursPerUCP} min={1} step={1} suffix="h/UCP" onChange={(n) => set((x) => (x.hoursPerUCP = n))} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ucp-pm">Hours per person-month</Label>
            <NumberInput id="ucp-pm" value={u.hoursPerPM} min={1} step={8} suffix="h/PM" onChange={(n) => set((x) => (x.hoursPerPM = n))} />
          </div>
        </div>
        <ResultCard
          label="Use case points"
          value={r.ucp}
          format={fmt.n(2)}
          unit="UCP"
          working={[
            {
              label: "Unadjusted weights",
              tex: `UUCW = ${levels.map((l) => `${u.useCases[l]} \\times ${UC_WEIGHTS[l]}`).join(" + ")} = ${tn(r.uucw, 0)}`,
            },
            { tex: `UAW = ${levels.map((l) => `${u.actors[l]} \\times ${ACTOR_WEIGHTS[l]}`).join(" + ")} = ${tn(r.uaw, 0)}` },
            { tex: `TCF = 0.6 + 0.01 \\times ${tn(r.tFactor, 1)} = ${tn(r.tcf, 3)}` },
            { tex: `ECF = 1.4 - 0.03 \\times ${tn(r.eFactor, 1)} = ${tn(r.ecf, 3)}` },
            { tex: `UCP = (${tn(r.uucw, 0)} + ${tn(r.uaw, 0)}) \\times ${tn(r.tcf, 3)} \\times ${tn(r.ecf, 3)} = ${tn(r.ucp, 2)}` },
          ]}
        />
        <ResultCard
          label="Effort"
          value={r.effortPM}
          format={fmt.n(2)}
          unit="person-months"
          emphasis
          working={[
            { tex: `\\text{Hours} = ${tn(r.ucp, 2)} \\times ${tn(u.hoursPerUCP, 0)} = ${tn(r.effortHours, 0)}` },
            { tex: `E = \\dfrac{${tn(r.effortHours, 0)}}{${tn(u.hoursPerPM, 0)}} = ${tn(r.effortPM, 2)}\\ \\text{PM}` },
          ]}
        />
        <ResultCard label="Cost" value={cost} format={fmt.money(c)} working={[{ tex: `${tn(r.effortPM, 2)} \\times ${tm(project.laborRatePerPM, c)} = ${tm(cost, c)}` }]} />
      </aside>
    </div>
  );
}
