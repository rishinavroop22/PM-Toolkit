"use client";

import { useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { Check, GripHorizontal, Plus, ShieldExclamationPoint, Sparkles, Trash } from "lucide-react";
import { useProject } from "@/components/common/useProject";
import { SectionCard } from "@/components/common/SectionCard";
import { ResultCard } from "@/components/common/ResultCard";
import { NumberInput } from "@/components/common/NumberInput";
import { Segmented } from "@/components/common/Segmented";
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
import { IMPACT_LEVELS, RISK_CATEGORIES, riskExposure } from "@/lib/calc/risk";
import { deriveProject, deriveRisks } from "@/lib/derive";
import { formatCurrency } from "@/lib/format";
import type { Risk, RiskCategory, RiskStatus } from "@/lib/types";
import { cn, newId, nowISO } from "@/lib/utils";
import { postAI, useAIAction } from "@/lib/ai/useAI";
import { risksRequest } from "@/lib/ai/requests";
import type { RisksSuggestOutput } from "@/lib/ai/schemas";
import { toast } from "sonner";
import { STATUS_LABEL, newRisk, setRiskStatus } from "./shared";

export function RiskTable() {
  const { project, mutate } = useProject();
  const c = project.currency;
  const ex = useMemo(() => deriveRisks(project), [project]);
  const drafts = project.risks.filter((r) => !r.approved);
  const cutoff = Math.min(project.riskCutoff, ex.sorted.length);
  const rowRefs = useRef<(HTMLTableRowElement | null)[]>([]);
  const [dragging, setDragging] = useState(false);

  const setCutoff = (n: number) =>
    mutate((d) => {
      d.riskCutoff = Math.max(0, Math.min(n, ex.sorted.length));
    });
  const patch = (id: string, p: Partial<Risk>) =>
    mutate((d) => {
      const r = d.risks.find((x) => x.id === id);
      if (r) Object.assign(r, p);
    });

  /** Pointer drag: cutoff = number of rows whose vertical midpoint is above the pointer. */
  const onPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setDragging(true);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    const y = e.clientY;
    let n = 0;
    rowRefs.current.slice(0, ex.sorted.length).forEach((row) => {
      if (!row) return;
      const r = row.getBoundingClientRect();
      if (r.top + r.height / 2 < y) n++;
    });
    if (n !== cutoff) setCutoff(n);
  };

  // ── AI: risk suggestions (SPEC §6.2) — added as unapproved drafts, never counted until approved ──
  const [askOpen, setAskOpen] = useState(false);
  const [fresh, setFresh] = useState<Map<string, number>>(new Map());
  const [suggest, suggesting] = useAIAction(
    (description: string) => postAI<RisksSuggestOutput>("risks-suggest", risksRequest(project, deriveProject(project), description)),
    (out) => {
      const at = nowISO();
      const added: Risk[] = out.risks.map((x) => ({
        id: newId("r_"),
        title: x.title,
        category: x.category,
        probability: Math.round(x.probability * 100) / 100,
        costImpact: Math.round(x.costImpactEstimate),
        impactLevel: x.impactLevel as Risk["impactLevel"],
        status: "open",
        statusHistory: [{ status: "open", at }],
        rmmm: { mitigation: "", monitoring: "", management: "" },
        source: "ai",
        approved: false,
        reason: x.reason,
      }));
      mutate((d) => {
        d.risks.push(...added);
      });
      setFresh(new Map(added.map((a, i) => [a.id, i])));
      setAskOpen(false);
      toast.success(`${added.length} risks suggested`, { description: "Drafts aren't counted in exposure or the quote until approved." });
    },
  );
  const aiButton = <AISuggestButton label="Suggest risks" size="sm" onClick={() => setAskOpen(true)} loading={suggesting} />;
  const askDialog = (
    <AIDescribeDialog
      open={askOpen}
      onOpenChange={setAskOpen}
      title="Suggest risks"
      explainer="The assistant uses the description plus your agreed effort, schedule and team size to propose risks with probability, impact and a rough cost."
      initial={project.description}
      submitLabel="Suggest risks"
      loading={suggesting}
      onSubmit={suggest}
    />
  );

  if (project.risks.length === 0) {
    return (
      <EmptyState
        icon={ShieldExclamationPoint}
        accent="var(--accent-risks)"
        title="No risks identified yet"
        actions={
          <>
            <Button
              onClick={() =>
                mutate((d) => {
                  d.risks.push(newRisk());
                })
              }
            >
              <Plus /> Add manually
            </Button>
            <AISuggestButton label="Suggest risks" onClick={() => setAskOpen(true)} loading={suggesting} />
          </>
        }
      >
        List what could go wrong, how likely it is and what it would cost — exposure drives the contingency in the quote.
        {suggesting && <AISkeleton rows={3} className="mt-5" />}
        {askDialog}
      </EmptyState>
    );
  }

  const renderRow = (r: Risk, i: number | null) => {
    const re = riskExposure(r);
    return (
      <motion.tr
        key={r.id}
        layout="position"
        initial={fresh.has(r.id) ? { opacity: 0, y: 6 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 500, damping: 40, delay: fresh.has(r.id) ? (fresh.get(r.id) ?? 0) * 0.06 : 0 }}
        ref={i === null ? undefined : (el) => void (rowRefs.current[i] = el)}
        className={cn(
          "border-b border-border/60 align-middle",
          i !== null && i >= cutoff && "bg-surface-2/40",
          !r.approved && "opacity-60 [&_td]:border-dashed",
        )}
      >
        <td className="py-2 pl-5 pr-2 font-mono text-small text-muted">{i === null ? "—" : i + 1}</td>
        <td className="px-2 py-2">
          <div className="flex items-center gap-2">
            <Input value={r.title} onChange={(e) => patch(r.id, { title: e.target.value })} placeholder="What could go wrong?" aria-label="Risk" aria-invalid={r.title.trim() === ""} />
            {r.source === "ai" && (
              <Tooltip content={r.reason ?? "Suggested by AI"}>
                <Badge tone="ai" tabIndex={0}>
                  <Sparkles /> AI
                </Badge>
              </Tooltip>
            )}
          </div>
        </td>
        <td className="px-2 py-2">
          <Select value={r.category} onValueChange={(v) => patch(r.id, { category: v as RiskCategory })}>
            <SelectTrigger aria-label="Category" title={RISK_CATEGORIES[r.category]} className="whitespace-nowrap [&>span]:truncate">
              <SelectValue>{RISK_CATEGORIES[r.category]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(RISK_CATEGORIES) as RiskCategory[]).map((k) => (
                <SelectItem key={k} value={k}>
                  {k} · {RISK_CATEGORIES[k]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </td>
        <td className="px-2 py-2">
          <NumberInput
            value={Math.round(r.probability * 1000) / 10}
            max={100}
            step={5}
            suffix="%"
            aria-label="Probability"
            onChange={(n) => patch(r.id, { probability: n / 100 })}
          />
        </td>
        <td className="px-2 py-2">
          <Select value={String(r.impactLevel)} onValueChange={(v) => patch(r.id, { impactLevel: Number(v) as Risk["impactLevel"] })}>
            <SelectTrigger aria-label="Impact level">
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
        </td>
        <td className="px-2 py-2">
          <NumberInput value={r.costImpact} step={10000} aria-label="Cost impact" onChange={(n) => patch(r.id, { costImpact: n })} />
        </td>
        <td className="px-2 py-2 text-right font-mono font-semibold tabular-nums">{formatCurrency(re, c)}</td>
        <td className="px-2 py-2">
          <Select value={r.status} onValueChange={(v) => mutate((d) => setRiskStatus(d, r.id, v as RiskStatus))}>
            <SelectTrigger aria-label="Status">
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
        </td>
        <td className="py-2 pr-5">
          <div className="flex justify-end gap-1">
            {!r.approved && (
              <Button size="icon-sm" variant="ghost" className="text-success" aria-label="Approve risk" onClick={() => patch(r.id, { approved: true })}>
                <Check />
              </Button>
            )}
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label={`Delete ${r.title || "risk"}`}
              onClick={() =>
                mutate((d) => {
                  const idx = ex.sorted.findIndex((x) => x.id === r.id);
                  d.risks = d.risks.filter((x) => x.id !== r.id);
                  if (idx !== -1 && idx < d.riskCutoff) d.riskCutoff -= 1;
                })
              }
            >
              <Trash />
            </Button>
          </div>
        </td>
      </motion.tr>
    );
  };

  const cutoffRow = (
    <tr key="__cutoff" aria-hidden={false}>
      <td colSpan={9} className="p-0">
        <div className="relative flex h-7 items-center px-5">
          <span className="absolute inset-x-5 top-1/2 h-0.5 -translate-y-1/2 rounded bg-risks" />
          <button
            type="button"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={() => setDragging(false)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
              e.preventDefault();
              setCutoff(cutoff + (e.key === "ArrowUp" ? -1 : 1));
            }}
            aria-label={`Cutoff line after risk ${cutoff}. Use arrow keys to move.`}
            className={cn(
              "relative mx-auto flex cursor-grab touch-none items-center gap-2 rounded-full border border-risks/50 bg-surface px-3 py-0.5 text-[11px] font-medium text-risks shadow-sm",
              dragging && "cursor-grabbing",
            )}
          >
            <GripHorizontal className="size-3.5" />
            Cutoff — above: managed with RMMM · below: watched
          </button>
        </div>
      </td>
    </tr>
  );

  const rows: React.ReactNode[] = [];
  ex.sorted.forEach((r, i) => {
    if (i === cutoff) rows.push(cutoffRow);
    rows.push(renderRow(r, i));
  });
  if (cutoff >= ex.sorted.length) rows.push(cutoffRow);
  drafts.forEach((r) => rows.push(renderRow(r, null)));

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <ResultCard
          label="Contingency (managed exposure)"
          value={ex.managedExposure}
          format={fmt.money(c)}
          emphasis
          hint={`${ex.managed.length} managed risk${ex.managed.length === 1 ? "" : "s"} above the cutoff — added to the quote`}
          working={[
            { tex: `RE = P \\times C` },
            {
              tex:
                `\\sum_{\\text{managed}} RE = ` +
                (ex.managed.map((r) => `${tn(r.probability, 2)} \\times ${tm(r.costImpact, c)}`).join(" + ") || "0") +
                ` = ${tm(ex.managedExposure, c)}`,
            },
          ]}
        />
        <ResultCard label="Total exposure (all risks)" value={ex.totalExposure} format={fmt.money(c)} />
        <ResultCard label="Risks counted" value={ex.sorted.length} format={fmt.int} hint={drafts.length ? `${drafts.length} AI draft(s) not counted` : "All approved"} />
      </div>

      <SectionCard
        title="Risk table"
        description="RE = probability × cost impact. Drag the cutoff line (or focus it and use the arrow keys)."
        actions={
          <>
            <Segmented
              label="Sort risks"
              value={project.riskSort ?? "exposure"}
              onChange={(v) =>
                mutate((d) => {
                  d.riskSort = v;
                })
              }
              options={[
                { value: "exposure", label: "By exposure" },
                { value: "pressman", label: "Probability, then impact" },
              ]}
            />
            {aiButton}
            <Button
              size="sm"
              onClick={() =>
                mutate((d) => {
                  d.risks.push(newRisk());
                })
              }
            >
              <Plus /> Add risk
            </Button>
          </>
        }
        bodyClassName="px-0"
      >
        {(drafts.length > 0 || suggesting) && (
          <div className="px-5 pb-4">
            {suggesting ? (
              <AISkeleton rows={3} />
            ) : (
              <Callout
                tone="info"
                title={`${drafts.length} AI-suggested risk${drafts.length === 1 ? "" : "s"} awaiting review`}
                action={
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      mutate((d) => {
                        d.risks.forEach((x) => (x.approved = true));
                      })
                    }
                  >
                    <Check /> Approve all
                  </Button>
                }
              >
                Drafts sit at the bottom of the table and aren&apos;t counted in exposure, contingency or the quote. Edit them, then approve the ones that apply. Hover the AI badge for the reasoning.
              </Callout>
            )}
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1180px] text-[13px]">
            <caption className="sr-only">Risks sorted with the managed/watched cutoff</caption>
            <thead>
              <tr className="border-b border-border text-left text-small text-muted">
                <th className="w-10 py-2 pl-5 pr-2 font-medium">#</th>
                <th className="px-2 py-2 font-medium">Risk</th>
                <th className="w-48 px-2 py-2 font-medium">Category</th>
                <th className="w-24 px-2 py-2 font-medium">Probability</th>
                <th className="w-40 px-2 py-2 font-medium">Impact</th>
                <th className="w-32 px-2 py-2 font-medium">Cost impact</th>
                <th className="w-28 px-2 py-2 text-right font-medium">RE</th>
                <th className="w-36 px-2 py-2 font-medium">Status</th>
                <th className="w-20 pr-5" />
              </tr>
            </thead>
            <tbody onPointerMove={onPointerMove} onPointerUp={() => setDragging(false)}>{rows}</tbody>
          </table>
        </div>
      </SectionCard>
      {askDialog}
    </div>
  );
}
