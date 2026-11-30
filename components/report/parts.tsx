import { Tex } from "@/components/common/Tex";
import { cn } from "@/lib/utils";

/** A numbered report section. `breakBefore` starts it on a new printed page. */
export function ReportSection({
  n,
  title,
  children,
  breakBefore = false,
}: {
  n: number;
  title: string;
  children: React.ReactNode;
  breakBefore?: boolean;
}) {
  return (
    <section className={cn("mt-12 first:mt-0 print:mt-8", breakBefore && "print-break print:mt-0")} aria-labelledby={`rs-${n}`}>
      <h2 id={`rs-${n}`} className="mb-5 flex items-baseline gap-3 border-b border-border pb-2 text-h2">
        <span className="font-mono text-[18px] text-muted">{n}</span>
        {title}
      </h2>
      <div className="flex flex-col gap-6">{children}</div>
    </section>
  );
}

export function SubHead({ children }: { children: React.ReactNode }) {
  return <h3 className="text-[15px] font-semibold leading-6">{children}</h3>;
}

/** Plain report table: first column left-aligned, the rest right-aligned numbers unless `left` lists them. */
export function RTable({
  caption,
  head,
  rows,
  left = [0],
  highlight,
}: {
  caption: string;
  head: React.ReactNode[];
  rows: React.ReactNode[][];
  left?: number[];
  highlight?: (rowIndex: number) => boolean;
}) {
  return (
    <div className="avoid-break overflow-x-auto">
      <table className="w-full border-collapse text-[12.5px]">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-text/70">
            {head.map((h, i) => (
              <th key={i} scope="col" className={cn("px-2 py-1.5 font-semibold first:pl-0 last:pr-0", left.includes(i) ? "text-left" : "text-right")}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={ri} className={cn("border-b border-border", highlight?.(ri) && "bg-surface-2")}>
              {r.map((cell, ci) => (
                <td
                  key={ci}
                  className={cn("px-2 py-1.5 align-top first:pl-0 last:pr-0", left.includes(ci) ? "text-left" : "text-right font-mono tabular-nums")}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Label/value pairs in a compact grid. */
export function Facts({ items, cols = 3 }: { items: [string, React.ReactNode][]; cols?: 2 | 3 | 4 }) {
  return (
    <dl className={cn("avoid-break grid gap-x-6 gap-y-3", cols === 2 && "grid-cols-2", cols === 3 && "grid-cols-2 sm:grid-cols-3", cols === 4 && "grid-cols-2 sm:grid-cols-4")}>
      {items.map(([k, v]) => (
        <div key={k}>
          <dt className="text-small text-muted">{k}</dt>
          <dd className="font-mono text-[15px] font-semibold tabular-nums">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Formula lines ("show working") printed in full. */
export function Working({ steps }: { steps: string[] }) {
  return (
    <ol className="avoid-break flex flex-col gap-1.5 rounded-lg border border-border bg-surface-2/60 px-4 py-3 text-[13px]">
      {steps.map((t, i) => (
        <li key={i} className="overflow-x-auto">
          <Tex tex={t} />
        </li>
      ))}
    </ol>
  );
}

export function Muted({ children }: { children: React.ReactNode }) {
  return <p className="text-[13px] text-muted">{children}</p>;
}
