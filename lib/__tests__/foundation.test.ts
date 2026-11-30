import { describe, expect, it } from "vitest";
import { formatCurrency, formatCurrencyCompact } from "../format";
import { createQuickBite } from "../sample/quickbite";
import { projectFileSchema } from "../schemas";
import { createEmptyProject } from "../defaults";

describe("format", () => {
  it("groups INR in lakhs", () => {
    expect(formatCurrency(2100000, "INR")).toBe("₹21,00,000");
  });
  it("formats compact INR and USD", () => {
    expect(formatCurrencyCompact(2347000, "INR")).toBe("₹23.47 L");
    expect(formatCurrencyCompact(-247000, "INR")).toBe("−₹2.47 L");
    expect(formatCurrencyCompact(428000, "USD")).toBe("$428K");
  });
});

describe("QuickBite sample data (SPEC §9)", () => {
  const p = createQuickBite();
  it("has the spec's FP counts, all average, GSC Σ = 42", () => {
    const count = (t: string) => p.estimation.fp.items.filter((i) => i.type === t).length;
    expect([count("EI"), count("EO"), count("EQ"), count("ILF"), count("EIF")]).toEqual([12, 8, 10, 6, 3]);
    expect(p.estimation.fp.items.every((i) => i.complexity === "average")).toBe(true);
    expect(p.estimation.fp.gsc).toHaveLength(14);
    expect(p.estimation.fp.gsc.reduce((a, b) => a + b, 0)).toBe(42);
  });
  it("has BAC ₹21,00,000 and cutoff after the 4th risk", () => {
    expect(p.schedule.tasks.reduce((a, t) => a + t.budget, 0)).toBe(2100000);
    expect(p.riskCutoff).toBe(4);
    expect(p.risks).toHaveLength(5);
  });
});

describe("import schema", () => {
  it("accepts an exported QuickBite file and an empty project", () => {
    const p = createQuickBite();
    expect(projectFileSchema.safeParse({ format: "pm-toolkit-project", version: 1, project: p }).success).toBe(true);
    expect(projectFileSchema.safeParse(createEmptyProject({ name: "X" })).success).toBe(true);
  });
  it("rejects invalid data", () => {
    const p = createQuickBite();
    const bad = { ...p, risks: [{ ...p.risks[0], probability: 1.5 }] };
    expect(projectFileSchema.safeParse(bad).success).toBe(false);
    expect(projectFileSchema.safeParse({ hello: "world" }).success).toBe(false);
  });
});
