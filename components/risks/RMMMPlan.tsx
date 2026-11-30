"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { ClipboardList, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useProject } from "@/components/common/useProject";
import { EmptyState } from "@/components/common/EmptyState";
import { AISuggestButton } from "@/components/common/AISuggestButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { IMPACT_LEVELS, RISK_CATEGORIES, riskExposure } from "@/lib/calc/risk";
import { deriveRisks } from "@/lib/derive";
import { formatCurrency } from "@/lib/format";
import type { Risk, RiskStatus } from "@/lib/types";
import { postAI } from "@/lib/ai/useAI";
import { rmmmRequest } from "@/lib/ai/requests";
import type { RMMMDraftOutput } from "@/lib/ai/schemas";
import { Tooltip } from "@/components/ui/tooltip";
import { NEXT_STATUS, STATUS_LABEL, setRiskStatus } from "./shared";

const FIELDS = [
  {
    key: "mitigation",
    label: "Mitigation",
    hint: "What we do now to make it less likely or less costly.",
  },
  {
    key: "monitoring",
    label: "Monitoring",
    hint: "Signals we watch that tell us it's getting more likely.",
  },
  {
    key: "management",
    label: "Management (contingency plan)",
    hint: "What we do if it happens anyway.",
  },
] as const;

const STATUS_TONE: Record<RiskStatus, "neutral" | "warning" | "danger" | "success"> = {
  open: "neutral",
  monitoring: "warning",
  occurred: "danger",
  closed: "success",
};

export function RMMMPlan() {
  const { project, mutate } = useProject();
  const ex = useMemo(() => deriveRisks(project), [project]);
  const [drafting, setDrafting] = useState<string | null>(null);

  /** Fills the empty RMMM fields with an AI draft; if all three are written, replaces them (with undo). */
  const draft = async (r: Risk) => {
    setDrafting(r.id);
    try {
      const out = await postAI<RMMMDraftOutput>("rmmm-draft", rmmmRequest(project, r));
      const before = { ...r.rmmm };
      const empty = FIELDS.filter((f) => !before[f.key].trim()).map((f) => f.key);
      const keys = empty.length ? empty : FIELDS.map((f) => f.key);
      mutate((d) => {
        const x = d.risks.find((y) => y.id === r.id);
        if (!x) return;
        keys.forEach((k) => (x.rmmm[k] = out[k]));
        x.rmmmSource = "ai";
      });
      if (!empty.length)
        toast.success("RMMM redrafted", {
          action: {
            label: "Undo",
            onClick: () =>
              mutate((d) => {
                const x = d.risks.find((y) => y.id === r.id);
                if (x) {
                  x.rmmm = before;
                  delete x.rmmmSource;
                }
              }),
          },
        });
    } catch (err) {
      toast.error("AI assistant", {
        description: err instanceof Error ? err.message : "Something went wrong.",
      });
    } finally {
      setDrafting(null);
    }
  };

  if (ex.managed.length === 0)
    return (
      <EmptyState icon={ClipboardList} accent="var(--accent-risks)" title="No managed risks">
        Move the cutoff line on the Risk table so the risks that matter most sit above it — each one gets a plan here.
      </EmptyState>
    );

  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted">
        {ex.managed.length} managed risk{ex.managed.length === 1 ? "" : "s"} above the cutoff. Watched risks below it don&apos;t need a full plan.
      </p>
      {ex.managed.map((r, i) => {
        const filled = FIELDS.filter((f) => r.rmmm[f.key].trim()).length;
        return (
          <motion.section
            key={r.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: i * 0.04 }}
            className="card p-5"
          >
            <header className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-h3">
                  <span className="mr-2 font-mono text-muted">{i + 1}</span>
                  {r.title || "Untitled risk"}
                </h3>
                <p className="mt-0.5 text-small font-normal text-muted">
                  {RISK_CATEGORIES[r.category]} · P {Math.round(r.probability * 100)}% · {IMPACT_LEVELS[r.impactLevel]} · RE{" "}
                  <span className="font-mono">{formatCurrency(riskExposure(r), project.currency)}</span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {r.rmmmSource === "ai" && (
                  <Tooltip content="Drafted by the AI assistant — edit it to make it yours.">
                    <Badge tone="ai" tabIndex={0}>
                      <Sparkles /> AI draft
                    </Badge>
                  </Tooltip>
                )}
                <Badge tone={filled === 3 ? "success" : "neutral"}>{filled}/3 written</Badge>
                <AISuggestButton
                  size="sm"
                  label={filled === 3 ? "Redraft RMMM" : "Draft RMMM"}
                  hint={filled === 3 ? "Replaces all three fields (you can undo)" : filled > 0 ? "Fills only the empty fields" : undefined}
                  onClick={drafting ? undefined : () => void draft(r)}
                  loading={drafting === r.id}
                  loadingLabel="Drafting…"
                />
              </div>
            </header>

            <div className="mt-4 grid gap-4 lg:grid-cols-3">
              {FIELDS.map((f) => (
                <div key={f.key} className="flex flex-col gap-1.5">
                  <Label htmlFor={`${r.id}-${f.key}`}>{f.label}</Label>
                  {drafting === r.id ? (
                    <div className="ai-shimmer h-[104px] rounded-lg" aria-hidden />
                  ) : (
                    <Textarea
                      id={`${r.id}-${f.key}`}
                      rows={4}
                      className={r.rmmmSource === "ai" ? "border-dashed border-ai/40" : undefined}
                      value={r.rmmm[f.key]}
                      placeholder={f.hint}
                      onChange={(e) =>
                        mutate((d) => {
                          const x = d.risks.find((y) => y.id === r.id);
                          if (!x) return;
                          x.rmmm[f.key] = e.target.value;
                          delete x.rmmmSource;
                        })
                      }
                    />
                  )}
                </div>
              ))}
            </div>

            <footer className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-4">
              <span className="text-small text-muted">Status</span>
              <Badge tone={STATUS_TONE[r.status]}>{STATUS_LABEL[r.status]}</Badge>
              {NEXT_STATUS[r.status].map((s) => (
                <Button key={s} size="sm" variant="ghost" onClick={() => mutate((d) => setRiskStatus(d, r.id, s))}>
                  Mark {STATUS_LABEL[s].toLowerCase()}
                </Button>
              ))}
              {r.statusHistory && r.statusHistory.length > 0 && (
                <ol className="ml-auto flex flex-wrap gap-x-3 text-[11px] text-muted" aria-label="Status history">
                  {r.statusHistory.slice(-4).map((h, k) => (
                    <li key={k}>
                      {STATUS_LABEL[h.status]}{" "}
                      <time dateTime={h.at} className="font-mono">
                        {new Date(h.at).toLocaleString("en-IN", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </time>
                    </li>
                  ))}
                </ol>
              )}
            </footer>
          </motion.section>
        );
      })}
    </div>
  );
}
