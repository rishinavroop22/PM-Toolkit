import { describe, expect, it } from "vitest";
import { expectClose } from "./helpers";
import { cellHeat, computeExposure, probabilityBand, riskExposure, sortRisks } from "../risk";
import { baselineAverages, baselineFromMetrics, computeMetrics, deviationPct, phaseDRE } from "../metrics";
import { createQuickBite } from "../../sample/quickbite";

const qb = createQuickBite();

describe("Risk exposure (§10)", () => {
  it("QuickBite REs 90,000 / 80,000 / 60,000 / 50,000 / 12,000; managed (cutoff 4) = 2,80,000", () => {
    const r = computeExposure(qb.risks, qb.riskCutoff);
    expect(r.sorted.map(riskExposure).map(Math.round)).toEqual([90_000, 80_000, 60_000, 50_000, 12_000]);
    expectClose(r.managedExposure, 280_000);
    expect(r.managed).toHaveLength(4);
    expect(r.watched).toHaveLength(1);
  });

  it("unapproved AI risks don't count", () => {
    const risks = [...qb.risks, { ...qb.risks[0], id: "ai", probability: 0.9, costImpact: 1e6, approved: false, source: "ai" as const }];
    expectClose(computeExposure(risks, 4).managedExposure, 280_000);
  });

  it("Pressman sort: probability desc, then impact (catastrophic first)", () => {
    const s = sortRisks(qb.risks, "pressman").map((r) => r.probability);
    expect(s).toEqual([0.6, 0.5, 0.4, 0.3, 0.2]);
  });

  it("matrix bands and heat", () => {
    expect([0, 0.2, 0.59, 0.8, 1].map(probabilityBand)).toEqual([0, 1, 2, 4, 4]);
    expect(cellHeat(4, 1)).toBe(4);
    expect(cellHeat(0, 4)).toBe(0);
  });
});

describe("Metrics (§10)", () => {
  const FP = 223.63;
  const r = computeMetrics(qb.metrics!, FP);

  it("QuickBite: DRE 0.90, errors/KLOC 11.84, defects/KLOC 1.32, LOC/PM 400, cost/FP ≈₹10,195", () => {
    expectClose(r.dre, 0.9);
    expectClose(r.size.errorsPerKLOC, 11.84);
    expectClose(r.size.defectsPerKLOC, 1.32);
    expectClose(r.size.locPerPM, 400);
    expectClose(r.fn.costPerFP, 10_195);
  });

  it("phase DRE", () => {
    expect(phaseDRE([40, 10, 5])).toEqual([0.8, 10 / 15]);
  });

  it("deviation and baselines", () => {
    expectClose(deviationPct(32.67, 38), 16.31, 0.01);
    const b1 = { ...baselineFromMetrics("QB", r), id: "1" };
    const b2 = { ...b1, id: "2", locPerPM: 500, fpPerPM: undefined };
    const avg = baselineAverages([b1, b2]);
    expect(avg.locPerPM).toBe(450);
    expectClose(avg.fpPerPM, FP / 38); // only b1 has FP
  });
});
