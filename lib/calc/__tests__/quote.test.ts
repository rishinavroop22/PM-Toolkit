import { describe, expect, it } from "vitest";
import { checkSchedule, computeQuote, toMonths } from "../quote";
import { expectClose } from "./helpers";

describe("quote", () => {
  it("quote = base cost + contingency (QuickBite: mean 33.94 PM × ₹60,000 + ₹2,80,000)", () => {
    const base = 33.943 * 60000;
    const q = computeQuote(base, 280000);
    expectClose(q.quote, base + 280000);
    expectClose(q.quote, 2316580);
  });

  it("converts durations to months", () => {
    expectClose(toMonths(52.1786, "weeks"), 12);
    expectClose(toMonths(365.25, "days"), 12);
  });

  it("flags a CPM plan shorter than COCOMO TDEV (QuickBite: 42 wk vs 11.07 months)", () => {
    const c = checkSchedule(42, "weeks", 11.07, 34.76);
    expectClose(c.cpmMonths, 9.66);
    expectClose(c.ratio, 0.8726);
    expect(c.shorter).toBe(true);
    expectClose(c.compression.effortNew, 34.76 / 0.8726 ** 4);
    expect(c.compression.impossible).toBe(false);
  });

  it("does not flag a plan at or above TDEV", () => {
    expect(checkSchedule(60, "weeks", 11.07, 34.76).shorter).toBe(false);
  });
});
