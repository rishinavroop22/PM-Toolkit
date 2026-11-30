// OO estimation (Lorenz & Kidd) — SPEC §5.1f.
import type { OOInput, OOUIType } from "../types";
import { safeDiv } from "./util";

export const UI_MULTIPLIERS: Record<OOUIType, { label: string; multiplier: number }> = {
  none: { label: "No UI", multiplier: 2.0 },
  text: { label: "Text-based UI", multiplier: 2.25 },
  gui: { label: "GUI", multiplier: 2.5 },
  complexGui: { label: "Complex GUI", multiplier: 3.0 },
};

export interface OOResult {
  multiplier: number;
  supportClasses: number; // key × (multiplier − 1)
  totalClasses: number; // key × multiplier
  effortDays: number; // total × person-days per class
  effortPM: number; // effortDays / daysPerPM
}

export function computeOO(input: OOInput): OOResult {
  const multiplier = UI_MULTIPLIERS[input.uiType].multiplier;
  const supportClasses = input.keyClasses * (multiplier - 1);
  const totalClasses = input.keyClasses * multiplier;
  const effortDays = totalClasses * input.personDaysPerClass;
  return { multiplier, supportClasses, totalClasses, effortDays, effortPM: safeDiv(effortDays, input.daysPerPM) };
}
