import {
  Calculator,
  ChartGantt,
  ChartColumn,
  FileText,
  LayoutDashboard,
  ShieldExclamationPoint,
  type LucideIcon,
} from "lucide-react";

export interface ModuleNavItem {
  key: string;
  label: string;
  segment: string; // "" for overview
  icon: LucideIcon;
  accent: string; // CSS colour
  blurb: string;
}

export const MODULES: ModuleNavItem[] = [
  {
    key: "overview",
    label: "Overview",
    segment: "",
    icon: LayoutDashboard,
    accent: "var(--primary)",
    blurb: "KPIs, quote, core loop and status at a glance.",
  },
  {
    key: "estimation",
    label: "Estimation",
    segment: "estimation",
    icon: Calculator,
    accent: "var(--accent-estimation)",
    blurb: "Function points, LOC, COCOMO-II, software equation, use case points and OO — then compare, agree and decide make or buy.",
  },
  {
    key: "schedule",
    label: "Schedule",
    segment: "schedule",
    icon: ChartGantt,
    accent: "var(--accent-schedule)",
    blurb: "Tasks, critical path, Gantt, effort split and earned value.",
  },
  {
    key: "risks",
    label: "Risks",
    segment: "risks",
    icon: ShieldExclamationPoint,
    accent: "var(--accent-risks)",
    blurb: "Risk table, exposure, matrix and the RMMM plan.",
  },
  {
    key: "metrics",
    label: "Metrics",
    segment: "metrics",
    icon: ChartColumn,
    accent: "var(--accent-metrics)",
    blurb: "DRE, size- and function-oriented metrics, estimate vs actual, baselines.",
  },
  {
    key: "report",
    label: "Report",
    segment: "report",
    icon: FileText,
    accent: "var(--muted)",
    blurb: "Printable project report — print or save as PDF.",
  },
];

export function moduleHref(projectId: string, segment: string): string {
  return segment ? `/p/${projectId}/${segment}` : `/p/${projectId}`;
}
