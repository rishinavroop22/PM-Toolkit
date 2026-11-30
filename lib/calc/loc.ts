// LOC-based three-point estimation — SPEC §5.1b.
import type { LOCModule } from "../types";
import { safeDiv, sum } from "./util";

/** Expected = (opt + 4 × likely + pess) / 6 */
export function expectedLOC(m: Pick<LOCModule, "opt" | "likely" | "pess">): number {
  return (m.opt + 4 * m.likely + m.pess) / 6;
}

/** Standard deviation of the beta estimate: (pess − opt) / 6. Shown as a spread hint. */
export function locStdDev(m: Pick<LOCModule, "opt" | "pess">): number {
  return (m.pess - m.opt) / 6;
}

/** Warn if the three guesses are not ordered opt ≤ likely ≤ pess. */
export function isOrdered(m: Pick<LOCModule, "opt" | "likely" | "pess">): boolean {
  return m.opt <= m.likely && m.likely <= m.pess;
}

export interface LOCResult {
  modules: (LOCModule & { expected: number; stdDev: number })[];
  totalLOC: number;
  effortPM: number; // LOC / locPerPM
  cost: number;
  costPerLOC: number;
}

export function computeLOC(input: {
  modules: readonly LOCModule[];
  locPerPM: number;
  laborRatePerPM: number;
}): LOCResult {
  const modules = input.modules.map((m) => ({ ...m, expected: expectedLOC(m), stdDev: locStdDev(m) }));
  const totalLOC = sum(modules.map((m) => m.expected));
  const effortPM = safeDiv(totalLOC, input.locPerPM);
  const cost = effortPM * input.laborRatePerPM;
  return { modules, totalLOC, effortPM, cost, costPerLOC: safeDiv(cost, totalLOC) };
}
