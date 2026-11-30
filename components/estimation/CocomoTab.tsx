"use client";

import { useMemo } from "react";
import { useProject } from "@/components/common/useProject";
import { ResultCard, type WorkingStep } from "@/components/common/ResultCard";
import { SectionCard } from "@/components/common/SectionCard";
import { NumberInput } from "@/components/common/NumberInput";
import { Segmented } from "@/components/common/Segmented";
import { Callout } from "@/components/common/Callout";
import { fmt } from "@/components/common/fmt";
import { tm, tn } from "@/components/common/Tex";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  COCOMO_A,
  COCOMO_B,
  COCOMO_C,
  COCOMO_D,
  EM_INFO,
  EM_TABLE,
  OP_PRODUCTIVITY,
  OP_WEIGHTS,
  RATING_LABELS,
  RATINGS,
  SF_INFO,
  SF_TABLE,
  computeApplicationComposition,
  computePostArchitecture,
} from "@/lib/calc/cocomo";
import { computeLOC } from "@/lib/calc/loc";
import type { EMKey, ObjectPointsInput, OPLevel, Rating, SFKey } from "@/lib/types";

const EM_GROUPS: { label: string; keys: EMKey[] }[] = [
  { label: "Product", keys: ["RELY", "DATA", "CPLX", "RUSE", "DOCU"] },
  { label: "Platform", keys: ["TIME", "STOR", "PVOL"] },
  { label: "Personnel", keys: ["ACAP", "PCAP", "PCON", "APEX", "PLEX", "LTEX"] },
  { label: "Project", keys: ["TOOL", "SITE", "SCED"] },
];

function defaultObjectPoints(): ObjectPointsInput {
  return {
    screens: { simple: 0, medium: 0, difficult: 0 },
    reports: { simple: 0, medium: 0, difficult: 0 },
    components3GL: 0,
    reusePct: 0,
    productivity: "N",
  };
}

function DriverRow({
  code,
  info,
  row,
  value,
  onChange,
}: {
  code: string;
  info: string;
  row: Partial<Record<Rating, number>>;
  value: Rating;
  onChange: (r: Rating) => void;
}) {
  const id = `drv-${code}`;
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_170px] items-center gap-3 border-b border-border/60 py-2 last:border-0">
      <div className="min-w-0">
        <label htmlFor={id} className="font-mono text-[13px] font-semibold">
          {code}
        </label>
        <p className="text-small font-normal text-muted">{info}</p>
      </div>
      <Select value={value} onValueChange={(v) => onChange(v as Rating)}>
        <SelectTrigger id={id} aria-label={`${code} rating`}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {RATINGS.map((rt) => (
            <SelectItem key={rt} value={rt} disabled={row[rt] === undefined}>
              {RATING_LABELS[rt]}
              {row[rt] !== undefined ? ` · ${row[rt]!.toFixed(2)}` : " · n/a"}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </li>
  );
}

export function CocomoTab() {
  const { project, mutate } = useProject();
  const co = project.estimation.cocomo;
  const c = project.currency;
  const locTotal = useMemo(
    () => (project.estimation.loc.modules.length ? computeLOC({ ...project.estimation.loc, laborRatePerPM: 0 }).totalLOC : 0),
    [project.estimation.loc],
  );
  const ksloc = co.useLocFromModule ? locTotal / 1000 : (co.ksloc ?? 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          label="COCOMO-II mode"
          value={co.mode}
          onChange={(mode) =>
            mutate((d) => {
              d.estimation.cocomo.mode = mode;
              if (mode === "application-composition" && !d.estimation.cocomo.objectPoints)
                d.estimation.cocomo.objectPoints = defaultObjectPoints();
            })
          }
          options={[
            { value: "post-architecture", label: "Post-architecture" },
            { value: "application-composition", label: "Application composition" },
          ]}
        />
        <p className="text-small font-normal text-muted">
          {co.mode === "post-architecture"
            ? "Detailed model once the architecture is known: size, 5 scale factors, 17 effort multipliers."
            : "Early prototyping model: count screens, reports and 3GL components as object points."}
        </p>
      </div>
      {co.mode === "post-architecture" ? (
        renderPostArch(ksloc, locTotal)
      ) : (
        renderAppComposition(co.objectPoints ?? defaultObjectPoints(), c)
      )}
    </div>
  );

  function renderPostArch(ksloc: number, locTotal: number) {
    let r: ReturnType<typeof computePostArchitecture> | null = null;
    let error: string | null = null;
    try {
      r = computePostArchitecture({ ksloc, scaleFactors: co.scaleFactors, effortMultipliers: co.effortMultipliers });
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
    const cost = r ? r.pm * project.laborRatePerPM : NaN;
    const sfTerms = (Object.keys(SF_TABLE) as SFKey[]).map((k) => tn(SF_TABLE[k][co.scaleFactors[k]] ?? NaN, 2));
    const emNonNominal = (Object.keys(EM_TABLE) as EMKey[]).filter((k) => co.effortMultipliers[k] !== "N" && k !== "SCED");
    const working: Record<string, WorkingStep[]> = r
      ? {
          sf: [{ tex: `\\sum SF = ${sfTerms.join(" + ")} = ${tn(r.sumSF, 2)}` }],
          e: [{ tex: `E = B + 0.01 \\times \\sum SF = ${COCOMO_B} + 0.01 \\times ${tn(r.sumSF, 2)} = ${tn(r.E, 4)}` }],
          em: [
            {
              label: emNonNominal.length ? "Nominal drivers are 1.00 and drop out" : "All drivers nominal",
              tex: `\\prod EM = ${
                emNonNominal.length
                  ? emNonNominal.map((k) => `${tn(EM_TABLE[k][co.effortMultipliers[k]] ?? NaN, 2)}_{\\text{${k}}}`).join(" \\times ")
                  : "1"
              }${co.effortMultipliers.SCED !== "N" ? ` \\times ${tn(EM_TABLE.SCED[co.effortMultipliers.SCED] ?? NaN, 2)}_{\\text{SCED}}` : ""} = ${tn(r.piEM, 4)}`,
            },
          ],
          pm: [
            { tex: `PM = A \\times \\text{KSLOC}^{E} \\times \\prod EM` },
            { tex: `= ${COCOMO_A} \\times ${tn(ksloc, 2)}^{${tn(r.E, 4)}} \\times ${tn(r.piEM, 4)} = ${tn(r.pm, 2)}` },
          ],
          tdev: [
            { tex: `F = D + 0.2 \\times (E - B) = ${COCOMO_D} + 0.2 \\times (${tn(r.E, 4)} - ${COCOMO_B}) = ${tn(r.F, 4)}` },
            { label: "PM_NS = PM with SCED nominal", tex: `PM_{NS} = ${tn(r.pmNS, 2)}` },
            {
              tex: `TDEV = C \\times PM_{NS}^{F} \\times \\tfrac{SCED\\%}{100} = ${COCOMO_C} \\times ${tn(r.pmNS, 2)}^{${tn(r.F, 4)}} \\times ${tn(r.scedPercent / 100, 2)} = ${tn(r.tdev, 2)}`,
            },
          ],
          staff: [{ tex: `\\text{Staff} = \\dfrac{PM}{TDEV} = \\dfrac{${tn(r.pm, 2)}}{${tn(r.tdev, 2)}} = ${tn(r.staff, 2)}` }],
          cost: [{ tex: `\\text{Cost} = PM \\times \\text{rate} = ${tn(r.pm, 2)} \\times ${tm(project.laborRatePerPM, c)} = ${tm(cost, c)}` }],
        }
      : {};

    return (
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          <SectionCard title="Size" description="Thousands of source lines of code.">
            <div className="flex flex-wrap items-end gap-4">
              <Segmented
                label="Size source"
                value={co.useLocFromModule ? "loc" : "manual"}
                onChange={(v) =>
                  mutate((d) => {
                    d.estimation.cocomo.useLocFromModule = v === "loc";
                    if (v === "manual" && d.estimation.cocomo.ksloc === undefined)
                      d.estimation.cocomo.ksloc = Math.round(locTotal / 100) / 10;
                  })
                }
                options={[
                  { value: "loc", label: "From LOC module" },
                  { value: "manual", label: "Type it in" },
                ]}
              />
              {co.useLocFromModule ? (
                <p className="font-mono text-[15px] tabular-nums">
                  {tn(ksloc, 2).replace(/\{,\}/g, ",")} <span className="font-sans text-small text-muted">KSLOC</span>
                </p>
              ) : (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="ksloc">KSLOC</Label>
                  <NumberInput
                    id="ksloc"
                    value={co.ksloc}
                    step={0.5}
                    className="w-36"
                    onChange={(n) =>
                      mutate((d) => {
                        d.estimation.cocomo.ksloc = n;
                      })
                    }
                  />
                </div>
              )}
            </div>
            {co.useLocFromModule && locTotal === 0 && (
              <Callout tone="warning" className="mt-3">
                The LOC tab has no modules yet — add them there, or type KSLOC in directly.
              </Callout>
            )}
          </SectionCard>

          <SectionCard title="Scale factors" description="Drive the exponent E — how effort grows with size.">
            <ul>
              {(Object.keys(SF_TABLE) as SFKey[]).map((k) => (
                <DriverRow
                  key={k}
                  code={k}
                  info={SF_INFO[k]}
                  row={SF_TABLE[k]}
                  value={co.scaleFactors[k]}
                  onChange={(v) =>
                    mutate((d) => {
                      d.estimation.cocomo.scaleFactors[k] = v;
                    })
                  }
                />
              ))}
            </ul>
          </SectionCard>

          <SectionCard title="Effort multipliers" description="Multiply effort up or down. Ratings that the model doesn't define are disabled.">
            <div className="grid gap-x-8 lg:grid-cols-2">
              {EM_GROUPS.map((g) => (
                <div key={g.label} className="mb-2">
                  <h3 className="pt-2 text-small text-muted">{g.label}</h3>
                  <ul>
                    {g.keys.map((k) => (
                      <DriverRow
                        key={k}
                        code={k}
                        info={EM_INFO[k]}
                        row={EM_TABLE[k]}
                        value={co.effortMultipliers[k]}
                        onChange={(v) =>
                          mutate((d) => {
                            d.estimation.cocomo.effortMultipliers[k] = v;
                          })
                        }
                      />
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>

        <aside className="flex flex-col gap-4 xl:sticky xl:top-20 xl:self-start">
          {error && <Callout tone="danger">{error}</Callout>}
          {r && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <ResultCard label="ΣSF" value={r.sumSF} format={fmt.ratio(2)} working={working.sf} />
                <ResultCard label="Exponent E" value={r.E} format={fmt.ratio(4)} working={working.e} />
              </div>
              <ResultCard label="ΠEM" value={r.piEM} format={fmt.ratio(4)} working={working.em} />
              <ResultCard label="Effort" value={r.pm} format={fmt.n(2)} unit="person-months" emphasis working={working.pm} />
              <div className="grid grid-cols-2 gap-3">
                <ResultCard label="Schedule (TDEV)" value={r.tdev} format={fmt.n(2)} unit="months" working={working.tdev} />
                <ResultCard label="Average staff" value={r.staff} format={fmt.n(1)} unit="people" working={working.staff} />
              </div>
              <ResultCard label="Cost" value={cost} format={fmt.money(c)} working={working.cost} />
            </>
          )}
          {!r && !error && <Callout tone="info">Enter a size to see the estimate.</Callout>}
        </aside>
      </div>
    );
  }

  function renderAppComposition(op: ObjectPointsInput, currency: typeof c) {
    const r = computeApplicationComposition(op);
    const cost = r.effortPM * project.laborRatePerPM;
    const levels: OPLevel[] = ["simple", "medium", "difficult"];
    const set = (fn: (o: ObjectPointsInput) => void) =>
      mutate((d) => {
        if (!d.estimation.cocomo.objectPoints) d.estimation.cocomo.objectPoints = defaultObjectPoints();
        fn(d.estimation.cocomo.objectPoints);
      });
    const terms = [
      ...levels.filter((l) => op.screens[l]).map((l) => `${op.screens[l]}\\times${OP_WEIGHTS.screens[l]}`),
      ...levels.filter((l) => op.reports[l]).map((l) => `${op.reports[l]}\\times${OP_WEIGHTS.reports[l]}`),
      ...(op.components3GL ? [`${op.components3GL}\\times${OP_WEIGHTS.component3GL}`] : []),
    ];
    return (
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <SectionCard title="Object points" description="Count each screen, report and 3GL component by complexity.">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[460px] text-[13px]">
              <thead>
                <tr className="border-b border-border text-left text-small text-muted">
                  <th className="py-2 pr-3 font-medium">Object</th>
                  {levels.map((l) => (
                    <th key={l} className="px-2 py-2 font-medium capitalize">
                      {l}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(["screens", "reports"] as const).map((kind) => (
                  <tr key={kind} className="border-b border-border/60">
                    <td className="py-2 pr-3 capitalize">{kind}</td>
                    {levels.map((l) => (
                      <td key={l} className="px-2 py-2">
                        <NumberInput
                          value={op[kind][l]}
                          aria-label={`${kind} ${l}`}
                          suffix={`×${OP_WEIGHTS[kind][l]}`}
                          onChange={(n) => set((o) => (o[kind][l] = Math.round(n)))}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <td className="py-2 pr-3">3GL components</td>
                  <td className="px-2 py-2" colSpan={3}>
                    <NumberInput
                      value={op.components3GL}
                      aria-label="3GL components"
                      suffix="×10"
                      className="w-36"
                      onChange={(n) => set((o) => (o.components3GL = Math.round(n)))}
                    />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="mt-5 flex flex-wrap gap-6">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="reuse">Reuse</Label>
              <NumberInput id="reuse" value={op.reusePct} max={100} suffix="%" className="w-32" onChange={(n) => set((o) => (o.reusePct = n))} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="prod">Developer experience & environment maturity</Label>
              <Select value={op.productivity} onValueChange={(v) => set((o) => (o.productivity = v as Rating))}>
                <SelectTrigger id="prod" className="w-60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {RATINGS.map((rt) => (
                    <SelectItem key={rt} value={rt} disabled={OP_PRODUCTIVITY[rt] === undefined}>
                      {RATING_LABELS[rt]}
                      {OP_PRODUCTIVITY[rt] !== undefined ? ` · PROD ${OP_PRODUCTIVITY[rt]}` : " · n/a"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </SectionCard>
        <aside className="flex flex-col gap-4 xl:sticky xl:top-20 xl:self-start">
          <div className="grid grid-cols-2 gap-3">
            <ResultCard label="Object points" value={r.op} format={fmt.int} working={[{ tex: `OP = ${terms.join(" + ") || "0"} = ${tn(r.op, 0)}` }]} />
            <ResultCard
              label="New object points"
              value={r.nop}
              format={fmt.n(1)}
              working={[{ tex: `NOP = OP \\times \\tfrac{100 - \\%reuse}{100} = ${tn(r.op, 0)} \\times \\tfrac{${tn(100 - op.reusePct, 1)}}{100} = ${tn(r.nop, 2)}` }]}
            />
          </div>
          <ResultCard
            label="Effort"
            value={r.effortPM}
            format={fmt.n(2)}
            unit="person-months"
            emphasis
            working={[{ tex: `E = \\dfrac{NOP}{PROD} = \\dfrac{${tn(r.nop, 2)}}{${r.prod}} = ${tn(r.effortPM, 2)}` }]}
          />
          <ResultCard
            label="Cost"
            value={cost}
            format={fmt.money(currency)}
            working={[{ tex: `${tn(r.effortPM, 2)} \\times ${tm(project.laborRatePerPM, currency)} = ${tm(cost, currency)}` }]}
          />
        </aside>
      </div>
    );
  }
}
