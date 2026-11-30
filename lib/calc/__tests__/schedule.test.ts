import { describe, expect, it } from "vitest";
import { expectClose } from "./helpers";
import { computeCPM, dateToOffset, findCycle, offsetToDate } from "../cpm";
import { computeEVA, evaFromTasks, indexStatus, sCurves, taskProgress } from "../eva";
import { computeEffortSplit } from "../effortSplit";
import { quickbiteTasks, QUICKBITE_START } from "../../sample/quickbite";

const tasks = quickbiteTasks();

describe("CPM (§10)", () => {
  const r = computeCPM(tasks);
  if (!r.ok) throw new Error("QuickBite CPM should be valid");

  it("QuickBite: duration 42; critical path A→C→D→F→G→H", () => {
    expect(r.duration).toBe(42);
    expect(r.criticalPaths).toEqual([["A", "C", "D", "F", "G", "H"]]);
  });

  it("slack B = 7, E = 7, others 0", () => {
    const slack = Object.fromEntries(Object.values(r.tasks).map((t) => [t.id, t.slack]));
    expect(slack).toEqual({ A: 0, B: 7, C: 0, D: 0, E: 7, F: 0, G: 0, H: 0 });
  });

  it("forward and backward pass values", () => {
    expect(r.tasks.G).toMatchObject({ ES: 32, EF: 40, LS: 32, LF: 40 });
    expect(r.tasks.E).toMatchObject({ ES: 11, EF: 25, LS: 18, LF: 32 });
  });

  it("supports multiple critical paths", () => {
    const m = computeCPM([
      { id: "S", duration: 1, dependsOn: [] },
      { id: "X", duration: 3, dependsOn: ["S"] },
      { id: "Y", duration: 3, dependsOn: ["S"] },
      { id: "Z", duration: 1, dependsOn: ["X", "Y"] },
    ]);
    expect(m.ok && m.criticalPaths).toEqual([["S", "X", "Z"], ["S", "Y", "Z"]]);
  });
});

describe("CPM cycle (§10)", () => {
  it("A→B, B→A returns cycle [A, B]", () => {
    const cyc = [
      { id: "A", duration: 1, dependsOn: ["B"] },
      { id: "B", duration: 1, dependsOn: ["A"] },
    ];
    expect(findCycle(cyc)).toEqual(["A", "B"]);
    const r = computeCPM(cyc);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.issues).toEqual([{ kind: "cycle", cycle: ["A", "B"] }]);
  });

  it("flags self-dependencies and unknown dependencies", () => {
    const r = computeCPM([{ id: "A", duration: 1, dependsOn: ["A", "Q"] }]);
    expect(!r.ok && r.issues.map((i) => i.kind)).toEqual(["selfDependency", "unknownDependency"]);
  });
});

describe("Calendar conversion", () => {
  it("maps offsets to dates and back", () => {
    expect(offsetToDate(QUICKBITE_START, 42, "weeks")).toBe("2027-03-22");
    expect(offsetToDate("2026-01-01", 10, "days")).toBe("2026-01-11");
    expect(dateToOffset(QUICKBITE_START, "2026-10-19", "weeks")).toBe(20);
  });
});

describe("EVA (§10)", () => {
  it("BAC 21L, BCWS 10L, BCWP 8.5L, ACWP 9.5L", () => {
    const r = computeEVA({ BAC: 2_100_000, BCWS: 1_000_000, BCWP: 850_000, ACWP: 950_000 });
    expectClose(r.SV, -150_000);
    expectClose(r.SPI, 0.85);
    expectClose(r.CV, -100_000);
    expectClose(r.CPI, 0.8947);
    expectClose(r.EAC, 2_347_000);
    expectClose(r.ETC, 1_397_000);
    expectClose(r.VAC, -247_000);
    expectClose(r.pctComplete, 0.4048);
    expect(r.scheduleStatus).toBe("atRisk");
    expect(r.costStatus).toBe("atRisk");
  });

  it("status bands: ≥1 on track, 0.9–1 watch, <0.9 at risk", () => {
    expect(indexStatus(1)).toBe("onTrack");
    expect(indexStatus(0.95)).toBe("watch");
    expect(indexStatus(0.9)).toBe("watch");
    expect(indexStatus(0.89)).toBe("atRisk");
  });

  const cpm = computeCPM(tasks);
  if (!cpm.ok) throw new Error();

  it("from tasks, linear rule at week 20", () => {
    const v = evaFromTasks(tasks, cpm.tasks, 20, "linear");
    expect(v.BAC).toBe(2_100_000);
    // A, B, C done (4.5L) + D 10/16 of 6L + E 9/14 of 4.5L
    expectClose(v.BCWS, 450_000 + 600_000 * (10 / 16) + 450_000 * (9 / 14));
    expectClose(v.BCWP, 450_000 + 300_000 + 247_500);
    expect(v.ACWP).toBe(1_080_000);
  });

  it("from tasks, 0/100 rule at week 20", () => {
    const v = evaFromTasks(tasks, cpm.tasks, 20, "zeroHundred");
    expect(v.BCWS).toBe(450_000);
    expect(v.BCWP).toBe(450_000);
  });

  it("S-curves: PV reaches BAC at the end; EV/AC stop at the status date", () => {
    const pts = sCurves(tasks, cpm.tasks, cpm.duration, 20, "linear");
    expect(pts.at(-1)!.PV).toBe(2_100_000);
    expect(pts.at(-1)!.EV).toBeUndefined();
    const s = pts.find((p) => p.t === 20)!;
    expectClose(s.EV!, 997_500);
  });

  it("task progress: D is critical and behind plan; E has slack", () => {
    const p = Object.fromEntries(taskProgress(tasks, cpm.tasks, 20).map((x) => [x.id, x]));
    expect(p.D).toMatchObject({ behind: true, critical: true });
    expect(p.E).toMatchObject({ behind: true, critical: false, slack: 7 });
  });
});

describe("Effort split", () => {
  it("QuickBite budget shares by bucket", () => {
    const r = computeEffortSplit(tasks);
    expectClose(r.byBucket.frontEnd.pct, (450_000 / 2_100_000) * 100);
    expectClose(r.byBucket.coding.pct, (1_250_000 / 2_100_000) * 100);
    expectClose(r.byBucket.testing.pct, (400_000 / 2_100_000) * 100);
    expect(r.notes.length).toBeGreaterThan(0); // coding ~60% vs 20% guideline
  });

  it("empty task list gives no notes", () => {
    expect(computeEffortSplit([]).notes).toEqual([]);
  });
});
