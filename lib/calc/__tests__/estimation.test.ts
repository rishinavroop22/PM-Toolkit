import { describe, expect, it } from "vitest";
import { expectClose } from "./helpers";
import { adjustedFP, computeFP, fpTable } from "../fp";
import { computeLOC, expectedLOC } from "../loc";
import { computeApplicationComposition, computePostArchitecture, isRatingDefined, EM_TABLE } from "../cocomo";
import { computeSoftwareEquation, compressSchedule, suggestB } from "../softwareEquation";
import { computeUCP } from "../ucp";
import { computeOO } from "../oo";
import { createQuickBite } from "../../sample/quickbite";
import { nominalEffortMultipliers, nominalScaleFactors } from "../../defaults";
import type { FPItem } from "../../types";

const qb = createQuickBite();

describe("Function Points (§10)", () => {
  it("QuickBite: UFP 209, VAF 1.07, FP 223.63, effort 34.40 PM", () => {
    const r = computeFP({ ...qb.estimation.fp, laborRatePerPM: qb.laborRatePerPM });
    expect(r.ufp).toBe(209);
    expect(r.sumFi).toBe(42);
    expectClose(r.vaf, 1.07);
    expectClose(r.fp, 223.63);
    expectClose(r.effortPM, 34.4);
    expectClose(r.cost, 34.4046 * 60000);
    expectClose(r.costPerFP, r.cost / r.fp);
  });

  it("Pressman example: UFP 320, ΣFi 52 → FP 374.4; at 6.5 FP/PM → 57.6 PM", () => {
    const fp = adjustedFP(320, 52);
    expectClose(fp, 374.4);
    expectClose(fp / 6.5, 57.6);
  });

  it("excludes unapproved (AI draft) items from the count", () => {
    const items: FPItem[] = [
      { id: "1", name: "Login", type: "EI", complexity: "average", source: "manual", approved: true },
      { id: "2", name: "Draft", type: "ILF", complexity: "complex", source: "ai", approved: false },
    ];
    const r = computeFP({ items, gsc: Array(14).fill(0), fpPerPM: 6.5, laborRatePerPM: 1 });
    expect(r.ufp).toBe(4);
    expect(fpTable(items).find((x) => x.type === "ILF")!.weighted).toBe(0);
  });

  it("returns NaN (not Infinity) when productivity is zero", () => {
    const r = computeFP({ ...qb.estimation.fp, fpPerPM: 0, laborRatePerPM: 1 });
    expect(r.effortPM).toBeNaN();
  });
});

describe("LOC three-point (§10)", () => {
  it("QuickBite: modules 2100/3100/4600/2600/2300, total 14,700, 32.67 PM, ₹19,60,000", () => {
    const r = computeLOC({ ...qb.estimation.loc, laborRatePerPM: qb.laborRatePerPM });
    expect(r.modules.map((m) => Math.round(m.expected))).toEqual([2100, 3100, 4600, 2600, 2300]);
    expectClose(r.totalLOC, 14700);
    expectClose(r.effortPM, 32.67);
    expectClose(r.cost, 1960000);
  });

  it("Pressman example: 33,200 LOC at 620 LOC/PM, $8,000/PM → ≈53.5 PM, ≈$428,000", () => {
    const r = computeLOC({
      modules: [{ id: "x", name: "all", opt: 33200, likely: 33200, pess: 33200 }],
      locPerPM: 620,
      laborRatePerPM: 8000,
    });
    expectClose(r.effortPM, 53.5);
    expectClose(r.cost, 428000);
  });

  it("expected = (opt + 4·likely + pess) / 6", () => {
    expect(expectedLOC({ opt: 1, likely: 2, pess: 9 })).toBe(3);
  });
});

describe("COCOMO-II (§10)", () => {
  it("QuickBite: ΣSF 15.62, E 1.0662, ΠEM 0.6732, PM ≈34.76, TDEV ≈11.07, staff ≈3.1", () => {
    const r = computePostArchitecture({
      ksloc: 14.7,
      scaleFactors: qb.estimation.cocomo.scaleFactors,
      effortMultipliers: qb.estimation.cocomo.effortMultipliers,
    });
    expectClose(r.sumSF, 15.62);
    expectClose(r.E, 1.0662);
    expectClose(r.piEM, 0.6732);
    expectClose(r.pm, 34.76);
    expectClose(r.tdev, 11.07);
    expectClose(r.staff, 3.14, 0.01);
  });

  it("all nominal at 14.7 KSLOC: ΣSF 18.97, E 1.0997, PM ≈56.5", () => {
    const r = computePostArchitecture({
      ksloc: 14.7,
      scaleFactors: nominalScaleFactors(),
      effortMultipliers: nominalEffortMultipliers(),
    });
    expectClose(r.sumSF, 18.97);
    expectClose(r.E, 1.0997);
    expectClose(r.pm, 56.5);
  });

  it("SCED raises PM but TDEV uses PM_NS and the SCED %", () => {
    const em = { ...nominalEffortMultipliers(), SCED: "VL" as const };
    const r = computePostArchitecture({ ksloc: 14.7, scaleFactors: nominalScaleFactors(), effortMultipliers: em });
    expectClose(r.pm, r.pmNS * 1.43);
    expect(r.scedPercent).toBe(75);
  });

  it("rejects undefined ratings (blank cells in the table)", () => {
    expect(isRatingDefined(EM_TABLE, "DATA", "VL")).toBe(false);
    const em = { ...nominalEffortMultipliers(), TIME: "L" as const };
    expect(() =>
      computePostArchitecture({ ksloc: 10, scaleFactors: nominalScaleFactors(), effortMultipliers: em }),
    ).toThrow(RangeError);
  });

  it("application composition: OP, NOP and effort", () => {
    const r = computeApplicationComposition({
      screens: { simple: 4, medium: 2, difficult: 1 }, // 4 + 4 + 3 = 11
      reports: { simple: 1, medium: 1, difficult: 0 }, // 2 + 5 = 7
      components3GL: 1, // 10
      reusePct: 25,
      productivity: "N",
    });
    expect(r.op).toBe(28);
    expect(r.nop).toBe(21);
    expectClose(r.effortPM, 21 / 13);
  });
});

describe("Software Equation (§10)", () => {
  it("Pressman example: LOC 33,200, P 12,000, B 0.28 → t_min ≈12.6 months, E ≈58 PM", () => {
    const r = computeSoftwareEquation({ loc: 33200, P: 12000, B: 0.28 });
    expectClose(r.tMinMonths, 12.6);
    expectClose(r.effortPM, 58, 0.01);
    expect(r.warnings).toEqual([]);
  });

  it("warns outside the validity ranges", () => {
    const r = computeSoftwareEquation({ loc: 2000, P: 28000, B: 0.16 });
    expect(r.warnings.length).toBe(2);
  });

  it("B guidance rises from 0.16 to 0.39", () => {
    expect(suggestB(10000)).toBe(0.16);
    expect(suggestB(80000)).toBe(0.39);
    expect(suggestB(42500)).toBeCloseTo(0.275, 3);
  });
});

describe("Schedule compression (§10)", () => {
  it("E 34, compress t by 20% → 34 / 0.8⁴ ≈ 83.0 PM", () => {
    const r = compressSchedule(34, 0.8);
    expectClose(r.effortNew, 83.0);
    expect(r.impossible).toBe(false);
  });
  it("flags compression beyond 25% as impossible", () => {
    expect(compressSchedule(34, 0.7).impossible).toBe(true);
    expect(compressSchedule(34, 1.2).effortNew).toBeLessThan(34);
  });
});

describe("Use Case Points", () => {
  it("computes UCP and effort", () => {
    const r = computeUCP({
      useCases: { simple: 2, average: 3, complex: 1 }, // 10 + 30 + 15 = 55
      actors: { simple: 1, average: 1, complex: 1 }, // 6
      technical: Array(13).fill(3), // Σw = 14 → 42
      environmental: Array(8).fill(3), // Σw = 3.5 → 10.5
      hoursPerUCP: 20,
      hoursPerPM: 160,
    });
    expect(r.uucw).toBe(55);
    expect(r.uaw).toBe(6);
    expectClose(r.tcf, 1.02);
    expectClose(r.ecf, 1.085);
    expectClose(r.ucp, 61 * 1.02 * 1.085);
    expectClose(r.effortPM, (r.ucp * 20) / 160);
  });
});

describe("OO estimation (Lorenz & Kidd)", () => {
  it("GUI: support = key × 1.5, total = key × 2.5", () => {
    const r = computeOO({ keyClasses: 10, uiType: "gui", personDaysPerClass: 18, daysPerPM: 20 });
    expect(r.supportClasses).toBe(15);
    expect(r.totalClasses).toBe(25);
    expect(r.effortDays).toBe(450);
    expect(r.effortPM).toBe(22.5);
  });
});
