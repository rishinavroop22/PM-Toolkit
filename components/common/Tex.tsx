"use client";

import katex from "katex";
import { useMemo } from "react";
import { cn } from "@/lib/utils";

/** Render a TeX string with KaTeX. `display` for block equations. */
export function Tex({ tex, display = false, className }: { tex: string; display?: boolean; className?: string }) {
  const html = useMemo(
    () => katex.renderToString(tex, { throwOnError: false, displayMode: display, strict: "ignore" }),
    [tex, display],
  );
  return <span className={cn("tex", className)} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Money for TeX, grouped like the UI (en-IN lakh grouping for INR). */
export function tm(value: number, currency: "INR" | "USD" = "INR"): string {
  if (!Number.isFinite(value)) return "\\text{—}";
  const s = new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", { maximumFractionDigits: 0 }).format(
    Math.abs(value),
  );
  return (value < 0 ? "-" : "") + (currency === "INR" ? "₹" : "\\$") + s.replace(/,/g, "{,}");
}

/** Number formatted for TeX: grouping with thin spaces, fixed decimals, minus sign. */
export function tn(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return "\\text{—}";
  const fixed = Math.abs(value).toFixed(digits).replace(/\.?0+$/, (m) => (m.startsWith(".") ? "" : m));
  const [int, dec] = fixed.split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, "{,}");
  return (value < 0 ? "-" : "") + grouped + (dec ? "." + dec : "");
}
