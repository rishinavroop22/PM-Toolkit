"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Plus, ReceiptText, Sigma } from "lucide-react";
import { toast } from "sonner";
import { AnimatedNumber } from "@/components/common/AnimatedNumber";
import { Callout } from "@/components/common/Callout";
import { Tex, tm, tn } from "@/components/common/Tex";
import { Button, buttonVariants } from "@/components/ui/button";
import { offsetToDate } from "@/lib/calc/cpm";
import type { ProjectDerived } from "@/lib/derive";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import type { Project, Risk } from "@/lib/types";
import { nowISO } from "@/lib/utils";

/** Fixed id so the schedule-vs-TDEV risk can only be added once. */
export const TDEV_RISK_ID = "r_tdev";

export function QuoteCard({ project, d, onMutate }: { project: Project; d: ProjectDerived; onMutate: (recipe: (draft: Project) => void) => void }) {
  const [open, setOpen] = useState(false);
  const c = project.currency;
  const q = d.quote;
  const chk = d.scheduleCheck;
  const cpm = d.sched.cpm;
  const unit = project.durationUnit;

  if (!q) {
    return (
      <section id="quote" className="card flex flex-col items-start gap-3 p-5">
        <div className="flex items-center gap-2 text-muted">
          <ReceiptText className="size-4" />
          <h2 className="text-[15px] font-semibold text-text">Quote</h2>
        </div>
        <p className="text-muted">
          The quote is the agreed effort × labour rate, plus the contingency from managed risks. Agree an estimate to see it.
        </p>
        <Link href={`/p/${project.id}/estimation#compare`} className={buttonVariants({ size: "sm" })}>
          Compare &amp; agree
        </Link>
      </section>
    );
  }

  const tdevAdded = project.risks.some((r) => r.id === TDEV_RISK_ID);
  const extraPM = chk ? chk.compression.effortNew - chk.compression.effortNew / chk.compression.multiplier : NaN;
  const extraCost = extraPM * project.laborRatePerPM;

  const addTdevRisk = () => {
    if (!chk) return;
    onMutate((dr) => {
      if (dr.risks.some((r) => r.id === TDEV_RISK_ID)) return;
      const risk: Risk = {
        id: TDEV_RISK_ID,
        title: "Planned schedule is shorter than COCOMO-II nominal (TDEV)",
        category: "BU",
        probability: 0.5,
        costImpact: Math.round(extraCost),
        impactLevel: chk.compression.impossible ? 1 : 2,
        status: "open",
        statusHistory: [{ status: "open", at: nowISO() }],
        rmmm: { mitigation: "", monitoring: "", management: "" },
        source: "manual",
        approved: true,
        reason: `CPM plan ${formatNumber(chk.cpmMonths, 1)} months vs TDEV ${formatNumber(chk.tdev, 1)} months; cost impact is the compression effort penalty.`,
      };
      dr.risks.push(risk);
    });
    toast.success("Added as a risk", { description: "Cost impact is the extra effort from compressing the schedule. Adjust the probability on the Risks page." });
  };

  const working = [
    { label: "Base cost", tex: `\\text{agreed PM} \\times \\text{rate} = ${tn(d.est.agreedPM, 2)} \\times ${tm(project.laborRatePerPM, c)} = ${tm(q.baseCost, c)}` },
    { label: "Contingency", tex: `\\sum_{\\text{managed}} RE = ${tm(q.contingency, c)}` },
    { label: "Quote", tex: `${tm(q.baseCost, c)} + ${tm(q.contingency, c)} = ${tm(q.quote, c)}` },
  ];

  return (
    <section id="quote" className="card relative overflow-hidden p-5">
      <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,var(--primary),var(--primary-2),transparent)] opacity-70" />
      <div className="flex items-center gap-2 text-muted">
        <ReceiptText className="size-4" />
        <h2 className="text-[15px] font-semibold text-text">Quote</h2>
      </div>

      <AnimatedNumber value={q.quote} format={(v) => formatCurrency(v, c)} className="mt-3 block font-mono text-[36px] font-semibold leading-10 tracking-[-0.02em] tabular-nums" />

      <dl className="mt-4 flex flex-col gap-2 text-[13px]">
        <div className="flex justify-between gap-3">
          <dt className="text-muted">Base cost</dt>
          <dd className="font-mono tabular-nums">{formatCurrency(q.baseCost, c)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted">+ Risk contingency</dt>
          <dd className="font-mono tabular-nums">{formatCurrency(q.contingency, c)}</dd>
        </div>
        <div className="flex justify-between gap-3 border-t border-border pt-2">
          <dt className="text-muted">Duration (CPM)</dt>
          <dd className="text-right font-mono tabular-nums">
            {cpm.ok ? (
              <>
                {formatNumber(cpm.duration, 0)} {unit}
                {chk && <span className="text-muted"> · {formatNumber(chk.cpmMonths, 1)} mo</span>}
              </>
            ) : (
              "—"
            )}
          </dd>
        </div>
        {cpm.ok && cpm.duration > 0 && (
          <div className="flex justify-between gap-3">
            <dt className="text-muted">Delivery</dt>
            <dd className="font-mono tabular-nums">{formatDate(offsetToDate(project.startDate, cpm.duration, unit))}</dd>
          </div>
        )}
      </dl>

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="mt-3 inline-flex items-center gap-1 rounded-md text-small text-muted transition-colors hover:text-text"
      >
        <Sigma className="size-3.5" />
        {open ? "Hide working" : "Show working"}
        <ChevronDown className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.ol
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="mt-2 flex flex-col gap-2 border-t border-border pt-3">
              {working.map((s, i) => (
                <motion.li key={i} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="overflow-x-auto text-[13px]">
                  <div className="mb-0.5 text-small font-normal text-muted">{s.label}</div>
                  <Tex tex={s.tex} />
                </motion.li>
              ))}
            </div>
          </motion.ol>
        )}
      </AnimatePresence>

      {chk?.shorter && (
        <Callout
          tone={chk.compression.impossible ? "danger" : "warning"}
          className="mt-4"
          title={`Plan is ${formatNumber(chk.compression.compressionPct, 0)}% shorter than COCOMO-II's ${formatNumber(chk.tdev, 1)} months`}
        >
          {chk.compression.impossible
            ? "That is more than the 25% compression limit — the schedule is very unlikely to hold."
            : `Holding it would take about ${formatNumber(chk.compression.effortNew, 1)} PM instead of ${formatNumber(chk.compression.effortNew / chk.compression.multiplier, 1)} (≈ ${formatCurrency(extraCost, c)} extra).`}
          <div className="mt-2">
            {tdevAdded ? (
              <span className="text-small text-muted">Added to risks</span>
            ) : (
              <Button size="sm" variant="secondary" onClick={addTdevRisk}>
                <Plus /> Add as risk
              </Button>
            )}
          </div>
        </Callout>
      )}
    </section>
  );
}
