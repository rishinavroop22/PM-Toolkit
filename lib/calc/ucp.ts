// Use Case Points — SPEC §5.1e.
import type { UCPInput, UCPLevel } from "../types";
import { safeDiv, sum } from "./util";

export const UC_WEIGHTS: Record<UCPLevel, number> = { simple: 5, average: 10, complex: 15 };
export const ACTOR_WEIGHTS: Record<UCPLevel, number> = { simple: 1, average: 2, complex: 3 };

export const TECHNICAL_FACTORS: { name: string; weight: number }[] = [
  { name: "Distributed system", weight: 2 },
  { name: "Response / throughput objectives", weight: 1 },
  { name: "End-user efficiency", weight: 1 },
  { name: "Complex internal processing", weight: 1 },
  { name: "Reusable code", weight: 1 },
  { name: "Easy to install", weight: 0.5 },
  { name: "Easy to use", weight: 0.5 },
  { name: "Portable", weight: 2 },
  { name: "Easy to change", weight: 1 },
  { name: "Concurrent", weight: 1 },
  { name: "Special security features", weight: 1 },
  { name: "Direct access for third parties", weight: 1 },
  { name: "Special user training", weight: 1 },
];

export const ENVIRONMENTAL_FACTORS: { name: string; weight: number }[] = [
  { name: "Familiarity with the process", weight: 1.5 },
  { name: "Application experience", weight: 0.5 },
  { name: "Object-oriented experience", weight: 1 },
  { name: "Lead analyst capability", weight: 0.5 },
  { name: "Motivation", weight: 1 },
  { name: "Stable requirements", weight: 2 },
  { name: "Part-time workers", weight: -1 },
  { name: "Difficult programming language", weight: -2 },
];

export interface UCPResult {
  uucw: number;
  uaw: number;
  tFactor: number; // Σ weight × rating (technical)
  tcf: number; // 0.6 + 0.01 × TFactor
  eFactor: number; // Σ weight × rating (environmental)
  ecf: number; // 1.4 − 0.03 × EFactor
  ucp: number;
  effortHours: number;
  effortPM: number;
}

export function computeUCP(input: UCPInput): UCPResult {
  const levels: UCPLevel[] = ["simple", "average", "complex"];
  const uucw = sum(levels.map((l) => input.useCases[l] * UC_WEIGHTS[l]));
  const uaw = sum(levels.map((l) => input.actors[l] * ACTOR_WEIGHTS[l]));
  const tFactor = sum(TECHNICAL_FACTORS.map((f, i) => f.weight * (input.technical[i] ?? 0)));
  const eFactor = sum(ENVIRONMENTAL_FACTORS.map((f, i) => f.weight * (input.environmental[i] ?? 0)));
  const tcf = 0.6 + 0.01 * tFactor;
  const ecf = 1.4 - 0.03 * eFactor;
  const ucp = (uucw + uaw) * tcf * ecf;
  const effortHours = ucp * input.hoursPerUCP;
  return { uucw, uaw, tFactor, tcf, eFactor, ecf, ucp, effortHours, effortPM: safeDiv(effortHours, input.hoursPerPM) };
}
