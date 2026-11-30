"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronRight, CloudCheck, LoaderCircle, Sparkles } from "lucide-react";
import { useProjects } from "@/lib/store/projects";
import { MODULES } from "./nav";
import { ThemeToggle } from "./ThemeToggle";
import { OPEN_PALETTE_EVENT } from "./CommandPalette";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

function useAIStatus(): boolean | null {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    fetch("/api/ai/status")
      .then((r) => (r.ok ? r.json() : { enabled: false }))
      .then((d: { enabled?: boolean }) => alive && setEnabled(!!d.enabled))
      .catch(() => alive && setEnabled(false));
    return () => {
      alive = false;
    };
  }, []);
  return enabled;
}

function SavedIndicator() {
  const lastSavedAt = useProjects((s) => s.lastSavedAt);
  const [saving, setSaving] = useState(false);

  // Writes to localStorage are synchronous; show a brief "Saving…" beat so the user sees it happen.
  useEffect(() => {
    if (!lastSavedAt) return;
    setSaving(true);
    const t = setTimeout(() => setSaving(false), 450);
    return () => clearTimeout(t);
  }, [lastSavedAt]);

  return (
    <span className="flex items-center gap-1.5 text-small text-muted" role="status" aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={saving ? "saving" : "saved"}
          initial={{ opacity: 0, y: 3 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -3 }}
          transition={{ duration: 0.15 }}
          className="flex items-center gap-1.5"
        >
          {saving ? (
            <>
              <LoaderCircle className="size-3.5 animate-spin" /> Saving…
            </>
          ) : (
            <>
              <CloudCheck className="size-3.5 text-success" /> Saved locally
            </>
          )}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function TopBar({ projectId }: { projectId: string }) {
  const pathname = usePathname();
  const projectName = useProjects((s) => s.projects[projectId]?.name ?? "Project");
  const base = `/p/${projectId}`;
  const mod = MODULES.find((m) => m.segment && pathname.startsWith(`${base}/${m.segment}`)) ?? MODULES[0];
  const ai = useAIStatus();

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b border-border bg-bg/80 px-6 backdrop-blur-md print:hidden">
      <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
        <ol className="flex min-w-0 items-center gap-1.5 text-[13px]">
          <li>
            <Link href="/projects" className="text-muted transition-colors hover:text-text">
              Projects
            </Link>
          </li>
          <ChevronRight className="size-3.5 shrink-0 text-muted/60" aria-hidden />
          <li className="min-w-0">
            <Link href={base} className="block truncate text-muted transition-colors hover:text-text">
              {projectName}
            </Link>
          </li>
          <ChevronRight className="size-3.5 shrink-0 text-muted/60" aria-hidden />
          <li className="font-medium" aria-current="page">
            {mod.label}
          </li>
        </ol>
      </nav>

      <SavedIndicator />

      <Tooltip
        side="bottom"
        content={
          ai === null
            ? "Checking AI assistant…"
            : ai
              ? "AI assistant ready. It suggests inputs and writes text — formulas compute every result."
              : "AI assistant not configured — add ANTHROPIC_API_KEY"
        }
      >
        <span
          tabIndex={0}
          className={cn(
            "hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium sm:flex",
            ai ? "border-ai/30 bg-ai/10 text-ai" : "border-border bg-surface-2 text-muted",
          )}
        >
          <Sparkles className="size-3" />
          {ai === null ? "AI…" : ai ? "AI on" : "AI off"}
        </span>
      </Tooltip>

      <Tooltip side="bottom" content="Command palette — jump to any module or action">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event(OPEN_PALETTE_EVENT))}
          aria-label="Open command palette (Ctrl+K)"
          className="hidden items-center gap-1 rounded-md border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-muted transition-colors hover:text-text md:flex"
        >
          Ctrl K
        </button>
      </Tooltip>

      <ThemeToggle />
    </header>
  );
}
