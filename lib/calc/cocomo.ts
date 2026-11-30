// COCOMO II.2000 — SPEC §5.1c. Post-architecture and application-composition (object points).
// Tables from the COCOMO II.2000 Model Definition Manual (team: double-check against the manual).
import type { EMKey, ObjectPointsInput, OPLevel, Rating, SFKey } from "../types";
import { product, safeDiv, sum } from "./util";

export const RATINGS: Rating[] = ["VL", "L", "N", "H", "VH", "XH"];
export const RATING_LABELS: Record<Rating, string> = {
  VL: "Very low",
  L: "Low",
  N: "Nominal",
  H: "High",
  VH: "Very high",
  XH: "Extra high",
};

export const COCOMO_A = 2.94;
export const COCOMO_B = 0.91;
export const COCOMO_C = 3.67;
export const COCOMO_D = 0.28;

type RatingRow = Partial<Record<Rating, number>>;

export const SF_TABLE: Record<SFKey, RatingRow> = {
  PREC: { VL: 6.2, L: 4.96, N: 3.72, H: 2.48, VH: 1.24, XH: 0 },
  FLEX: { VL: 5.07, L: 4.05, N: 3.04, H: 2.03, VH: 1.01, XH: 0 },
  RESL: { VL: 7.07, L: 5.65, N: 4.24, H: 2.83, VH: 1.41, XH: 0 },
  TEAM: { VL: 5.48, L: 4.38, N: 3.29, H: 2.19, VH: 1.1, XH: 0 },
  PMAT: { VL: 7.8, L: 6.24, N: 4.68, H: 3.12, VH: 1.56, XH: 0 },
};

/** Missing key = rating not defined for that driver (disable it in the dropdown). */
export const EM_TABLE: Record<EMKey, RatingRow> = {
  RELY: { VL: 0.82, L: 0.92, N: 1.0, H: 1.1, VH: 1.26 },
  DATA: { L: 0.9, N: 1.0, H: 1.14, VH: 1.28 },
  CPLX: { VL: 0.73, L: 0.87, N: 1.0, H: 1.17, VH: 1.34, XH: 1.74 },
  RUSE: { L: 0.95, N: 1.0, H: 1.07, VH: 1.15, XH: 1.24 },
  DOCU: { VL: 0.81, L: 0.91, N: 1.0, H: 1.11, VH: 1.23 },
  TIME: { N: 1.0, H: 1.11, VH: 1.29, XH: 1.63 },
  STOR: { N: 1.0, H: 1.05, VH: 1.17, XH: 1.46 },
  PVOL: { L: 0.87, N: 1.0, H: 1.15, VH: 1.3 },
  ACAP: { VL: 1.42, L: 1.19, N: 1.0, H: 0.85, VH: 0.71 },
  PCAP: { VL: 1.34, L: 1.15, N: 1.0, H: 0.88, VH: 0.76 },
  PCON: { VL: 1.29, L: 1.12, N: 1.0, H: 0.9, VH: 0.81 },
  APEX: { VL: 1.22, L: 1.1, N: 1.0, H: 0.88, VH: 0.81 },
  PLEX: { VL: 1.19, L: 1.09, N: 1.0, H: 0.91, VH: 0.85 },
  LTEX: { VL: 1.2, L: 1.09, N: 1.0, H: 0.91, VH: 0.84 },
  TOOL: { VL: 1.17, L: 1.09, N: 1.0, H: 0.9, VH: 0.78 },
  SITE: { VL: 1.22, L: 1.09, N: 1.0, H: 0.93, VH: 0.86, XH: 0.8 },
  SCED: { VL: 1.43, L: 1.14, N: 1.0, H: 1.0, VH: 1.0 },
};

/** Required schedule as % of nominal, by SCED rating (COCOMO II.2000). */
export const SCED_PERCENT: RatingRow = { VL: 75, L: 85, N: 100, H: 130, VH: 160 };

export const SF_INFO: Record<SFKey, string> = {
  PREC: "Precedentedness — how familiar the team is with this kind of system.",
  FLEX: "Development flexibility — how rigid the requirements and interfaces are.",
  RESL: "Architecture / risk resolution — how much risk has been designed out up front.",
  TEAM: "Team cohesion — how well stakeholders and the team work together.",
  PMAT: "Process maturity — the organisation's CMM/CMMI level.",
};

export const EM_INFO: Record<EMKey, string> = {
  RELY: "Required reliability — the cost of a failure, from slight inconvenience to risk to life.",
  DATA: "Database size relative to program size.",
  CPLX: "Product complexity — control, computation, device, data and UI operations.",
  RUSE: "Developed for reusability across projects or product lines.",
  DOCU: "Documentation matched to life-cycle needs.",
  TIME: "Execution-time constraint — share of available CPU time used.",
  STOR: "Main-storage constraint — share of available memory used.",
  PVOL: "Platform volatility — how often the hardware/OS platform changes.",
  ACAP: "Analyst capability — ability, efficiency and communication of analysts.",
  PCAP: "Programmer capability — of the programmers as a team.",
  PCON: "Personnel continuity — annual staff turnover.",
  APEX: "Applications experience — the team's experience with this type of application.",
  PLEX: "Platform experience — with the database, UI, networking and OS.",
  LTEX: "Language and tool experience.",
  TOOL: "Use of software tools — from edit/code/debug to integrated life-cycle tools.",
  SITE: "Multisite development — collocation and communication support.",
  SCED: "Required development schedule — compression (or stretch) vs the nominal schedule.",
};

export function isRatingDefined(table: Record<string, RatingRow>, key: string, rating: Rating): boolean {
  return table[key]?.[rating] !== undefined;
}

function lookup(table: Record<string, RatingRow>, key: string, rating: Rating): number {
  const v = table[key]?.[rating];
  if (v === undefined) throw new RangeError(`${key} has no ${rating} rating in COCOMO II.2000`);
  return v;
}

export interface PostArchResult {
  sumSF: number;
  E: number; // B + 0.01 × ΣSF
  piEM: number; // product of all 17 EMs
  piEMNoSced: number; // product with SCED treated as Nominal
  pm: number; // A × KSLOC^E × ΠEM
  pmNS: number; // PM with SCED nominal
  F: number; // D + 0.2 × (E − B)
  scedPercent: number;
  tdev: number; // months
  staff: number; // PM / TDEV
}

export function computePostArchitecture(input: {
  ksloc: number;
  scaleFactors: Record<SFKey, Rating>;
  effortMultipliers: Record<EMKey, Rating>;
}): PostArchResult {
  const sfKeys = Object.keys(SF_TABLE) as SFKey[];
  const emKeys = Object.keys(EM_TABLE) as EMKey[];
  const sumSF = sum(sfKeys.map((k) => lookup(SF_TABLE, k, input.scaleFactors[k] ?? "N")));
  const E = COCOMO_B + 0.01 * sumSF;
  const ems = emKeys.map((k) => lookup(EM_TABLE, k, input.effortMultipliers[k] ?? "N"));
  const piEM = product(ems);
  const piEMNoSced = product(emKeys.filter((k) => k !== "SCED").map((k) => lookup(EM_TABLE, k, input.effortMultipliers[k] ?? "N")));
  const sizeTerm = COCOMO_A * Math.pow(input.ksloc, E);
  const pm = sizeTerm * piEM;
  const pmNS = sizeTerm * piEMNoSced;
  const F = COCOMO_D + 0.2 * (E - COCOMO_B);
  const scedPercent = lookup({ SCED: SCED_PERCENT }, "SCED", input.effortMultipliers.SCED ?? "N");
  const tdev = input.ksloc > 0 ? COCOMO_C * Math.pow(pmNS, F) * (scedPercent / 100) : 0;
  return { sumSF, E, piEM, piEMNoSced, pm, pmNS, F, scedPercent, tdev, staff: safeDiv(pm, tdev) };
}

// ── Application composition (object points, as presented in Pressman) ──

export const OP_WEIGHTS: { screens: Record<OPLevel, number>; reports: Record<OPLevel, number>; component3GL: number } = {
  screens: { simple: 1, medium: 2, difficult: 3 },
  reports: { simple: 2, medium: 5, difficult: 8 },
  component3GL: 10,
};

/** PROD (NOP per person-month) by developer experience / environment maturity. */
export const OP_PRODUCTIVITY: RatingRow = { VL: 4, L: 7, N: 13, H: 25, VH: 50 };

export interface AppCompositionResult {
  op: number;
  nop: number;
  prod: number;
  effortPM: number;
}

export function computeApplicationComposition(input: ObjectPointsInput): AppCompositionResult {
  const levels: OPLevel[] = ["simple", "medium", "difficult"];
  const op =
    sum(levels.map((l) => input.screens[l] * OP_WEIGHTS.screens[l])) +
    sum(levels.map((l) => input.reports[l] * OP_WEIGHTS.reports[l])) +
    input.components3GL * OP_WEIGHTS.component3GL;
  const nop = (op * (100 - input.reusePct)) / 100;
  const prod = lookup({ PROD: OP_PRODUCTIVITY }, "PROD", input.productivity);
  return { op, nop, prod, effortPM: safeDiv(nop, prod) };
}
