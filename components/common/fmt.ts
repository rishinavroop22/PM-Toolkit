import { formatCurrency, formatNumber } from "@/lib/format";
import type { Currency } from "@/lib/types";

/** Display formatters for result cards. Non-finite → "—". */
export const fmt = {
  n: (d = 2) => (v: number) => formatNumber(v, d),
  int: (v: number) => formatNumber(v, 0),
  money: (c: Currency) => (v: number) => formatCurrency(v, c),
  pct: (d = 1) => (v: number) => (Number.isFinite(v) ? `${v.toFixed(d)}%` : "—"),
  ratio: (d = 2) => (v: number) => (Number.isFinite(v) ? v.toFixed(d) : "—"),
};
