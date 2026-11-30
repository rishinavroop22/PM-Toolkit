"use client";

import { useMemo } from "react";
import { Sigma } from "lucide-react";
import { useProject } from "@/components/common/useProject";
import { ResultCard } from "@/components/common/ResultCard";
import { SectionCard } from "@/components/common/SectionCard";
import { NumberInput } from "@/components/common/NumberInput";
import { EmptyState } from "@/components/common/EmptyState";
import { Callout } from "@/components/common/Callout";
import { fmt } from "@/components/common/fmt";
import { Tex, tm, tn } from "@/components/common/Tex";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { computeLOC } from "@/lib/calc/loc";
import { computeSoftwareEquation, P_GUIDANCE, suggestB } from "@/lib/calc/softwareEquation";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

export function SoftwareEqTab() {
  const { project, mutate } = useProject();
  const c = project.currency;
  const se = project.estimation.softwareEquation;
  const locTotal = useMemo(
    () =>
      project.estimation.loc.modules.length
        ? Math.round(computeLOC({ ...project.estimation.loc, laborRatePerPM: 0 }).totalLOC)
        : 0,
    [project.estimation.loc],
  );

  const start = () =>
    mutate((d) => {
      const loc = locTotal || 10000;
      d.estimation.softwareEquation = { loc, B: Math.round(suggestB(loc) * 100) / 100, P: 28000 };
    });

  if (!se) {
    return (
      <EmptyState
        icon={Sigma}
        accent="var(--accent-estimation)"
        title="Software equation not set up"
        actions={<Button onClick={start}>Start from {locTotal ? `${formatNumber(locTotal, 0)} LOC` : "defaults"}</Button>}
      >
        Putnam&apos;s macro model: given size and a productivity parameter, it gives the minimum development time and
        the effort that goes with it.
      </EmptyState>
    );
  }

  const set = (k: "loc" | "B" | "P", n: number) =>
    mutate((d) => {
      d.estimation.softwareEquation![k] = n;
    });
  const r = computeSoftwareEquation(se);
  const cost = r.effortPM * project.laborRatePerPM;
  const bSuggest = Math.round(suggestB(se.loc) * 100) / 100;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex min-w-0 flex-col gap-6">
        <SectionCard title="Inputs" description="Size, the special-skills factor B and the productivity parameter P.">
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="se-loc">Size</Label>
                <NumberInput id="se-loc" value={se.loc} step={500} suffix="LOC" className="w-44" onChange={(n) => set("loc", n)} />
              </div>
              {locTotal > 0 && se.loc !== locTotal && (
                <Button size="sm" variant="ghost" onClick={() => set("loc", locTotal)}>
                  Use LOC total ({formatNumber(locTotal, 0)})
                </Button>
              )}
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="se-b">Special-skills factor B</Label>
                <NumberInput id="se-b" value={se.B} step={0.01} max={1} className="w-32" onChange={(n) => set("B", n)} />
              </div>
              {se.B !== bSuggest && (
                <Button size="sm" variant="ghost" onClick={() => set("B", bSuggest)}>
                  Use guidance for this size ({bSuggest})
                </Button>
              )}
              <p className="basis-full text-small font-normal text-muted">
                ≈0.16 for 5–15 KLOC, rising to ≈0.39 above 70 KLOC.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="se-p">Productivity parameter P</Label>
              <div className="flex flex-wrap items-center gap-2">
                <NumberInput id="se-p" value={se.P} step={1000} min={1} className="w-36" onChange={(n) => set("P", n)} />
                {P_GUIDANCE.map((g) => (
                  <button
                    key={g.value}
                    type="button"
                    onClick={() => set("P", g.value)}
                    aria-pressed={se.P === g.value}
                    className={cn(
                      "rounded-full border px-3 py-1 text-small transition-colors",
                      se.P === g.value
                        ? "border-primary/40 bg-primary/10 text-text"
                        : "border-border text-muted hover:text-text",
                    )}
                  >
                    {g.label} <span className="font-mono">≈{formatNumber(g.value, 0)}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="The equations">
          <div className="flex flex-col gap-3 overflow-x-auto">
            <Tex display tex={`t_{min} = 8.14 \\left(\\dfrac{LOC}{P}\\right)^{0.43}\\ \\text{months} \\quad (t_{min} > 6\\ \\text{months})`} />
            <Tex display tex={`E = 180 \\times B \\times t^{3}\\ \\text{PM},\\ t\\ \\text{in years} \\quad (E \\ge 20\\ \\text{PM})`} />
          </div>
        </SectionCard>
      </div>

      <aside className="flex flex-col gap-4 xl:sticky xl:top-20 xl:self-start">
        {r.warnings.map((w) => (
          <Callout key={w} tone="warning">
            {w}
          </Callout>
        ))}
        <ResultCard
          label="Minimum development time"
          value={r.tMinMonths}
          format={fmt.n(2)}
          unit="months"
          tone={r.warnings.length ? "warning" : "default"}
          working={[
            { tex: `t_{min} = 8.14 \\times \\left(\\tfrac{${tn(se.loc, 0)}}{${tn(se.P, 0)}}\\right)^{0.43}` },
            { tex: `= 8.14 \\times ${tn(se.loc / se.P, 4)}^{0.43} = ${tn(r.tMinMonths, 2)}\\ \\text{months}` },
          ]}
        />
        <ResultCard
          label="Effort"
          value={r.effortPM}
          format={fmt.n(2)}
          unit="person-months"
          emphasis
          tone={r.warnings.length ? "warning" : "default"}
          working={[
            { tex: `t = ${tn(r.tMinMonths, 2)} / 12 = ${tn(r.tYears, 4)}\\ \\text{years}` },
            { tex: `E = 180 \\times ${tn(se.B, 2)} \\times ${tn(r.tYears, 4)}^{3} = ${tn(r.effortPM, 2)}\\ \\text{PM}` },
          ]}
        />
        <ResultCard
          label="Cost"
          value={cost}
          format={fmt.money(c)}
          working={[{ tex: `${tn(r.effortPM, 2)} \\times ${tm(project.laborRatePerPM, c)} = ${tm(cost, c)}` }]}
        />
      </aside>
    </div>
  );
}
