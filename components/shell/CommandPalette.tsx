"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Command } from "cmdk";
import { Dialog as DialogPrimitive } from "radix-ui";
import {
  CornerDownLeft,
  Download,
  FlaskConical,
  FolderOpen,
  Moon,
  Plus,
  Printer,
  Search,
  Settings,
  Sun,
  Upload,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { useShallow } from "zustand/react/shallow";
import { selectProjectList, useProjects } from "@/lib/store/projects";
import { exportProjectFile, importProjectFile, pickProjectFile } from "@/lib/projectFiles";
import { MODULES, moduleHref } from "./nav";

/** Window events so any button (top bar, sidebar) can open these without prop drilling. */
export const OPEN_PALETTE_EVENT = "pm:open-palette";
export const OPEN_SETTINGS_EVENT = "pm:open-settings";

const SUBTABS: Record<string, { hash: string; label: string }[]> = {
  estimation: [
    { hash: "fp", label: "Function points" },
    { hash: "loc", label: "LOC (three-point)" },
    { hash: "cocomo", label: "COCOMO-II" },
    { hash: "sweq", label: "Software equation" },
    { hash: "compare", label: "Compare & agree" },
  ],
  schedule: [
    { hash: "tasks", label: "Tasks" },
    { hash: "gantt", label: "Gantt chart" },
    { hash: "network", label: "Network view" },
    { hash: "effort", label: "Effort split & compression" },
    { hash: "eva", label: "Earned value (EVA)" },
  ],
  risks: [
    { hash: "table", label: "Risk table" },
    { hash: "matrix", label: "Risk matrix" },
    { hash: "rmmm", label: "RMMM plan" },
  ],
  metrics: [
    { hash: "project", label: "Project metrics" },
    { hash: "baselines", label: "Baselines" },
  ],
};

function Item({
  icon: Icon,
  accent,
  label,
  hint,
  keywords,
  onSelect,
}: {
  icon: LucideIcon;
  accent?: string;
  label: string;
  hint?: string;
  keywords?: string[];
  onSelect: () => void;
}) {
  return (
    <Command.Item
      value={`${label} ${hint ?? ""}`}
      keywords={keywords}
      onSelect={onSelect}
      className="group flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-[13px] text-text data-[selected=true]:bg-surface-2"
    >
      <Icon className="size-4 shrink-0 text-muted" style={accent ? { color: accent } : undefined} />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {hint && <span className="shrink-0 text-small font-normal text-muted">{hint}</span>}
      <CornerDownLeft className="size-3.5 shrink-0 text-muted opacity-0 group-data-[selected=true]:opacity-100" />
    </Command.Item>
  );
}

const groupClass =
  "[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-small [&_[cmdk-group-heading]]:text-muted";

/** Ctrl/Cmd + K: jump between modules, projects and actions (SPEC §7). */
export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const projects = useProjects(useShallow(selectProjectList));
  const theme = useProjects((s) => s.theme);
  const setTheme = useProjects((s) => s.setTheme);
  const loadSample = useProjects((s) => s.loadSample);

  const currentId = useMemo(() => pathname.match(/^\/p\/([^/]+)/)?.[1] ?? null, [pathname]);
  const current = projects.find((p) => p.id === currentId) ?? null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_PALETTE_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_PALETTE_EVENT, onOpen);
    };
  }, []);

  /** Navigate; a hash-only change on the current page switches its tab. */
  const go = useCallback(
    (href: string) => {
      setOpen(false);
      const [path, hash] = href.split("#");
      if (path === pathname && hash) window.location.hash = hash;
      else router.push(href);
    },
    [pathname, router],
  );

  const run = (fn: () => void) => () => {
    setOpen(false);
    fn();
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] data-[state=open]:animate-[fade-in_150ms_ease-out]" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="card fixed left-1/2 top-[14vh] z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 overflow-hidden p-0 shadow-2xl data-[state=open]:animate-[dialog-in_200ms_ease-out]"
        >
          <DialogPrimitive.Title className="sr-only">Command palette</DialogPrimitive.Title>
          <Command label="Command palette" loop className="flex flex-col">
            <div className="flex items-center gap-2 border-b border-border px-4">
              <Search className="size-4 text-muted" />
              <Command.Input
                autoFocus
                placeholder={current ? `Jump to a module or action in ${current.name}…` : "Jump to a project or action…"}
                className="h-12 flex-1 bg-transparent text-[14px] text-text outline-none placeholder:text-muted"
              />
              <kbd className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-muted">Esc</kbd>
            </div>
            <Command.List className="max-h-[min(60vh,420px)] overflow-y-auto overscroll-contain p-2">
              <Command.Empty className="px-3 py-8 text-center text-muted">No matches.</Command.Empty>

              {current && (
                <Command.Group heading={current.name} className={groupClass}>
                  {MODULES.map((m) => (
                    <Item key={m.key} icon={m.icon} accent={m.accent} label={m.label} hint="Module" onSelect={() => go(moduleHref(current.id, m.segment))} />
                  ))}
                  {MODULES.flatMap((m) =>
                    (SUBTABS[m.key] ?? []).map((t) => (
                      <Item
                        key={`${m.key}-${t.hash}`}
                        icon={m.icon}
                        accent={m.accent}
                        label={t.label}
                        hint={m.label}
                        onSelect={() => go(`${moduleHref(current.id, m.segment)}#${t.hash}`)}
                      />
                    )),
                  )}
                </Command.Group>
              )}

              <Command.Group heading="Actions" className={groupClass}>
                {current && (
                  <>
                    <Item icon={Settings} label="Project settings" keywords={["currency", "rate", "start date"]} onSelect={run(() => window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT)))} />
                    <Item
                      icon={Download}
                      label="Export project as JSON"
                      keywords={["download", "backup", "save"]}
                      onSelect={run(() => exportProjectFile(current.id) && toast.success("Project exported"))}
                    />
                    <Item icon={Printer} label="Print report / save as PDF" onSelect={() => go(moduleHref(current.id, "report"))} />
                  </>
                )}
                <Item
                  icon={Upload}
                  label="Import project from JSON"
                  keywords={["open", "upload", "load file"]}
                  onSelect={run(async () => {
                    const file = await pickProjectFile();
                    if (!file) return;
                    const res = await importProjectFile(file);
                    if (!res.ok) return void toast.error(res.error);
                    toast.success(`Imported “${file.name}”`);
                    router.push(`/p/${res.id}`);
                  })}
                />
                <Item icon={Plus} label="New project" onSelect={() => go("/projects?new=1")} />
                <Item
                  icon={FlaskConical}
                  label="Load sample project (QuickBite)"
                  keywords={["demo", "example"]}
                  onSelect={run(() => {
                    const id = loadSample();
                    toast.success("QuickBite sample project loaded");
                    router.push(`/p/${id}`);
                  })}
                />
                <Item
                  icon={theme === "dark" ? Sun : Moon}
                  label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
                  keywords={["theme", "dark", "light", "mode"]}
                  onSelect={run(() => setTheme(theme === "dark" ? "light" : "dark"))}
                />
              </Command.Group>

              <Command.Group heading="Projects" className={groupClass}>
                <Item icon={FolderOpen} label="All projects" onSelect={() => go("/projects")} />
                {projects
                  .filter((p) => p.id !== currentId)
                  .map((p) => (
                    <Item key={p.id} icon={FolderOpen} label={p.name} hint={p.client} onSelect={() => go(`/p/${p.id}`)} />
                  ))}
              </Command.Group>
            </Command.List>
            <div className="flex items-center gap-4 border-t border-border px-4 py-2 text-[11px] text-muted">
              <span>
                <kbd className="font-mono">↑↓</kbd> move
              </span>
              <span>
                <kbd className="font-mono">Enter</kbd> open
              </span>
              <span className="ml-auto">
                <kbd className="font-mono">Ctrl K</kbd> toggle
              </span>
            </div>
          </Command>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
