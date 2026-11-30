"use client";

/** A list of 0–5 rating sliders with a weight column (UCP technical / environmental factors). */
export function RatingList({
  idPrefix,
  factors,
  values,
  onChange,
}: {
  idPrefix: string;
  factors: { name: string; weight: number }[];
  values: number[];
  onChange: (index: number, value: number) => void;
}) {
  return (
    <ul className="grid gap-x-8 gap-y-3 md:grid-cols-2">
      {factors.map((f, i) => (
        <li key={f.name} className="flex min-w-0 items-center gap-3">
          <label htmlFor={`${idPrefix}-${i}`} className="flex min-w-0 flex-1 items-center gap-1.5 text-[13px]">
            <span className="w-5 shrink-0 font-mono text-small text-muted">{i + 1}</span>
            <span className="truncate" title={f.name}>
              {f.name}
            </span>
            <span className={`ml-auto shrink-0 font-mono text-[11px] ${f.weight < 0 ? "text-danger" : "text-muted"}`} title="Weight">
              ×{f.weight}
            </span>
          </label>
          <input
            id={`${idPrefix}-${i}`}
            type="range"
            min={0}
            max={5}
            step={1}
            value={values[i] ?? 0}
            onChange={(e) => onChange(i, Number(e.target.value))}
            className="w-20 accent-[var(--primary)] sm:w-28"
          />
          <span className="w-4 text-right font-mono text-[13px] tabular-nums">{values[i] ?? 0}</span>
        </li>
      ))}
    </ul>
  );
}
