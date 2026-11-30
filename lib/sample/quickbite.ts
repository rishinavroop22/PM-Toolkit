// QuickBite sample project — SPEC §9. Also the acceptance-test data set.
import type { FPComplexity, FPItem, FPType, Project, Risk, Task } from "../types";
import { nominalEffortMultipliers, nominalScaleFactors } from "../defaults";
import { newId, nowISO } from "../utils";

const FP_NAMES: Record<FPType, string[]> = {
  EI: [
    "Login", "Signup", "Add to cart", "Update cart", "Place order", "Add address",
    "Apply coupon", "Rate order", "Admin add item", "Admin edit item",
    "Admin update order status", "Update profile",
  ],
  EO: [
    "Order confirmation email", "Order receipt / invoice", "Daily sales report",
    "Delivery status notification", "Restaurant payout statement", "Admin dashboard summary",
    "Popular items report", "Refund confirmation",
  ],
  EQ: [
    "Search menu", "View item details", "View cart", "View order history", "Track order",
    "View profile", "View saved addresses", "Admin view orders", "View ratings",
    "Check coupon validity",
  ],
  ILF: ["Users", "Menu items", "Orders", "Carts", "Addresses", "Coupons"],
  EIF: ["Payment gateway", "Maps service", "SMS service"],
};

export const QUICKBITE_GSC = [3, 3, 3, 3, 3, 4, 4, 3, 3, 2, 3, 3, 2, 3]; // Σ = 42

function fpItems(): FPItem[] {
  const complexity: FPComplexity = "average";
  return (Object.keys(FP_NAMES) as FPType[]).flatMap((type) =>
    FP_NAMES[type].map((name) => ({
      id: newId("fp_"),
      name,
      type,
      complexity,
      source: "manual" as const,
      approved: true,
    })),
  );
}

/** Task IDs are the letters from the spec so the CPM test can refer to them. */
export function quickbiteTasks(): Task[] {
  return [
    { id: "A", name: "Requirements & SRS", duration: 6, dependsOn: [], phase: "analysis", budget: 200000, actualCost: 210000, percentComplete: 100, assignee: "Priya" },
    { id: "B", name: "UI/UX design", duration: 5, dependsOn: ["A"], phase: "design", budget: 150000, actualCost: 160000, percentComplete: 100, assignee: "Arjun" },
    { id: "C", name: "Database design", duration: 4, dependsOn: ["A"], phase: "design", budget: 100000, actualCost: 110000, percentComplete: 100, assignee: "Meera" },
    { id: "D", name: "Backend APIs", duration: 16, dependsOn: ["C"], phase: "coding", budget: 600000, actualCost: 340000, percentComplete: 50, assignee: "Meera" },
    { id: "E", name: "Frontend screens", duration: 14, dependsOn: ["B"], phase: "coding", budget: 450000, actualCost: 260000, percentComplete: 55, assignee: "Arjun" },
    { id: "F", name: "Payment integration", duration: 6, dependsOn: ["D"], phase: "coding", budget: 200000, actualCost: 0, percentComplete: 0, assignee: "Rahul" },
    { id: "G", name: "Integration & testing", duration: 8, dependsOn: ["E", "F"], phase: "testing", budget: 350000, actualCost: 0, percentComplete: 0, assignee: "Sneha" },
    { id: "H", name: "Deployment", duration: 2, dependsOn: ["G"], phase: "deployment", budget: 50000, actualCost: 0, percentComplete: 0, assignee: "Rahul" },
  ];
}

const emptyRmmm = { mitigation: "", monitoring: "", management: "" };

export function quickbiteRisks(): Risk[] {
  const base = { status: "open" as const, source: "manual" as const, approved: true };
  return [
    {
      ...base, id: newId("r_"), title: "Client keeps changing requirements", category: "CU",
      probability: 0.6, costImpact: 150000, impactLevel: 2,
      rmmm: {
        mitigation: "Freeze scope per sprint; route every change through a written change request with effort and cost impact.",
        monitoring: "Track the number of change requests per week and the share of stories reopened after sign-off.",
        management: "Re-baseline the estimate, renegotiate the delivery date or move features to a phase-2 release.",
      },
    },
    { ...base, id: newId("r_"), title: "Payment gateway integration problems", category: "TE", probability: 0.4, costImpact: 200000, impactLevel: 2, rmmm: { ...emptyRmmm } },
    { ...base, id: newId("r_"), title: "Key backend developer leaves", category: "ST", probability: 0.2, costImpact: 300000, impactLevel: 1, rmmm: { ...emptyRmmm } },
    { ...base, id: newId("r_"), title: "Schedule tighter than estimate", category: "BU", probability: 0.5, costImpact: 100000, impactLevel: 2, rmmm: { ...emptyRmmm } },
    { ...base, id: newId("r_"), title: "Server costs higher than planned", category: "BU", probability: 0.3, costImpact: 40000, impactLevel: 3, rmmm: { ...emptyRmmm } },
  ];
}

export const QUICKBITE_START = "2026-06-01";

function addWeeks(iso: string, weeks: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + weeks * 7);
  return d.toISOString().slice(0, 10);
}

export function createQuickBite(): Project {
  const now = nowISO();
  return {
    id: newId("p_"),
    name: "QuickBite Food Ordering App",
    description:
      "A web app for a cloud kitchen: customers browse the menu, add items to a cart, pay online and track delivery; admins manage menu items, orders and coupons and see daily sales reports. Integrates a payment gateway, a maps service and an SMS service.",
    client: "QuickBite Kitchens Pvt. Ltd.",
    type: "web",
    currency: "INR",
    laborRatePerPM: 60000,
    startDate: QUICKBITE_START,
    durationUnit: "weeks",
    createdAt: now,
    updatedAt: now,
    estimation: {
      fp: { items: fpItems(), gsc: [...QUICKBITE_GSC], fpPerPM: 6.5 },
      loc: {
        modules: [
          { id: newId("m_"), name: "User & Login", opt: 1500, likely: 2000, pess: 3100 },
          { id: newId("m_"), name: "Menu & Search", opt: 2000, likely: 3000, pess: 4600 },
          { id: newId("m_"), name: "Cart & Orders", opt: 3000, likely: 4500, pess: 6600 },
          { id: newId("m_"), name: "Payment", opt: 1800, likely: 2500, pess: 3800 },
          { id: newId("m_"), name: "Admin & Reports", opt: 1500, likely: 2200, pess: 3500 },
        ],
        locPerPM: 450,
      },
      cocomo: {
        mode: "post-architecture",
        useLocFromModule: true,
        scaleFactors: { ...nominalScaleFactors(), PREC: "H", FLEX: "H", TEAM: "H" },
        effortMultipliers: { ...nominalEffortMultipliers(), ACAP: "H", PCAP: "H", TOOL: "H" },
      },
      // Agreed = average of FP, LOC and COCOMO-II (§10 reconcile: mean ≈ 33.94 PM); recomputed live from the methods.
      agreed: { method: "average", effortPM: 33.94 },
    },
    schedule: {
      tasks: quickbiteTasks(),
      statusDate: addWeeks(QUICKBITE_START, 20),
      evaMode: "manual",
      evaManual: { BAC: 2100000, BCWS: 1000000, BCWP: 850000, ACWP: 950000 },
      evaRule: "linear",
    },
    risks: quickbiteRisks(),
    riskCutoff: 4,
    metrics: {
      errorsBeforeRelease: 180,
      defectsAfterRelease: 20,
      actualLOC: 15200,
      actualEffortPM: 38,
      actualCost: 2280000,
      docPages: 120,
      people: 5,
    },
  };
}
