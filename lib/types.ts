// PM Toolkit data model — SPEC §4. No React imports here.

export type ID = string;

export type Rating = "VL" | "L" | "N" | "H" | "VH" | "XH";
export type SFKey = "PREC" | "FLEX" | "RESL" | "TEAM" | "PMAT";
export type EMKey =
  | "RELY" | "DATA" | "CPLX" | "RUSE" | "DOCU" | "TIME" | "STOR" | "PVOL"
  | "ACAP" | "PCAP" | "PCON" | "APEX" | "PLEX" | "LTEX" | "TOOL" | "SITE" | "SCED";

export type ProjectType = "web" | "mobile" | "desktop" | "embedded" | "other";
export type Currency = "INR" | "USD";
export type DurationUnit = "days" | "weeks";

export type FPType = "EI" | "EO" | "EQ" | "ILF" | "EIF";
export type FPComplexity = "simple" | "average" | "complex";

export interface FPItem {
  id: ID;
  name: string;
  type: FPType;
  complexity: FPComplexity;
  source: "manual" | "ai";
  approved: boolean;
  reason?: string;
}

export interface LOCModule {
  id: ID;
  name: string;
  opt: number;
  likely: number;
  pess: number;
}

export type OPLevel = "simple" | "medium" | "difficult";

export interface ObjectPointsInput {
  screens: Record<OPLevel, number>;
  reports: Record<OPLevel, number>;
  components3GL: number;
  reusePct: number;
  productivity: Rating;
}

export interface CocomoInput {
  mode: "post-architecture" | "application-composition";
  ksloc?: number;
  useLocFromModule: boolean;
  scaleFactors: Record<SFKey, Rating>;
  effortMultipliers: Record<EMKey, Rating>;
  objectPoints?: ObjectPointsInput;
}

export type UCPLevel = "simple" | "average" | "complex";

export interface UCPInput {
  useCases: Record<UCPLevel, number>;
  actors: Record<UCPLevel, number>;
  technical: number[]; // 13 ratings 0–5
  environmental: number[]; // 8 ratings 0–5
  hoursPerUCP: number;
  hoursPerPM: number;
}

export type OOUIType = "none" | "text" | "gui" | "complexGui";

export interface OOInput {
  keyClasses: number;
  uiType: OOUIType;
  personDaysPerClass: number;
  daysPerPM: number;
}

export interface DecisionNode {
  id: ID;
  label: string;
  kind: "decision" | "chance" | "leaf";
  probability?: number; // for children of a chance node
  cost?: number; // for leaves
  children: DecisionNode[];
}

export type EstimationMethod = "average" | "fp" | "loc" | "cocomo" | "sweq" | "ucp" | "oo" | "custom";

export interface EstimationData {
  fp: { items: FPItem[]; gsc: number[]; fpPerPM: number };
  loc: { modules: LOCModule[]; locPerPM: number };
  cocomo: CocomoInput;
  softwareEquation?: { loc: number; B: number; P: number };
  ucp?: UCPInput;
  oo?: OOInput;
  makeBuy?: DecisionNode;
  agreed?: { effortPM: number; method: EstimationMethod };
}

export type Phase = "planning" | "analysis" | "design" | "coding" | "testing" | "deployment";

export interface Task {
  id: ID;
  name: string;
  duration: number;
  dependsOn: ID[];
  assignee?: string;
  phase: Phase;
  budget: number;
  actualCost: number;
  percentComplete: number; // 0–100
}

export interface ScheduleData {
  tasks: Task[];
  statusDate?: string;
  evaMode: "manual" | "fromTasks";
  evaManual?: { BAC: number; BCWS: number; BCWP: number; ACWP: number };
  evaRule: "linear" | "zeroHundred";
}

export type RiskCategory = "PS" | "BU" | "CU" | "PD" | "DE" | "TE" | "ST";
export type RiskStatus = "open" | "monitoring" | "occurred" | "closed";

export interface Risk {
  id: ID;
  title: string;
  category: RiskCategory;
  probability: number; // 0–1
  costImpact: number;
  impactLevel: 1 | 2 | 3 | 4;
  status: RiskStatus;
  statusHistory?: { status: RiskStatus; at: string }[];
  rmmm: { mitigation: string; monitoring: string; management: string };
  /** Set when the RMMM text is an unedited AI draft; cleared on edit. */
  rmmmSource?: "ai";
  source: "manual" | "ai";
  approved: boolean;
  reason?: string;
}

export interface ProjectMetricsInput {
  errorsBeforeRelease: number;
  defectsAfterRelease: number;
  actualLOC: number;
  actualFP?: number;
  actualEffortPM: number;
  actualCost: number;
  docPages?: number;
  people?: number;
  phaseErrors?: number[];
}

export interface Baseline {
  id: ID;
  projectName: string;
  date: string;
  locPerPM: number;
  fpPerPM?: number;
  costPerFP?: number;
  errorsPerKLOC: number;
  defectsPerKLOC: number;
  dre: number;
}

export interface AIText {
  text: string;
  generatedAt: string;
  edited: boolean;
  /** Structured parts of the draft (status explainer / report summary), kept for display and "Copy as email". */
  headline?: string;
  points?: { title: string; items: string[] }[];
  /** Fingerprint of the inputs the draft was based on, to flag it as out of date. */
  basis?: string;
}

export interface Project {
  id: ID;
  name: string;
  description: string;
  client?: string;
  type: ProjectType;
  currency: Currency;
  laborRatePerPM: number;
  startDate: string;
  durationUnit: DurationUnit;
  createdAt: string;
  updatedAt: string;
  estimation: EstimationData;
  schedule: ScheduleData;
  risks: Risk[];
  riskCutoff: number;
  riskSort?: "exposure" | "pressman"; // order the cutoff line applies to (default exposure)
  metrics?: ProjectMetricsInput;
  aiNotes?: { statusExplanation?: AIText; reportSummary?: AIText };
}
