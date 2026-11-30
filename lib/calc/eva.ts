// Earned Value Analysis — SPEC §5.2f.
import type { ID, Task } from "../types";
import type { CPMTask } from "./cpm";
import { clamp, safeDiv, sum } from "./util";

export type EVARule = "linear" | "zeroHundred";
export type EVAStatus = "onTrack" | "watch" | "atRisk";

export interface EVAInput {
  BAC: number;
  BCWS: number;
  BCWP: number;
  ACWP: number;
}

export interface EVAResult extends EVAInput {
  SV: number; // BCWP − BCWS
  SPI: number; // BCWP / BCWS
  CV: number; // BCWP − ACWP
  CPI: number; // BCWP / ACWP
  pctScheduled: number; // BCWS / BAC (ratio)
  pctComplete: number; // BCWP / BAC (ratio)
  EAC: number; // BAC / CPI
  ETC: number; // EAC − ACWP
  VAC: number; // BAC − EAC
  scheduleStatus: EVAStatus;
  costStatus: EVAStatus;
}

/** ≥ 1 → on track, 0.9–1 → watch, < 0.9 → at risk. */
export function indexStatus(index: number): EVAStatus {
  if (!Number.isFinite(index)) return "watch";
  if (index >= 1) return "onTrack";
  if (index >= 0.9) return "watch";
  return "atRisk";
}

export function computeEVA(v: EVAInput): EVAResult {
  const SPI = safeDiv(v.BCWP, v.BCWS);
  const CPI = safeDiv(v.BCWP, v.ACWP);
  const EAC = safeDiv(v.BAC, CPI);
  return {
    ...v,
    SV: v.BCWP - v.BCWS,
    SPI,
    CV: v.BCWP - v.ACWP,
    CPI,
    pctScheduled: safeDiv(v.BCWS, v.BAC),
    pctComplete: safeDiv(v.BCWP, v.BAC),
    EAC,
    ETC: EAC - v.ACWP,
    VAC: v.BAC - EAC,
    scheduleStatus: indexStatus(SPI),
    costStatus: indexStatus(CPI),
  };
}

type EVATask = Pick<Task, "id" | "budget" | "actualCost" | "percentComplete">;

/** Planned fraction of a task complete at time t (in duration units from project start). */
export function plannedFraction(cpm: Pick<CPMTask, "ES" | "EF">, t: number, rule: EVARule): number {
  if (rule === "zeroHundred") return cpm.EF <= t ? 1 : 0;
  const span = cpm.EF - cpm.ES;
  if (span <= 0) return t >= cpm.EF ? 1 : 0; // milestone
  return clamp((t - cpm.ES) / span, 0, 1);
}

/** Earned fraction from % complete (0/100 rule: full credit only at 100%). */
export function earnedFraction(percentComplete: number, rule: EVARule): number {
  const f = clamp(percentComplete / 100, 0, 1);
  return rule === "zeroHundred" ? (f >= 1 ? 1 : 0) : f;
}

/** BAC, BCWS, BCWP, ACWP from the task list at status time `t` (duration units from start). */
export function evaFromTasks(
  tasks: readonly EVATask[],
  cpm: Record<ID, Pick<CPMTask, "ES" | "EF">>,
  t: number,
  rule: EVARule,
): EVAInput {
  return {
    BAC: sum(tasks.map((x) => x.budget)),
    BCWS: sum(tasks.map((x) => (cpm[x.id] ? x.budget * plannedFraction(cpm[x.id], t, rule) : 0))),
    BCWP: sum(tasks.map((x) => x.budget * earnedFraction(x.percentComplete, rule))),
    ACWP: sum(tasks.map((x) => x.actualCost)),
  };
}

export interface SCurvePoint {
  t: number;
  PV: number;
  EV?: number;
  AC?: number;
}

/**
 * S-curves for the chart. PV is exact for every time step. We only know EV and AC at the status
 * date (no history is stored), so before it they are drawn proportional to PV — an approximation the
 * UI must label as such.
 */
export function sCurves(
  tasks: readonly EVATask[],
  cpm: Record<ID, Pick<CPMTask, "ES" | "EF">>,
  duration: number,
  statusT: number,
  rule: EVARule,
  steps = Math.max(1, Math.ceil(duration)),
): SCurvePoint[] {
  const atStatus = evaFromTasks(tasks, cpm, statusT, rule);
  const evRatio = safeDiv(atStatus.BCWP, atStatus.BCWS);
  const acRatio = safeDiv(atStatus.ACWP, atStatus.BCWS);
  const times = new Set<number>();
  for (let i = 0; i <= steps; i++) times.add((duration * i) / steps);
  if (statusT >= 0 && statusT <= duration) times.add(statusT);
  return [...times]
    .sort((a, b) => a - b)
    .map((t) => {
      const PV = evaFromTasks(tasks, cpm, t, rule).BCWS;
      if (t > statusT) return { t, PV };
      if (t === statusT) return { t, PV, EV: atStatus.BCWP, AC: atStatus.ACWP };
      return { t, PV, EV: Number.isFinite(evRatio) ? PV * evRatio : 0, AC: Number.isFinite(acRatio) ? PV * acRatio : 0 };
    });
}

export interface TaskProgress {
  id: ID;
  planned: number; // planned % complete at status date
  actual: number; // reported % complete
  behind: boolean;
  critical: boolean;
  slack: number;
}

/** Per-task progress vs plan; drives the "on the critical path" and "reassign from slack" notes. */
export function taskProgress(
  tasks: readonly EVATask[],
  cpm: Record<ID, CPMTask>,
  t: number,
  rule: EVARule = "linear",
): TaskProgress[] {
  return tasks
    .filter((x) => cpm[x.id])
    .map((x) => {
      const c = cpm[x.id];
      const planned = plannedFraction(c, t, rule) * 100;
      return {
        id: x.id,
        planned,
        actual: x.percentComplete,
        behind: x.percentComplete + 1e-9 < planned,
        critical: c.critical,
        slack: c.slack,
      };
    });
}
