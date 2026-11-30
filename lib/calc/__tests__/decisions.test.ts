import { describe, expect, it } from "vitest";
import { expectClose } from "./helpers";
import { evaluateDecision, validateTree } from "../decisionTree";
import { agreedEffort, reconcile } from "../reconcile";
import type { DecisionNode } from "../../types";

let n = 0;
const leaf = (probability: number, cost: number): DecisionNode => ({
  id: `l${n++}`, label: `${cost}`, kind: "leaf", probability, cost, children: [],
});
const chance = (label: string, children: DecisionNode[], probability?: number): DecisionNode => ({
  id: `c${n++}`, label, kind: "chance", probability, children,
});

const pressmanTree: DecisionNode = {
  id: "root",
  label: "System X",
  kind: "decision",
  children: [
    chance("build", [leaf(0.3, 380_000), leaf(0.7, 450_000)]),
    chance("reuse", [leaf(0.4, 275_000), chance("major changes", [leaf(0.2, 310_000), leaf(0.8, 490_000)], 0.6)]),
    chance("buy", [leaf(0.7, 210_000), leaf(0.3, 400_000)]),
    chance("contract", [leaf(0.6, 350_000), leaf(0.4, 500_000)]),
  ],
};

describe("Decision tree (§10)", () => {
  it("Pressman make/buy: build 429K, reuse 382.4K, buy 267K, contract 410K → choose buy", () => {
    const r = evaluateDecision(pressmanTree);
    const cost = Object.fromEntries(r.options.map((o) => [o.label, o.expectedCost]));
    expectClose(cost.build, 429_000);
    expectClose(cost.reuse, 382_400);
    expectClose(cost.buy, 267_000);
    expectClose(cost.contract, 410_000);
    expect(r.best?.label).toBe("buy");
    expect(r.issues).toEqual([]);
  });

  it("reports chance nodes whose probabilities don't sum to 1", () => {
    const bad = chance("bad", [leaf(0.5, 1), leaf(0.4, 2)]);
    const issues = validateTree({ id: "r", label: "r", kind: "decision", children: [bad] });
    expect(issues).toHaveLength(1);
    expect(issues[0].nodeId).toBe(bad.id);
  });
});

describe("Reconcile (§10)", () => {
  const ests = [
    { method: "fp", label: "FP", effortPM: 34.4 },
    { method: "loc", label: "LOC", effortPM: 32.67 },
    { method: "cocomo", label: "COCOMO-II", effortPM: 34.76 },
  ];

  it("34.40, 32.67, 34.76 → mean ≈33.94, spread ≈6.2%, no warning", () => {
    const r = reconcile(ests);
    expectClose(r.mean, 33.94);
    expectClose(r.spreadPct, 6.16, 0.01);
    expect(r.warning).toBe(false);
  });

  it("warns above 20% spread and ignores methods without data", () => {
    const r = reconcile([...ests, { method: "sweq", label: "SE", effortPM: 58 }, { method: "ucp", label: "UCP", effortPM: NaN }]);
    expect(r.estimates).toHaveLength(4);
    expect(r.warning).toBe(true);
  });

  it("agreed effort: average, single method or custom", () => {
    const r = reconcile(ests);
    expectClose(agreedEffort("average", r), 33.94);
    expect(agreedEffort("loc", r)).toBe(32.67);
    expect(agreedEffort("custom", r, 40)).toBe(40);
  });
});
