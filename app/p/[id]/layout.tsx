"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { FolderOpen } from "lucide-react";
import { toast } from "sonner";
import { Sidebar } from "@/components/shell/Sidebar";
import { TopBar } from "@/components/shell/TopBar";
import { OPEN_SETTINGS_EVENT } from "@/components/shell/CommandPalette";
import { ProjectSettingsDialog } from "@/components/shell/ProjectSettingsDialog";
import { EmptyState } from "@/components/common/EmptyState";
import { buttonVariants } from "@/components/ui/button";
import { useProjects } from "@/lib/store/projects";
import { useHydrated } from "@/lib/store/useHydrated";

const COLLAPSE_KEY = "pm-toolkit:sidebar-collapsed";

function useSidebarCollapsed(): [boolean, (v: boolean) => void] {
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(COLLAPSE_KEY);
    } catch {}
    const small = window.matchMedia("(max-width: 1023px)");
    setCollapsed(stored === null ? small.matches : stored === "1");
    const onChange = (e: MediaQueryListEvent) => e.matches && setCollapsed(true);
    small.addEventListener("change", onChange);
    return () => small.removeEventListener("change", onChange);
  }, []);
  const set = (v: boolean) => {
    setCollapsed(v);
    try {
      localStorage.setItem(COLLAPSE_KEY, v ? "1" : "0");
    } catch {}
  };
  return [collapsed, set];
}

export default function ProjectLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const hydrated = useHydrated();
  const project = useProjects((s) => s.projects[id]);
  const patchProject = useProjects((s) => s.patchProject);
  const [collapsed, setCollapsed] = useSidebarCollapsed();
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    const open = () => setSettingsOpen(true);
    window.addEventListener(OPEN_SETTINGS_EVENT, open);
    return () => window.removeEventListener(OPEN_SETTINGS_EVENT, open);
  }, []);

  if (!hydrated) {
    return <div className="h-dvh bg-bg" aria-busy="true" />;
  }

  if (!project) {
    return (
      <main className="grid min-h-dvh place-items-center p-6">
        <EmptyState
          icon={FolderOpen}
          title="Project not found"
          actions={
            <Link href="/projects" className={buttonVariants({ variant: "primary" })}>
              Go to projects
            </Link>
          }
        >
          It may have been deleted, or it lives in another browser&apos;s storage.
        </EmptyState>
      </main>
    );
  }

  return (
    <div className="flex min-h-dvh">
      <Sidebar
        projectId={id}
        collapsed={collapsed}
        onToggle={() => setCollapsed(!collapsed)}
        onOpenSettings={() => setSettingsOpen(true)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar projectId={id} />
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8 print:max-w-none print:p-0">{children}</main>
      </div>
      <ProjectSettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        project={project}
        onSubmit={(v) => {
          patchProject(id, { ...v, client: v.client || undefined });
          toast.success("Project settings saved");
        }}
      />
    </div>
  );
}
