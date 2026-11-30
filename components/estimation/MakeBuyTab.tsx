"use client";

import { useMemo } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CircleDot, GitFork, Plus, Split, Trash, Trophy } from "lucide-react";
import { useProject } from "@/components/common/useProject";
import { SectionCard } from "@/components/common/SectionCard";
import { NumberInput } from "@/components/common/NumberInput";
import { EmptyState } from "@/components/common/EmptyState";
import { Callout } from "@/components/common/Callout";
import { AnimatedNumber } from "@/components/common/AnimatedNumber";
import { fmt } from "@/components/common/fmt";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tooltip } from "@/components/ui/tooltip";
import { evaluateDecision, expectedCost, validateTree } from "@/lib/calc/decisionTree";
import { formatCurrency } from "@/lib/format";
import type { Currency, DecisionNode } from "@/lib/types";
import { cn, newId } from "@/lib/utils";

// ── Tree helpers (pure; operate on the Immer draft) ─────────────────────────
const leaf = (label: string, probability: number | undefined, cost: number): DecisionNode => ({
  id: newId("n_"),
  label,
  kind: "leaf",
  probability,
  cost,
  children: [],
});
const chance = (label: string, children: DecisionNode[], probability?: number): DecisionNode => ({
  id: newId("n_"),
  label,
  kind: "chance",
  probability,
  children,
});

/** Pressman's make/buy example (SPEC §10) as a starting point. */
export function pressmanTemplate(name: string): DecisionNode {
  return {
    id: newId("n_"),
    label: name || "Build or buy?",
    kind: "decision",
    children: [
      chance("Build", [leaf("Simple", 0.3, 380_000), leaf("Difficult", 0.7, 450_000)]),
      chance("Reuse", [
        leaf("Minor changes", 0.4, 275_000),
        chance("Major changes", [leaf("Simple", 0.2, 310_000), leaf("Complex", 0.8, 490_000)], 0.6),
      ]),
      chance("Buy", [leaf("Minor changes", 0.7, 210_000), leaf("Major changes", 0.3, 400_000)]),
      chance("Contract", [leaf("Without changes", 0.6, 350_000), leaf("With changes", 0.4, 500_000)]),
    ],
  };
}

function find(node: DecisionNode, id: string): DecisionNode | null {
  if (node.id === id) return node;
  for (const c of node.children) {
    const f = find(c, id);
    if (f) return f;
  }
  return null;
}
function findParent(node: DecisionNode, id: string): DecisionNode | null {
  for (const c of node.children) {
    if (c.id === id) return node;
    const f = findParent(c, id);
    if (f) return f;
  }
  return null;
}

// ── Component ──────────────────────────────────────────────────────────────
export function MakeBuyTab() {
  const { project, mutate } = useProject();
  const c = project.currency;
  const root = project.estimation.makeBuy;
  const result = useMemo(() => (root ? evaluateDecision(root) : null), [root]);

  if (!root || !result) {
    return (
      <EmptyState
        icon={GitFork}
        accent="var(--accent-estimation)"
        title="No make/buy decision yet"
        actions={
          <>
            <Button
              variant="primary"
              onClick={() =>
                mutate((d) => {
                  d.estimation.makeBuy = pressmanTemplate(`${d.name}: build or buy?`);
                })
              }
            >
              Start from Pressman&apos;s example
            </Button>
            <Button
              onClick={() =>
                mutate((d) => {
                  d.estimation.makeBuy = {
                    id: newId("n_"),
                    label: `${d.name}: build or buy?`,
                    kind: "decision",
                    children: [leaf("Build", undefined, 0), leaf("Buy", undefined, 0)],
                  };
                })
              }
            >
              <Plus /> Blank tree
            </Button>
          </>
        }
      >
        Lay out the options — build, reuse, buy or contract — with the chance of each outcome and what it would cost. The option with the lowest
        expected cost is highlighted.
      </EmptyState>
    );
  }

  const edit = (id: string, fn: (n: DecisionNode, parent: DecisionNode | null) => void) =>
    mutate((d) => {
      const r = d.estimation.makeBuy;
      if (!r) return;
      const n = find(r, id);
      if (n) fn(n, findParent(r, id));
    });
  const issuesById = new Map<string, string[]>();
  for (const i of result.issues) issuesById.set(i.nodeId, [...(issuesById.get(i.nodeId) ?? []), i.message]);
  const ranked = [...result.options].sort((a, b) => (Number.isFinite(a.expectedCost) ? a.expectedCost : Infinity) - (Number.isFinite(b.expectedCost) ? b.expectedCost : Infinity));
  const maxCost = Math.max(...result.options.map((o) => (Number.isFinite(o.expectedCost) ? o.expectedCost : 0)), 1);

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <SectionCard
        title="Decision tree"
        description="Each option is either a fixed cost or a chance node whose outcomes' probabilities add up to 1. Outcomes can split further."
        actions={
          <Button
            size="sm"
            variant="ghost"
            onClick={() =>
              mutate((d) => {
                delete d.estimation.makeBuy;
              })
            }
          >
            <Trash /> Clear tree
          </Button>
        }
      >
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <span className="grid size-7 shrink-0 place-items-center rounded-md bg-primary/12 text-primary-fg" title="Decision">
              <GitFork className="size-4" />
            </span>
            <Input value={root.label} onChange={(e) => edit(root.id, (n) => (n.label = e.target.value))} aria-label="Decision" className="font-medium" />
          </div>
          <ul className="flex flex-col gap-3 border-l-2 border-border pl-3 sm:ml-3.5 sm:pl-4">
            <AnimatePresence initial={false}>
              {root.children.map((opt) => (
                <NodeRow
                  key={opt.id}
                  node={opt}
                  parentKind="decision"
                  currency={c}
                  best={result.best?.id === opt.id}
                  issuesById={issuesById}
                  edit={edit}
                  depth={0}
                />
              ))}
            </AnimatePresence>
          </ul>
          <div>
            <Button size="sm" onClick={() => edit(root.id, (n) => n.children.push(leaf(`Option ${n.children.length + 1}`, undefined, 0)))}>
              <Plus /> Add option
            </Button>
          </div>
        </div>
      </SectionCard>

      <aside className="flex flex-col gap-4 xl:sticky xl:top-20 xl:self-start">
        {result.issues.length > 0 && (
          <Callout tone="warning" title="Fix the tree to compare every option">
            <ul className="list-disc pl-4">
              {result.issues.slice(0, 5).map((i) => (
                <li key={i.nodeId + i.message}>{i.message}</li>
              ))}
              {result.issues.length > 5 && <li>…and {result.issues.length - 5} more</li>}
            </ul>
          </Callout>
        )}
        <div className="card p-4">
          <p className="text-small font-medium text-muted">Expected cost by option</p>
          <ol className="mt-3 flex flex-col gap-3">
            {ranked.map((o) => {
              const ok = Number.isFinite(o.expectedCost) && validateTree(find(root, o.id)!).length === 0;
              const isBest = result.best?.id === o.id;
              return (
                <motion.li layout key={o.id} transition={{ type: "spring", stiffness: 500, damping: 40 }}>
                  <div className="flex items-baseline justify-between gap-2 text-[13px]">
                    <span className={cn("flex min-w-0 items-center gap-1.5 truncate", isBest && "font-semibold")}>
                      {isBest && <Trophy className="size-3.5 shrink-0 text-success" aria-label="Lowest expected cost" />}
                      {o.label || "Untitled option"}
                    </span>
                    <span className={cn("shrink-0 font-mono tabular-nums", !ok && "text-muted")}>
                      {Number.isFinite(o.expectedCost) ? <AnimatedNumber value={o.expectedCost} format={fmt.money(c)} /> : "—"}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2">
                    <motion.div
                      className={cn("h-full rounded-full", isBest ? "bg-success" : "bg-[var(--accent-estimation)]/60")}
                      initial={false}
                      animate={{ width: `${Number.isFinite(o.expectedCost) ? (o.expectedCost / maxCost) * 100 : 0}%` }}
                      transition={{ type: "spring", stiffness: 200, damping: 30 }}
                    />
                  </div>
                </motion.li>
              );
            })}
          </ol>
          {result.best && (
            <p className="mt-4 border-t border-border pt-3 text-[13px]">
              Choose <strong>{result.best.label}</strong> — the lowest expected cost at {formatCurrency(result.best.expectedCost, c)}.
            </p>
          )}
        </div>
        <p className="text-small font-normal text-muted">
          Expected cost = Σ probability × cost of each outcome, worked up from the leaves. A decision takes its cheapest option.
        </p>
      </aside>
    </div>
  );
}

type Edit = (id: string, fn: (n: DecisionNode, parent: DecisionNode | null) => void) => void;

function NodeRow({
  node,
  parentKind,
  currency,
  best,
  issuesById,
  edit,
  depth,
}: {
  node: DecisionNode;
  parentKind: "decision" | "chance";
  currency: Currency;
  best?: boolean;
  issuesById: Map<string, string[]>;
  edit: Edit;
  depth: number;
}) {
  const ev = expectedCost(node);
  const issues = issuesById.get(node.id);
  const isChance = node.kind === "chance";
  const probSum = isChance ? node.children.reduce((a, c) => a + (c.probability ?? 0), 0) : 1;

  const toChance = () =>
    edit(node.id, (n) => {
      const base = n.cost ?? 0;
      n.kind = "chance";
      delete n.cost;
      n.children = [leaf("Likely", 0.5, base), leaf("Unlikely", 0.5, base)];
    });
  const toLeaf = () =>
    edit(node.id, (n) => {
      const e = expectedCost(n);
      n.kind = "leaf";
      n.cost = Number.isFinite(e) ? Math.round(e) : 0;
      n.children = [];
    });
  const remove = () => edit(node.id, (_n, parent) => parent && (parent.children = parent.children.filter((x) => x.id !== node.id)));

  return (
    <motion.li
      initial={{ opacity: 0, x: -6 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.18 }}
      className="relative"
    >
      {/* connector tick from the parent's rail */}
      <span aria-hidden className="absolute -left-3 top-[18px] h-0.5 w-2 bg-border sm:-left-4 sm:w-3" />
      <div
        className={cn(
          "rounded-lg border bg-surface p-2.5 transition-colors",
          best ? "border-success/60 bg-success/5 shadow-[0_0_0_3px_color-mix(in_srgb,var(--success)_12%,transparent)]" : "border-border",
          issues && "border-warning/60",
        )}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Tooltip content={isChance ? "Chance node — outcomes with probabilities" : "Outcome with a fixed cost"}>
            <span
              tabIndex={0}
              className={cn(
                "grid size-7 shrink-0 place-items-center rounded-md",
                isChance ? "bg-warning/12 text-warning" : "bg-surface-2 text-muted",
              )}
            >
              {isChance ? <CircleDot className="size-4" /> : <span className="size-2.5 rounded-sm bg-current" />}
            </span>
          </Tooltip>
          <Input
            value={node.label}
            onChange={(e) => edit(node.id, (n) => (n.label = e.target.value))}
            aria-label={parentKind === "decision" ? "Option" : "Outcome"}
            placeholder={parentKind === "decision" ? "Option" : "Outcome"}
            className="min-w-[8rem] flex-1"
          />
          {parentKind === "chance" && (
            <NumberInput
              value={node.probability ?? 0}
              min={0}
              max={1}
              step={0.05}
              className="w-24"
              aria-label={`Probability of ${node.label || "outcome"}`}
              suffix="P"
              onChange={(n) => edit(node.id, (x) => (x.probability = n))}
            />
          )}
          {node.kind === "leaf" ? (
            <NumberInput
              value={node.cost ?? 0}
              min={0}
              step={10_000}
              className="w-36"
              aria-label={`Cost of ${node.label || "outcome"}`}
              suffix={currency === "INR" ? "₹" : "$"}
              onChange={(n) => edit(node.id, (x) => (x.cost = n))}
            />
          ) : (
            <span className="font-mono text-[13px] tabular-nums text-muted" title="Expected cost">
              E = {Number.isFinite(ev) ? formatCurrency(ev, currency) : "—"}
            </span>
          )}
          {best && (
            <Badge tone="success">
              <Trophy /> Lowest
            </Badge>
          )}
          <div className="ml-auto flex items-center">
            {node.kind === "leaf" ? (
              <Tooltip content="Split into outcomes with probabilities">
                <Button size="icon-sm" variant="ghost" aria-label={`Split ${node.label || "node"} into outcomes`} onClick={toChance}>
                  <Split />
                </Button>
              </Tooltip>
            ) : (
              <Tooltip content="Collapse to a single cost (its current expected cost)">
                <Button size="icon-sm" variant="ghost" aria-label={`Collapse ${node.label || "node"} to a single cost`} onClick={toLeaf}>
                  <span className="size-2.5 rounded-sm bg-current" />
                </Button>
              </Tooltip>
            )}
            <Button size="icon-sm" variant="ghost" aria-label={`Delete ${node.label || "node"}`} onClick={remove}>
              <Trash />
            </Button>
          </div>
        </div>
        {issues?.map((m) => (
          <p key={m} role="alert" className="mt-1.5 text-[11px] text-warning">
            {m}
          </p>
        ))}
      </div>

      {isChance && (
        <div className="mt-2 pl-1 sm:ml-3.5 sm:pl-4">
          <ul className="flex flex-col gap-2 border-l-2 border-dashed border-border pl-3 sm:pl-4">
            <AnimatePresence initial={false}>
              {node.children.map((ch) => (
                <NodeRow key={ch.id} node={ch} parentKind="chance" currency={currency} issuesById={issuesById} edit={edit} depth={depth + 1} />
              ))}
            </AnimatePresence>
          </ul>
          <div className="mt-2 flex flex-wrap items-center gap-3 pl-3 sm:pl-4">
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                edit(node.id, (n) => {
                  const left = Math.max(0, Math.round((1 - n.children.reduce((a, x) => a + (x.probability ?? 0), 0)) * 100) / 100);
                  n.children.push(leaf(`Outcome ${n.children.length + 1}`, left, 0));
                })
              }
            >
              <Plus /> Add outcome
            </Button>
            <span className={cn("font-mono text-[11px]", Math.abs(probSum - 1) > 1e-6 ? "text-warning" : "text-muted")}>
              ΣP = {probSum.toFixed(2)}
            </span>
          </div>
        </div>
      )}
    </motion.li>
  );
}
