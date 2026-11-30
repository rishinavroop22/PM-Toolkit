"use client";

import { useMemo } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Copy, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useProject } from "@/components/common/useProject";
import { AISkeleton, AISuggestButton } from "@/components/common/AISuggestButton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip } from "@/components/ui/tooltip";
import { deriveProject } from "@/lib/derive";
import { asEmail, statusRequest } from "@/lib/ai/requests";
import { postAI, useAIAction } from "@/lib/ai/useAI";
import type { ExplainStatusOutput } from "@/lib/ai/schemas";
import { cn, nowISO } from "@/lib/utils";

const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/**
 * Plain-language EVA explanation (SPEC §6.3). The numbers come from the formulas; the assistant only explains them.
 * Saved on the project so the Overview and the EVA tab show the same note.
 */
export function StatusExplainer({ className }: { className?: string }) {
  const { project, mutate } = useProject();
  const req = useMemo(() => statusRequest(project, deriveProject(project)), [project]);
  const note = project.aiNotes?.statusExplanation;
  // What the explanation was based on — if the figures change, the note is flagged as out of date.
  const basis = useMemo(() => (req ? JSON.stringify([req.eva, req.criticalPathTasks, req.notableRisks]) : ""), [req]);

  const [explain, loading] = useAIAction(
    () => {
      if (!req) throw new Error("Add earned value data first.");
      return postAI<ExplainStatusOutput>("explain-status", req);
    },
    (out) =>
      mutate((d) => {
        d.aiNotes = {
          ...d.aiNotes,
          statusExplanation: {
            text: out.summary,
            headline: out.headline,
            points: [
              { title: "Likely causes", items: out.causes },
              { title: "Recommended actions", items: out.recommendations },
            ],
            generatedAt: nowISO(),
            edited: false,
            basis,
          },
        };
      }),
  );

  const copy = async () => {
    if (!note) return;
    const body = asEmail(`${project.name} — project status`, note.headline, note.text, note.points);
    try {
      await navigator.clipboard.writeText(body);
      toast.success("Copied as email", { description: "Paste it into your mail client." });
    } catch {
      toast.error("Couldn't copy to the clipboard.");
    }
  };

  const stale = !!note?.basis && note.basis !== basis;

  return (
    <div className={cn("rounded-xl border border-ai/25 bg-ai/5 p-4", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-small font-medium text-ai">
          <Sparkles className="size-3.5" /> Plain-language explanation
          {note && (
            <Badge tone="ai" className="ml-1">
              AI
            </Badge>
          )}
        </div>
        {note && !loading && (
          <div className="flex items-center gap-1">
            <Button size="sm" variant="ghost" onClick={copy}>
              <Copy /> Copy as email
            </Button>
            <AISuggestButton size="sm" label="Regenerate" onClick={req ? () => void explain() : undefined} hint="Explain again with the current numbers" />
          </div>
        )}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {loading ? (
          <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <AISkeleton rows={4} className="mt-3" />
          </motion.div>
        ) : note ? (
          <motion.div key={note.generatedAt} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-2">
            {note.headline && <p className="text-[15px] font-semibold text-text">{note.headline}</p>}
            <p className="mt-1 text-[13px] leading-relaxed">{note.text}</p>
            {note.points?.map(
              (sec, s) =>
                sec.items.length > 0 && (
                  <div key={sec.title} className="mt-3">
                    <p className="text-small font-medium text-muted">{sec.title}</p>
                    <ul className="mt-1 flex list-disc flex-col gap-1 pl-4 text-[13px]">
                      {sec.items.map((it, i) => (
                        <motion.li key={it} initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + (s * 3 + i) * 0.05 }}>
                          {it}
                        </motion.li>
                      ))}
                    </ul>
                  </div>
                ),
            )}
            <p className="mt-3 text-[11px] text-muted">
              Generated {when(note.generatedAt)}
              {stale && (
                <Tooltip content="The project changed after this was written — regenerate to explain the current numbers.">
                  <span tabIndex={0} className="ml-2 text-warning">
                    · project changed since
                  </span>
                </Tooltip>
              )}
            </p>
          </motion.div>
        ) : (
          <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <p className="mt-1 text-[13px] text-muted">
              {req
                ? "The assistant explains what SPI and CPI mean for this project, the likely causes and what to do next. It never changes the numbers."
                : "Add earned value data (tasks with progress and a status date, or manual values) to get an explanation."}
            </p>
            <div className="mt-3">
              <AISuggestButton label="Explain status" onClick={req ? () => void explain() : undefined} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
