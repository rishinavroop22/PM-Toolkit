// Critical Path Method — SPEC §5.2a/b.
import type { DurationUnit, ID, Task } from "../types";

type TaskLike = Pick<Task, "id" | "duration" | "dependsOn">;

export type ValidationIssue =
  | { kind: "selfDependency"; taskId: ID }
  | { kind: "unknownDependency"; taskId: ID; dependsOn: ID }
  | { kind: "cycle"; cycle: ID[] };

/**
 * Find one dependency cycle, returned in dependency order starting from the first task (in input
 * order) that lies on it: A dependsOn B, B dependsOn A → [A, B]. Returns null if the graph is acyclic.
 * Self-dependencies are reported separately by validateTasks and skipped here.
 */
export function findCycle(tasks: readonly TaskLike[]): ID[] | null {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const state = new Map<ID, 0 | 1 | 2>(); // 0 unvisited, 1 on stack, 2 done
  const stack: ID[] = [];

  const visit = (id: ID): ID[] | null => {
    state.set(id, 1);
    stack.push(id);
    for (const dep of byId.get(id)?.dependsOn ?? []) {
      if (dep === id || !byId.has(dep)) continue;
      const s = state.get(dep) ?? 0;
      if (s === 1) return stack.slice(stack.indexOf(dep));
      if (s === 0) {
        const found = visit(dep);
        if (found) return found;
      }
    }
    stack.pop();
    state.set(id, 2);
    return null;
  };

  for (const t of tasks) {
    if ((state.get(t.id) ?? 0) === 0) {
      const found = visit(t.id);
      if (found) return found;
    }
  }
  return null;
}

export function validateTasks(tasks: readonly TaskLike[]): ValidationIssue[] {
  const ids = new Set(tasks.map((t) => t.id));
  const issues: ValidationIssue[] = [];
  for (const t of tasks) {
    for (const d of t.dependsOn) {
      if (d === t.id) issues.push({ kind: "selfDependency", taskId: t.id });
      else if (!ids.has(d)) issues.push({ kind: "unknownDependency", taskId: t.id, dependsOn: d });
    }
  }
  const cycle = findCycle(tasks);
  if (cycle) issues.push({ kind: "cycle", cycle });
  return issues;
}

/** Kahn's algorithm, stable with respect to input order. Assumes the graph is acyclic. */
export function topologicalOrder(tasks: readonly TaskLike[]): ID[] {
  const ids = new Set(tasks.map((t) => t.id));
  const indeg = new Map<ID, number>();
  const succ = new Map<ID, ID[]>();
  for (const t of tasks) {
    indeg.set(t.id, 0);
    succ.set(t.id, []);
  }
  for (const t of tasks)
    for (const d of new Set(t.dependsOn)) {
      if (d === t.id || !ids.has(d)) continue;
      indeg.set(t.id, (indeg.get(t.id) ?? 0) + 1);
      succ.get(d)!.push(t.id);
    }
  const order: ID[] = [];
  const ready = tasks.filter((t) => indeg.get(t.id) === 0).map((t) => t.id);
  while (ready.length) {
    const id = ready.shift()!;
    order.push(id);
    for (const s of succ.get(id)!) {
      indeg.set(s, indeg.get(s)! - 1);
      if (indeg.get(s) === 0) ready.push(s);
    }
  }
  return order;
}

export interface CPMTask {
  id: ID;
  duration: number;
  ES: number;
  EF: number;
  LS: number;
  LF: number;
  slack: number;
  critical: boolean;
}

export type CPMResult =
  | {
      ok: true;
      tasks: Record<ID, CPMTask>;
      order: ID[]; // topological
      duration: number; // max(EF)
      criticalPaths: ID[][];
      criticalEdges: [ID, ID][]; // [predecessor, successor]
    }
  | { ok: false; issues: ValidationIssue[] };

const EPS = 1e-9;

export function computeCPM(tasks: readonly TaskLike[]): CPMResult {
  const issues = validateTasks(tasks);
  if (issues.length) return { ok: false, issues };

  const order = topologicalOrder(tasks);
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const preds = new Map<ID, ID[]>();
  const succs = new Map<ID, ID[]>();
  for (const t of tasks) {
    preds.set(t.id, [...new Set(t.dependsOn)]);
    succs.set(t.id, []);
  }
  for (const t of tasks) for (const d of preds.get(t.id)!) succs.get(d)!.push(t.id);

  const r: Record<ID, CPMTask> = {};
  // Forward pass: ES = max(EF of predecessors) (0 if none), EF = ES + duration
  for (const id of order) {
    const t = byId.get(id)!;
    const ES = Math.max(0, ...preds.get(id)!.map((p) => r[p].EF));
    r[id] = { id, duration: t.duration, ES, EF: ES + t.duration, LS: 0, LF: 0, slack: 0, critical: false };
  }
  const duration = Math.max(0, ...order.map((id) => r[id].EF));

  // Backward pass: LF = min(LS of successors) (project duration if none), LS = LF − duration
  for (const id of [...order].reverse()) {
    const s = succs.get(id)!;
    const LF = s.length ? Math.min(...s.map((x) => r[x].LS)) : duration;
    r[id].LF = LF;
    r[id].LS = LF - r[id].duration;
    r[id].slack = r[id].LS - r[id].ES;
    r[id].critical = Math.abs(r[id].slack) < EPS;
  }

  // Critical edges: both ends critical and the successor starts exactly when the predecessor ends.
  const criticalEdges: [ID, ID][] = [];
  for (const id of order)
    for (const s of succs.get(id)!)
      if (r[id].critical && r[s].critical && Math.abs(r[id].EF - r[s].ES) < EPS) criticalEdges.push([id, s]);

  // Enumerate start→end chains along critical edges (supports multiple critical paths).
  const next = new Map<ID, ID[]>();
  const hasCritPred = new Set<ID>();
  for (const [a, b] of criticalEdges) {
    next.set(a, [...(next.get(a) ?? []), b]);
    hasCritPred.add(b);
  }
  const criticalPaths: ID[][] = [];
  const MAX_PATHS = 50;
  const walk = (id: ID, path: ID[]) => {
    if (criticalPaths.length >= MAX_PATHS) return;
    const n = next.get(id) ?? [];
    if (n.length === 0) {
      if (Math.abs(r[id].EF - duration) < EPS) criticalPaths.push(path);
      return;
    }
    for (const x of n) walk(x, [...path, x]);
  };
  for (const id of order) if (r[id].critical && r[id].ES < EPS && !hasCritPred.has(id)) walk(id, [id]);

  return { ok: true, tasks: r, order, duration, criticalPaths, criticalEdges };
}

/** Calendar date (YYYY-MM-DD) that is `offset` duration units after the project start. */
export function offsetToDate(startDate: string, offset: number, unit: DurationUnit): string {
  const d = new Date(startDate.slice(0, 10) + "T00:00:00Z");
  const days = unit === "weeks" ? offset * 7 : offset;
  d.setUTCDate(d.getUTCDate() + Math.round(days));
  return d.toISOString().slice(0, 10);
}

/** Duration units elapsed between the project start and a date (fractional). */
export function dateToOffset(startDate: string, date: string, unit: DurationUnit): number {
  const a = Date.parse(startDate.slice(0, 10) + "T00:00:00Z");
  const b = Date.parse(date.slice(0, 10) + "T00:00:00Z");
  const days = (b - a) / 86_400_000;
  return unit === "weeks" ? days / 7 : days;
}
