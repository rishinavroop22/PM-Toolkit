import type { Project, Risk, RiskStatus } from "@/lib/types";
import { newId, nowISO } from "@/lib/utils";

export const STATUS_LABEL: Record<RiskStatus, string> = {
  open: "Open",
  monitoring: "Monitoring",
  occurred: "Occurred",
  closed: "Closed",
};

/** Allowed lifecycle moves: open → monitoring → occurred / closed (SPEC §5.3). */
export const NEXT_STATUS: Record<RiskStatus, RiskStatus[]> = {
  open: ["monitoring", "closed"],
  monitoring: ["occurred", "closed"],
  occurred: ["closed"],
  closed: ["open"],
};

export function setRiskStatus(d: Project, id: string, status: RiskStatus) {
  const r = d.risks.find((x) => x.id === id);
  if (!r || r.status === status) return;
  r.status = status;
  r.statusHistory = [...(r.statusHistory ?? []), { status, at: nowISO() }];
}

export function newRisk(): Risk {
  return {
    id: newId("r_"),
    title: "",
    category: "PS",
    probability: 0.3,
    costImpact: 0,
    impactLevel: 3,
    status: "open",
    statusHistory: [{ status: "open", at: nowISO() }],
    rmmm: { mitigation: "", monitoring: "", management: "" },
    source: "manual",
    approved: true,
  };
}
