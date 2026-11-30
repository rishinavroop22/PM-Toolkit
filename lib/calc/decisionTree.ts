// Make/Buy decision tree — SPEC §5.1g.
// leaf → its cost; chance → Σ probability × expected cost(child); decision → the cheapest child.
import type { DecisionNode } from "../types";
import { sum } from "./util";

const PROB_TOLERANCE = 1e-6;

export interface TreeIssue {
  nodeId: string;
  message: string;
}

/** Probabilities under every chance node must sum to 1; leaves need a cost; chance/decision need children. */
export function validateTree(node: DecisionNode, issues: TreeIssue[] = []): TreeIssue[] {
  if (node.kind === "leaf") {
    if (node.cost === undefined || !Number.isFinite(node.cost) || node.cost < 0)
      issues.push({ nodeId: node.id, message: `“${node.label}” needs a cost of 0 or more.` });
    return issues;
  }
  if (node.children.length === 0) {
    issues.push({ nodeId: node.id, message: `“${node.label}” has no branches.` });
    return issues;
  }
  if (node.kind === "chance") {
    const total = sum(node.children.map((c) => c.probability ?? 0));
    if (Math.abs(total - 1) > PROB_TOLERANCE)
      issues.push({
        nodeId: node.id,
        message: `Probabilities under “${node.label}” add up to ${total.toFixed(2)}, not 1.`,
      });
  }
  for (const c of node.children) validateTree(c, issues);
  return issues;
}

/** Expected cost of a node. Returns NaN for a malformed subtree. */
export function expectedCost(node: DecisionNode): number {
  switch (node.kind) {
    case "leaf":
      return node.cost ?? NaN;
    case "chance":
      if (node.children.length === 0) return NaN;
      return sum(node.children.map((c) => (c.probability ?? 0) * expectedCost(c)));
    case "decision": {
      if (node.children.length === 0) return NaN;
      return Math.min(...node.children.map(expectedCost));
    }
  }
}

export interface DecisionResult {
  options: { id: string; label: string; expectedCost: number }[];
  best: { id: string; label: string; expectedCost: number } | null;
  issues: TreeIssue[];
}

/** Evaluate the root decision: expected cost of every option and the cheapest one. */
export function evaluateDecision(root: DecisionNode): DecisionResult {
  const issues = validateTree(root);
  const options = root.children.map((c) => ({ id: c.id, label: c.label, expectedCost: expectedCost(c) }));
  const valid = options.filter((o) => Number.isFinite(o.expectedCost));
  const best = valid.length ? valid.reduce((a, b) => (b.expectedCost < a.expectedCost ? b : a)) : null;
  return { options, best, issues };
}
