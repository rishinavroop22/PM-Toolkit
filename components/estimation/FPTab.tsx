"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, CircleHelp, Plus, Sparkles, Trash, ListChecks } from "lucide-react";
import { useProject } from "@/components/common/useProject";
import { ResultCard, type WorkingStep } from "@/components/common/ResultCard";
import { SectionCard } from "@/components/common/SectionCard";
import { ProductivityField } from "@/components/common/ProductivityField";
import { EmptyState } from "@/components/common/EmptyState";
import { AISkeleton, AISuggestButton } from "@/components/common/AISuggestButton";
import { AIDescribeDialog } from "@/components/common/AIDescribeDialog";
import { Callout } from "@/components/common/Callout";
import { fmt } from "@/components/common/fmt";
import { tm, tn } from "@/components/common/Tex";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tooltip } from "@/components/ui/tooltip";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { computeFP, FP_COMPLEXITIES, FP_TYPE_LABELS, FP_TYPES, FP_WEIGHTS, GSC } from "@/lib/calc/fp";
import type { FPComplexity, FPItem, FPType } from "@/lib/types";
import { newId } from "@/lib/utils";
import { postAI, useAIAction } from "@/lib/ai/useAI";
import type { FPSuggestOutput, FPSuggestRequest } from "@/lib/ai/schemas";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const COMPLEXITY_LABEL: Record<FPComplexity, string> = { simple: "Simple", average: "Average", complex: "Complex" };

export function FPTab() {
  const { project, mutate } = useProject();
  const fp = project.estimation.fp;
  const c = project.currency;
  const r = useMemo(() => computeFP({ ...fp, laborRatePerPM: project.laborRatePerPM }), [fp, project.laborRatePerPM]);

  const addItem = (type: FPType) =>
    mutate((d) => {
      d.estimation.fp.items.push({ id: newId("fp_"), name: "", type, complexity: "average", source: "manual", approved: true });
    });
  const patchItem = (id: string, patch: Partial<FPItem>) =>
    mutate((d) => {
      const it = d.estimation.fp.items.find((i) => i.id === id);
      if (it) Object.assign(it, patch);
    });
  const removeItem = (id: string) =>
    mutate((d) => {
      d.estimation.fp.items = d.estimation.fp.items.filter((i) => i.id !== id);
    });
  const unapproved = fp.items.filter((i) => !i.approved).length;

  // ── AI: FP counting assistant (SPEC §6.1) ──
  const [askOpen, setAskOpen] = useState(false);
  const [gscHints, setGscHints] = useState<FPSuggestOutput["gscSuggestions"]>([]);
  const [assumptions, setAssumptions] = useState<string[]>([]);
  const [fresh, setFresh] = useState<Map<string, number>>(new Map());
  const [suggest, suggesting] = useAIAction(
    (description: string) =>
      postAI<FPSuggestOutput>("fp-suggest", {
        description,
        type: project.type,
        existingItems: fp.items.map((i) => `${i.type}: ${i.name}`),
      } satisfies FPSuggestRequest),
    (out) => {
      const added = out.items.map((it) => ({ ...it, id: newId("fp_"), source: "ai" as const, approved: false }));
      mutate((d) => {
        d.estimation.fp.items.push(...added);
      });
      setFresh(new Map(added.map((a, i) => [a.id, i])));
      setGscHints(out.gscSuggestions.filter((g) => g.index >= 0 && g.index < 14));
      setAssumptions(out.assumptions);
      setAskOpen(false);
      toast.success(`${added.length} items suggested`, { description: "Review them, then approve — drafts aren't counted yet." });
    },
  );
  const applyGsc = (hints: FPSuggestOutput["gscSuggestions"]) => {
    mutate((d) => {
      hints.forEach((h) => (d.estimation.fp.gsc[h.index] = h.rating));
    });
    setGscHints((prev) => prev.filter((p) => !hints.includes(p)));
  };
  const aiButton = (label: string) => <AISuggestButton label={label} onClick={() => setAskOpen(true)} loading={suggesting} />;
  const askDialog = (
    <AIDescribeDialog
      open={askOpen}
      onOpenChange={setAskOpen}
      title="Suggest function point items"
      explainer="The assistant reads the description and proposes inputs, outputs, inquiries and files, plus ratings for the system characteristics."
      initial={project.description}
      submitLabel="Suggest items"
      loading={suggesting}
      onSubmit={suggest}
    />
  );

  const ufpTerms = r.rows.flatMap((row) =>
    FP_COMPLEXITIES.filter((cx) => row.counts[cx] > 0).map((cx) => `${row.counts[cx]}\\times${FP_WEIGHTS[row.type][cx]}`),
  );
  const working: Record<string, WorkingStep[]> = {
    ufp: [
      { label: "Each counted item × its weight, summed", tex: `UFP = \\sum \\text{count} \\times \\text{weight}` },
      { tex: `= ${ufpTerms.join(" + ") || "0"} = ${tn(r.ufp, 0)}` },
    ],
    vaf: [
      { tex: `VAF = 0.65 + 0.01 \\times \\sum F_i` },
      { tex: `= 0.65 + 0.01 \\times ${tn(r.sumFi, 0)} = ${tn(r.vaf, 2)}` },
    ],
    fp: [{ tex: `FP = UFP \\times VAF = ${tn(r.ufp, 0)} \\times ${tn(r.vaf, 2)} = ${tn(r.fp, 2)}` }],
    effort: [
      { tex: `E = \\dfrac{FP}{\\text{FP per PM}} = \\dfrac{${tn(r.fp, 2)}}{${tn(fp.fpPerPM, 2)}} = ${tn(r.effortPM, 2)}\\ \\text{PM}` },
    ],
    cost: [{ tex: `\\text{Cost} = E \\times \\text{rate} = ${tn(r.effortPM, 2)} \\times ${tm(project.laborRatePerPM, c)} = ${tm(r.cost, c)}` }],
    cpf: [{ tex: `\\text{Cost per FP} = \\dfrac{${tm(r.cost, c)}}{${tn(r.fp, 2)}} = ${tm(r.costPerFP, c)}` }],
  };

  if (fp.items.length === 0) {
    return (
      <EmptyState
        icon={ListChecks}
        accent="var(--accent-estimation)"
        title="No function point items yet"
        actions={
          <>
            <Button onClick={() => addItem("EI")}>
              <Plus /> Add manually
            </Button>
            {aiButton("Suggest with AI")}
          </>
        }
      >
        List the inputs, outputs, inquiries and files the system has — each one is counted and weighted.
        {askDialog}
      </EmptyState>
    );
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex min-w-0 flex-col gap-6">
        {unapproved > 0 && (
          <Callout
            tone="info"
            title={`${unapproved} AI-suggested item${unapproved > 1 ? "s" : ""} waiting for approval`}
            action={
              <Button
                size="sm"
                onClick={() =>
                  mutate((d) => {
                    d.estimation.fp.items.forEach((i) => (i.approved = true));
                  })
                }
              >
                <Check /> Approve all
              </Button>
            }
          >
            Unapproved items are shown faded and are not counted.
          </Callout>
        )}

        <SectionCard
          title="Counted items"
          description="Every item is listed by name so you can see exactly what was counted. Only approved items count."
          actions={aiButton("Suggest from description")}
        >
          {suggesting && <AISkeleton rows={4} className="mb-5" />}
          {assumptions.length > 0 && (
            <Callout tone="info" title="Assumptions the assistant made" className="mb-5">
              <ul className="list-disc pl-4">
                {assumptions.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </Callout>
          )}
          <div className="flex flex-col gap-5">
            {FP_TYPES.map((type) => {
              const items = fp.items.filter((i) => i.type === type);
              return (
                <div key={type}>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 text-[13px] font-semibold">
                      <span className="rounded-md bg-estimation/12 px-1.5 py-0.5 font-mono text-[11px] text-estimation">{type}</span>
                      {FP_TYPE_LABELS[type]}
                      <span className="font-mono text-small text-muted">{items.filter((i) => i.approved).length}</span>
                    </h3>
                    <Button size="sm" variant="ghost" onClick={() => addItem(type)} aria-label={`Add ${FP_TYPE_LABELS[type]} item`}>
                      <Plus /> Add
                    </Button>
                  </div>
                  <ul className="flex flex-col gap-1.5">
                    <AnimatePresence initial={false}>
                      {items.map((it) => (
                        <motion.li
                          key={it.id}
                          layout="position"
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: it.approved ? 1 : 0.6, y: 0 }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.18, delay: fresh.has(it.id) ? (fresh.get(it.id) ?? 0) * 0.05 : 0 }}
                          className={cn(
                            "flex items-center gap-2 rounded-lg",
                            !it.approved && "border border-dashed border-ai/40 p-1",
                          )}
                        >
                          <Input
                            value={it.name}
                            onChange={(e) => patchItem(it.id, { name: e.target.value })}
                            placeholder="Name this item (e.g. Place order)"
                            aria-label={`${type} item name`}
                            aria-invalid={it.name.trim() === ""}
                            className="min-w-0 flex-1"
                          />
                          {it.source === "ai" && (
                            <Tooltip content={it.reason ?? "Suggested by AI"}>
                              <Badge tone="ai" tabIndex={0}>
                                <Sparkles /> AI
                              </Badge>
                            </Tooltip>
                          )}
                          <Select value={it.complexity} onValueChange={(v) => patchItem(it.id, { complexity: v as FPComplexity })}>
                            <SelectTrigger className="w-32 shrink-0" aria-label={`Complexity of ${it.name || type}`}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {FP_COMPLEXITIES.map((cx) => (
                                <SelectItem key={cx} value={cx}>
                                  {COMPLEXITY_LABEL[cx]} · {FP_WEIGHTS[type][cx]}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {!it.approved && (
                            <Button size="icon-sm" variant="ghost" className="text-success" aria-label="Approve item" onClick={() => patchItem(it.id, { approved: true })}>
                              <Check />
                            </Button>
                          )}
                          <Button size="icon-sm" variant="ghost" aria-label={`Delete ${it.name || "item"}`} onClick={() => removeItem(it.id)}>
                            <Trash />
                          </Button>
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                  {items.length === 0 && <p className="text-small font-normal text-muted">None counted.</p>}
                </div>
              );
            })}
          </div>
        </SectionCard>

        <SectionCard title="Counts × weights" description="Built automatically from the approved items above.">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-[13px]">
              <caption className="sr-only">Function point counts by type and complexity</caption>
              <thead>
                <tr className="border-b border-border text-left text-small text-muted">
                  <th className="py-2 pr-3 font-medium">Type</th>
                  {FP_COMPLEXITIES.map((cx) => (
                    <th key={cx} className="px-3 py-2 text-right font-medium">
                      {COMPLEXITY_LABEL[cx]}
                    </th>
                  ))}
                  <th className="py-2 pl-3 text-right font-medium">Weighted</th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums">
                {r.rows.map((row) => (
                  <tr key={row.type} className="border-b border-border/60">
                    <td className="py-2 pr-3 font-sans">{row.type}</td>
                    {FP_COMPLEXITIES.map((cx) => (
                      <td key={cx} className="px-3 py-2 text-right">
                        <span className={row.counts[cx] ? "" : "text-muted/60"}>
                          {row.counts[cx]} <span className="text-muted">× {FP_WEIGHTS[row.type][cx]}</span>
                        </span>
                      </td>
                    ))}
                    <td className="py-2 pl-3 text-right font-semibold">{row.weighted}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={4} className="py-2 pr-3 text-right font-medium">
                    UFP
                  </td>
                  <td className="py-2 pl-3 text-right font-mono font-semibold tabular-nums">{r.ufp}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </SectionCard>

        <SectionCard
          title="General system characteristics"
          description="Rate each from 0 (no influence) to 5 (essential)."
          actions={
            <>
              {gscHints.length > 0 && (
                <Button size="sm" variant="ghost" className="text-ai" onClick={() => applyGsc(gscHints)}>
                  <Sparkles /> Apply {gscHints.length} AI rating{gscHints.length > 1 ? "s" : ""}
                </Button>
              )}
              <span className="font-mono text-small text-muted">ΣFi = {r.sumFi}</span>
            </>
          }
        >
          <ul className="grid gap-x-8 gap-y-3 md:grid-cols-2">
            {GSC.map((g, i) => (
              <li key={g.name} className="flex min-w-0 items-center gap-3">
                <label htmlFor={`gsc-${i}`} className="flex min-w-0 flex-1 items-center gap-1.5 text-[13px]">
                  <span className="w-5 shrink-0 font-mono text-small text-muted">{i + 1}</span>
                  <span className="truncate">{g.name}</span>
                  <Tooltip content={g.help}>
                    <button type="button" className="shrink-0 rounded text-muted hover:text-text" aria-label={`About ${g.name}`}>
                      <CircleHelp className="size-3.5" />
                    </button>
                  </Tooltip>
                </label>
                <input
                  id={`gsc-${i}`}
                  type="range"
                  min={0}
                  max={5}
                  step={1}
                  value={fp.gsc[i] ?? 0}
                  onChange={(e) =>
                    mutate((d) => {
                      d.estimation.fp.gsc[i] = Number(e.target.value);
                    })
                  }
                  className="w-20 accent-[var(--primary)] sm:w-28"
                />
                <span className="w-4 text-right font-mono text-[13px] tabular-nums">{fp.gsc[i] ?? 0}</span>
                {(() => {
                  const h = gscHints.find((x) => x.index === i);
                  return h ? (
                    <Tooltip content={h.reason}>
                      <button
                        type="button"
                        onClick={() => applyGsc([h])}
                        aria-label={`Apply AI rating ${h.rating} for ${g.name}`}
                        className="rounded-md border border-dashed border-ai/50 px-1.5 font-mono text-[11px] text-ai hover:bg-ai/10"
                      >
                        AI {h.rating}
                      </button>
                    </Tooltip>
                  ) : gscHints.length > 0 ? (
                    <span className="w-[38px]" aria-hidden />
                  ) : null;
                })()}
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>

      <aside className="flex flex-col gap-4 xl:sticky xl:top-20 xl:self-start">
        <div className="card p-4">
          <ProductivityField
            id="fp-per-pm"
            label="Productivity"
            kind="fp"
            unit="FP/PM"
            value={fp.fpPerPM}
            onChange={(n) =>
              mutate((d) => {
                d.estimation.fp.fpPerPM = n;
              })
            }
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <ResultCard label="UFP" value={r.ufp} format={fmt.int} working={working.ufp} />
          <ResultCard label="VAF" value={r.vaf} format={fmt.ratio(2)} working={working.vaf} />
        </div>
        <ResultCard label="Function points" value={r.fp} format={fmt.n(2)} unit="FP" emphasis working={working.fp} />
        <ResultCard label="Effort" value={r.effortPM} format={fmt.n(2)} unit="person-months" working={working.effort} />
        <ResultCard label="Cost" value={r.cost} format={fmt.money(c)} working={working.cost} />
        <ResultCard label="Cost per FP" value={r.costPerFP} format={fmt.money(c)} working={working.cpf} />
      </aside>
      {askDialog}
    </div>
  );
}
