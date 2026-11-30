import type { Currency } from "./types";

const LOCALE: Record<Currency, string> = { INR: "en-IN", USD: "en-US" };

/** Currency with lakh/crore grouping for INR (₹21,00,000). */
export function formatCurrency(value: number, currency: Currency = "INR", fractionDigits = 0): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat(LOCALE[currency], {
    style: "currency",
    currency,
    maximumFractionDigits: fractionDigits,
    minimumFractionDigits: fractionDigits,
  }).format(value);
}

/** Compact currency: ₹23.47 L / ₹1.2 Cr, or $428K / $1.2M. */
export function formatCurrencyCompact(value: number, currency: Currency = "INR"): string {
  if (!Number.isFinite(value)) return "—";
  const sign = value < 0 ? "−" : "";
  const abs = Math.abs(value);
  if (currency === "INR") {
    if (abs >= 1e7) return `${sign}₹${trim(abs / 1e7)} Cr`;
    if (abs >= 1e5) return `${sign}₹${trim(abs / 1e5)} L`;
    return `${sign}${formatCurrency(abs, "INR")}`;
  }
  if (abs >= 1e6) return `${sign}$${trim(abs / 1e6)}M`;
  if (abs >= 1e3) return `${sign}$${trim(abs / 1e3)}K`;
  return `${sign}${formatCurrency(abs, "USD")}`;
}

function trim(n: number): string {
  return n.toFixed(2).replace(/\.?0+$/, "");
}

export function formatNumber(value: number, fractionDigits = 2, currency: Currency = "INR"): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat(LOCALE[currency], {
    maximumFractionDigits: fractionDigits,
    minimumFractionDigits: 0,
  }).format(value);
}

export function formatPercent(ratio: number, fractionDigits = 1): string {
  if (!Number.isFinite(ratio)) return "—";
  return `${(ratio * 100).toFixed(fractionDigits)}%`;
}

export function formatDate(iso: string | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function currencySymbol(currency: Currency): string {
  return currency === "INR" ? "₹" : "$";
}
