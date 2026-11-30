// Effort distribution check (40-20-40) — SPEC §5.2d. Uses each phase's share of task budget.
import type { Phase, Task } from "../types";
import { safeDiv, sum } from "./util";

export type Bucket = "frontEnd" | "coding" | "testing";

export const BUCKET_OF: Record<Phase, Bucket> = {
  planning: "frontEnd",
  analysis: "frontEnd",
  design: "frontEnd",
  coding: "coding",
  testing: "testing",
  deployment: "testing",
};

export const BUCKET_LABELS: Record<Bucket, string> = {
  frontEnd: "Front end (planning, analysis, design)",
  coding: "Coding",
  testing: "Testing & deployment",
};

/** Pressman's 40-20-40 guideline. */
export const BUCKET_TARGET: Record<Bucket, number> = { frontEnd: 40, coding: 20, testing: 40 };

/** Detailed guideline ranges (% of effort). Analysis = requirements; testing includes deployment. */
export const PHASE_GUIDELINE: { key: string; label: string; phases: Phase[]; min: number; max: number }[] = [
  { key: "planning", label: "Planning", phases: ["planning"], min: 2, max: 3 },
  { key: "requirements", label: "Requirements analysis", phases: ["analysis"], min: 10, max: 25 },
  { key: "design", label: "Design", phases: ["design"], min: 20, max: 25 },
  { key: "coding", label: "Coding", phases: ["coding"], min: 15, max: 20 },
  { key: "testing", label: "Testing & deployment", phases: ["testing", "deployment"], min: 30, max: 40 },
];

/** A bucket more than this many points from its 40/20/40 target gets a note. */
export const BUCKET_TOLERANCE = 10;

export interface EffortSplitResult {
  total: number;
  byPhase: Record<Phase, { amount: number; pct: number }>;
  byBucket: Record<Bucket, { amount: number; pct: number; target: number; delta: number }>;
  detail: { key: string; label: string; pct: number; min: number; max: number; within: boolean }[];
  notes: string[];
}

export function computeEffortSplit(tasks: readonly Pick<Task, "phase" | "budget">[]): EffortSplitResult {
  const phases: Phase[] = ["planning", "analysis", "design", "coding", "testing", "deployment"];
  const total = sum(tasks.map((t) => t.budget));
  const pct = (amount: number) => safeDiv(amount, total) * 100;

  const byPhase = Object.fromEntries(
    phases.map((p) => {
      const amount = sum(tasks.filter((t) => t.phase === p).map((t) => t.budget));
      return [p, { amount, pct: pct(amount) }];
    }),
  ) as EffortSplitResult["byPhase"];

  const buckets: Bucket[] = ["frontEnd", "coding", "testing"];
  const byBucket = Object.fromEntries(
    buckets.map((b) => {
      const amount = sum(phases.filter((p) => BUCKET_OF[p] === b).map((p) => byPhase[p].amount));
      const p = pct(amount);
      return [b, { amount, pct: p, target: BUCKET_TARGET[b], delta: p - BUCKET_TARGET[b] }];
    }),
  ) as EffortSplitResult["byBucket"];

  const detail = PHASE_GUIDELINE.map((g) => {
    const p = sum(g.phases.map((ph) => byPhase[ph].pct));
    return { key: g.key, label: g.label, pct: p, min: g.min, max: g.max, within: p >= g.min && p <= g.max };
  });

  const notes: string[] = [];
  if (total > 0) {
    for (const b of buckets) {
      const { pct: p, target, delta } = byBucket[b];
      if (Math.abs(delta) > BUCKET_TOLERANCE)
        notes.push(
          `${BUCKET_LABELS[b]} is ${p.toFixed(0)}% of the budget — the guideline is about ${target}%. ` +
            (delta > 0 ? "Check whether this phase is over-planned." : "This phase may be under-planned."),
        );
    }
    const testing = detail.find((d) => d.key === "testing")!;
    // Skip if the bucket note above already flagged testing.
    if (testing.pct < testing.min && Math.abs(byBucket.testing.delta) <= BUCKET_TOLERANCE)
      notes.push(`Only ${testing.pct.toFixed(0)}% is set aside for testing; Pressman suggests 30–40%.`);
  }
  return { total, byPhase, byBucket, detail, notes };
}
