"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { fieldClass } from "@/components/ui/input";

/**
 * Numeric input that keeps the user's text while typing ("1." / "") and only commits valid numbers.
 * Out-of-range values show an inline error and are not committed (SPEC §7: no negatives, ranges).
 */
export function NumberInput({
  value,
  onChange,
  min = 0,
  max,
  step = 1,
  className,
  id,
  "aria-label": ariaLabel,
  suffix,
  disabled,
  placeholder,
  onClear,
}: {
  value: number | undefined;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  step?: number;
  className?: string;
  id?: string;
  "aria-label"?: string;
  suffix?: string;
  disabled?: boolean;
  placeholder?: string;
  /** Optional fields: called when the user empties the input. */
  onClear?: () => void;
}) {
  const [text, setText] = useState(value === undefined || !Number.isFinite(value) ? "" : String(value));
  const [error, setError] = useState<string | null>(null);
  const focused = useRef(false);

  useEffect(() => {
    if (!focused.current) {
      setText(value === undefined || !Number.isFinite(value) ? "" : String(value));
      setError(null);
    }
  }, [value]);

  const commit = (t: string) => {
    setText(t);
    // Mid-typing states: keep the text, don't commit, don't nag.
    if (t.trim() === "" && onClear) return (setError(null), onClear());
    if (t.trim() === "" || t === "-" || t.endsWith(".")) return setError(null);
    const n = Number(t);
    if (!Number.isFinite(n)) return setError("Enter a number");
    if (min !== undefined && n < min) return setError(min === 0 ? "Can't be negative" : `Minimum ${min}`);
    if (max !== undefined && n > max) return setError(`Maximum ${max}`);
    setError(null);
    onChange(n);
  };

  return (
    <span className={cn("relative block", className)}>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        aria-label={ariaLabel}
        aria-invalid={!!error}
        disabled={disabled}
        placeholder={placeholder}
        value={text}
        onFocus={() => (focused.current = true)}
        onBlur={() => {
          focused.current = false;
          if (error || (text.trim() === "" && !onClear)) {
            setText(value === undefined || !Number.isFinite(value) ? "" : String(value));
            setError(null);
          }
        }}
        onChange={(e) => commit(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
          e.preventDefault();
          const base = Number.isFinite(Number(text)) ? Number(text) : (value ?? 0);
          let n = +(base + (e.key === "ArrowUp" ? step : -step)).toFixed(6);
          if (min !== undefined) n = Math.max(min, n);
          if (max !== undefined) n = Math.min(max, n);
          commit(String(n));
        }}
        className={cn(fieldClass, "font-mono tabular-nums", suffix && "pr-9")}
      />
      {suffix && (
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-small text-muted">
          {suffix}
        </span>
      )}
      {error && (
        <span role="alert" className="absolute left-0 top-full z-10 mt-0.5 whitespace-nowrap text-[11px] text-danger">
          {error}
        </span>
      )}
    </span>
  );
}
