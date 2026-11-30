"use client";

import { useMemo } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FileCode, Plus, Trash } from "lucide-react";
import { useProject } from "@/components/common/useProject";
import { ResultCard, type WorkingStep } from "@/components/common/ResultCard";
import { SectionCard } from "@/components/common/SectionCard";
import { ProductivityField } from "@/components/common/ProductivityField";
import { EmptyState } from "@/components/common/EmptyState";
import { AISuggestButton } from "@/components/common/AISuggestButton";
import { NumberInput } from "@/components/common/NumberInput";
import { fmt } from "@/components/common/fmt";
import { tm, tn } from "@/components/common/Tex";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tooltip } from "@/components/ui/tooltip";
import { computeLOC, isOrdered } from "@/lib/calc/loc";
import { formatNumber } from "@/lib/format";
import type { LOCModule } from "@/lib/types";
import { newId } from "@/lib/utils";

export function LOCTab() {
  const { project, mutate } = useProject();
  const loc = project.estimation.loc;
  const c = project.currency;
  const r = useMemo(() => computeLOC({ ...loc, laborRatePerPM: project.laborRatePerPM }), [loc, project.laborRatePerPM]);

  const add = () =>
    mutate((d) => {
      d.estimation.loc.modules.push({ id: newId("m_"), name: "", opt: 0, likely: 0, pess: 0 });
    });
  const patch = (id: string, p: Partial<LOCModule>) =>
    mutate((d) => {
      const m = d.estimation.loc.modules.find((x) => x.id === id);
      if (m) Object.assign(m, p);
    });

  const working: Record<string, WorkingStep[]> = {
    total: [
      { label: "Per module", tex: `\\text{Expected} = \\dfrac{opt + 4 \\times likely + pess}{6}` },
      ...r.modules.slice(0, 6).map((m) => ({
        tex: `\\tfrac{${tn(m.opt, 0)} + 4 \\times ${tn(m.likely, 0)} + ${tn(m.pess, 0)}}{6} = ${tn(m.expected, 0)}`,
      })),
      { tex: `\\text{Total LOC} = \\sum \\text{expected} = ${tn(r.totalLOC, 0)}` },
    ],
    effort: [
      { tex: `E = \\dfrac{\\text{LOC}}{\\text{LOC per PM}} = \\dfrac{${tn(r.totalLOC, 0)}}{${tn(loc.locPerPM, 0)}} = ${tn(r.effortPM, 2)}\\ \\text{PM}` },
    ],
    cost: [{ tex: `\\text{Cost} = E \\times \\text{rate} = ${tn(r.effortPM, 2)} \\times ${tm(project.laborRatePerPM, c)} = ${tm(r.cost, c)}` }],
    cpl: [{ tex: `\\text{Cost per LOC} = \\dfrac{${tm(r.cost, c)}}{${tn(r.totalLOC, 0)}} = ${tn(r.costPerLOC, 2)}` }],
  };

  if (loc.modules.length === 0) {
    return (
      <EmptyState
        icon={FileCode}
        accent="var(--accent-estimation)"
        title="No modules yet"
        actions={
          <>
            <Button onClick={add}>
              <Plus /> Add manually
            </Button>
            <AISuggestButton label="Suggest modules" />
          </>
        }
      >
        Break the system into modules and give an optimistic, most likely and pessimistic size for each.
      </EmptyState>
    );
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <SectionCard
        title="Modules — three-point size"
        description="Expected = (optimistic + 4 × most likely + pessimistic) / 6. Sizes in lines of code."
        actions={
          <>
            <AISuggestButton label="Suggest modules" />
            <Button size="sm" onClick={add}>
              <Plus /> Add module
            </Button>
          </>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-[13px]">
            <caption className="sr-only">LOC estimates per module</caption>
            <thead>
              <tr className="border-b border-border text-left text-small text-muted">
                <th className="py-2 pr-2 font-medium">Module</th>
                <th className="w-28 px-2 py-2 font-medium">Optimistic</th>
                <th className="w-28 px-2 py-2 font-medium">Most likely</th>
                <th className="w-28 px-2 py-2 font-medium">Pessimistic</th>
                <th className="w-24 px-2 py-2 text-right font-medium">Expected</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody>
              <AnimatePresence initial={false}>
                {r.modules.map((m) => (
                  <motion.tr
                    key={m.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="border-b border-border/60 align-top"
                  >
                    <td className="py-2 pr-2">
                      <Input
                        value={m.name}
                        onChange={(e) => patch(m.id, { name: e.target.value })}
                        placeholder="Module name"
                        aria-label="Module name"
                        aria-invalid={m.name.trim() === ""}
                      />
                      {!isOrdered(m) && (
                        <p className="mt-1 text-[11px] text-warning">Expect optimistic ≤ most likely ≤ pessimistic.</p>
                      )}
                    </td>
                    {(["opt", "likely", "pess"] as const).map((k) => (
                      <td key={k} className="px-2 py-2">
                        <NumberInput
                          value={m[k]}
                          step={100}
                          aria-label={`${m.name || "Module"} ${k}`}
                          onChange={(n) => patch(m.id, { [k]: n })}
                        />
                      </td>
                    ))}
                    <td className="px-2 py-2 text-right font-mono tabular-nums leading-9">
                      <Tooltip content={`± ${formatNumber(m.stdDev, 0)} LOC (σ = (pess − opt) / 6)`}>
                        <span tabIndex={0}>{formatNumber(m.expected, 0)}</span>
                      </Tooltip>
                    </td>
                    <td className="py-2 pl-1">
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label={`Delete ${m.name || "module"}`}
                        onClick={() =>
                          mutate((d) => {
                            d.estimation.loc.modules = d.estimation.loc.modules.filter((x) => x.id !== m.id);
                          })
                        }
                      >
                        <Trash />
                      </Button>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={4} className="py-2 pr-2 text-right font-medium">
                  Total LOC
                </td>
                <td className="px-2 py-2 text-right font-mono font-semibold tabular-nums">{formatNumber(r.totalLOC, 0)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      </SectionCard>

      <aside className="flex flex-col gap-4 xl:sticky xl:top-20 xl:self-start">
        <div className="card p-4">
          <ProductivityField
            id="loc-per-pm"
            label="Productivity"
            kind="loc"
            unit="LOC/PM"
            value={loc.locPerPM}
            onChange={(n) =>
              mutate((d) => {
                d.estimation.loc.locPerPM = n;
              })
            }
          />
        </div>
        <ResultCard label="Total size" value={r.totalLOC} format={fmt.int} unit="LOC" emphasis working={working.total} />
        <ResultCard label="Effort" value={r.effortPM} format={fmt.n(2)} unit="person-months" working={working.effort} />
        <ResultCard label="Cost" value={r.cost} format={fmt.money(c)} working={working.cost} />
        <ResultCard label="Cost per LOC" value={r.costPerLOC} format={fmt.n(2)} unit={c === "INR" ? "₹" : "$"} working={working.cpl} />
      </aside>
    </div>
  );
}
