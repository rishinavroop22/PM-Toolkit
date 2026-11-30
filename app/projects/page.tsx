"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  Copy,
  Download,
  Ellipsis,
  FolderOpen,
  Plus,
  Sparkles,
  Trash,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { useShallow } from "zustand/react/shallow";
import { selectProjectList, useProjects } from "@/lib/store/projects";
import { useHydrated } from "@/lib/store/useHydrated";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/common/EmptyState";
import { Logo } from "@/components/shell/Logo";
import { ThemeToggle } from "@/components/shell/ThemeToggle";
import { ProjectSettingsDialog } from "@/components/shell/ProjectSettingsDialog";
import { formatCurrency, formatDate } from "@/lib/format";
import type { Project } from "@/lib/types";

const TYPE_LABEL: Record<Project["type"], string> = {
  web: "Web",
  mobile: "Mobile",
  desktop: "Desktop",
  embedded: "Embedded",
  other: "Other",
};

function downloadJSON(filename: string, text: string) {
  const blob = new Blob([text], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function slug(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "project";
}

export default function ProjectsPage() {
  const router = useRouter();
  const hydrated = useHydrated();
  const projects = useProjects(useShallow(selectProjectList));
  const { createProject, deleteProject, duplicateProject, loadSample, importProject, exportProject } =
    useProjects(
      useShallow((s) => ({
        createProject: s.createProject,
        deleteProject: s.deleteProject,
        duplicateProject: s.duplicateProject,
        loadSample: s.loadSample,
        importProject: s.importProject,
        exportProject: s.exportProject,
      })),
    );
  const [createOpen, setCreateOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Project | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("new") === "1") {
      setCreateOpen(true);
      window.history.replaceState(null, "", "/projects");
    }
  }, []);

  const onLoadSample = () => {
    const id = loadSample();
    toast.success("QuickBite sample project loaded");
    router.push(`/p/${id}`);
  };

  const onImportFile = async (file: File) => {
    try {
      const json = JSON.parse(await file.text());
      const res = importProject(json);
      if (res.ok) {
        toast.success(`Imported “${file.name}”`);
      } else {
        toast.error(res.error);
      }
    } catch {
      toast.error("That file isn't valid JSON.");
    }
  };

  const onExport = (p: Project) => {
    const text = exportProject(p.id);
    if (!text) return;
    downloadJSON(`${slug(p.name)}.pmtk.json`, text);
    toast.success("Project exported");
  };

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-border bg-bg/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between px-6 lg:px-8">
          <Link href="/" aria-label="PM Toolkit home" className="rounded-md">
            <Logo />
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] px-6 py-10 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-h1">Projects</h1>
            <p className="mt-1 text-muted">
              Everything is stored in this browser. Export a project to share it or keep a backup.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              aria-label="Import project JSON file"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void onImportFile(f);
                e.target.value = "";
              }}
            />
            <Button variant="ghost" onClick={() => fileRef.current?.click()}>
              <Upload /> Import
            </Button>
            <Button onClick={onLoadSample}>
              <Sparkles /> Load sample project
            </Button>
            <Button variant="primary" onClick={() => setCreateOpen(true)}>
              <Plus /> New project
            </Button>
          </div>
        </div>

        {!hydrated ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="card h-44 animate-pulse" />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <EmptyState
            icon={FolderOpen}
            title="No projects yet"
            actions={
              <>
                <Button onClick={() => setCreateOpen(true)}>
                  <Plus /> Add manually
                </Button>
                <Button variant="primary" onClick={onLoadSample}>
                  <Sparkles /> Load sample project
                </Button>
              </>
            }
          >
            Start a project from scratch, or load QuickBite — a fully worked example with estimates, a schedule and risks.
          </EmptyState>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {projects.map((p, i) => (
              <motion.li
                key={p.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, ease: "easeOut", delay: Math.min(i, 10) * 0.04 }}
                className="card group relative flex flex-col p-5 transition-[transform,border-color] duration-150 hover:-translate-y-px hover:border-[color-mix(in_srgb,var(--border)_50%,var(--primary))]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate text-h3">
                      <Link
                        href={`/p/${p.id}`}
                        className="after:absolute after:inset-0 after:rounded-[14px] focus-visible:outline-none"
                      >
                        {p.name}
                      </Link>
                    </h2>
                    <p className="truncate text-small font-normal text-muted">{p.client || "No client"}</p>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm" className="relative z-10 -mr-2 -mt-1" aria-label={`Actions for ${p.name}`}>
                        <Ellipsis />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => router.push(`/p/${p.id}`)}>
                        <FolderOpen /> Open
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() => {
                          duplicateProject(p.id);
                          toast.success("Project duplicated");
                        }}
                      >
                        <Copy /> Duplicate
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => onExport(p)}>
                        <Download /> Export JSON
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-danger data-[highlighted]:text-danger [&_svg]:!text-danger"
                        onSelect={() => setToDelete(p)}
                      >
                        <Trash /> Delete…
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <p className="mt-3 line-clamp-2 min-h-11 text-muted">
                  {p.description || "No description yet."}
                </p>

                <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-border pt-4">
                  <Stat label="FP items" value={p.estimation.fp.items.length} />
                  <Stat label="Tasks" value={p.schedule.tasks.length} />
                  <Stat label="Risks" value={p.risks.length} />
                </dl>

                <div className="mt-4 flex items-center justify-between gap-2 text-small font-normal text-muted">
                  <span className="flex items-center gap-2">
                    <Badge>{TYPE_LABEL[p.type]}</Badge>
                    <span className="font-mono tabular-nums">
                      {formatCurrency(p.laborRatePerPM, p.currency)}/PM
                    </span>
                  </span>
                  <span>Updated {formatDate(p.updatedAt)}</span>
                </div>
              </motion.li>
            ))}
          </ul>
        )}
      </main>

      <ProjectSettingsDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSubmit={(v) => {
          const id = createProject({ ...v, client: v.client || undefined });
          toast.success("Project created");
          router.push(`/p/${id}`);
        }}
      />

      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete this project?"
        description={
          <>
            “{toDelete?.name}” and all its estimates, tasks and risks will be removed from this browser. This
            can&apos;t be undone — export it first if you might need it.
          </>
        }
        confirmLabel="Delete project"
        destructive
        onConfirm={() => {
          if (toDelete) {
            deleteProject(toDelete.id);
            toast.success("Project deleted");
          }
          setToDelete(null);
        }}
      />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dt className="text-small text-muted">{label}</dt>
      <dd className="font-mono text-[15px] font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
