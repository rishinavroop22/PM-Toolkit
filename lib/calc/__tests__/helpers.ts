import { expect } from "vitest";

/** SPEC §10: results must match within ±0.5% unless stated. */
export function expectClose(actual: number, expected: number, relTol = 0.005) {
  const tol = Math.max(Math.abs(expected) * relTol, 1e-9);
  expect(
    Math.abs(actual - expected),
    `expected ${actual} to be within ±${relTol * 100}% of ${expected}`,
  ).toBeLessThanOrEqual(tol);
}
