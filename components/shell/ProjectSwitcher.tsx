"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronsUpDown, FolderOpen, Plus } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { selectProjectList, useProjects } from "@/lib/store/projects";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export function ProjectSwitcher({ projectId, collapsed }: { projectId: string; collapsed: boolean }) {
  const router = useRouter();
  const projects = useProjects(useShallow(selectProjectList));
  const current = projects.find((p) => p.id === projectId);
  const initials = (current?.name ?? "?")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "flex w-full items-center gap-2.5 rounded-lg border border-border bg-surface-2 p-1.5 text-left transition-colors hover:border-[color-mix(in_srgb,var(--border)_60%,var(--muted))]",
          collapsed && "justify-center border-transparent bg-transparent p-0",
        )}
        aria-label="Switch project"
      >
        <span className="grid size-7 shrink-0 place-items-center rounded-md bg-primary/15 font-mono text-[11px] font-semibold text-primary-fg">
          {initials}
        </span>
        {!collapsed && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium leading-4">{current?.name}</span>
              <span className="block truncate text-[11px] leading-4 text-muted">
                {current?.client || "No client"}
              </span>
            </span>
            <ChevronsUpDown className="size-3.5 shrink-0 text-muted" />
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel>Projects</DropdownMenuLabel>
        {projects.map((p) => (
          <DropdownMenuItem key={p.id} onSelect={() => router.push(`/p/${p.id}`)}>
            <span className="min-w-0 flex-1 truncate">{p.name}</span>
            {p.id === projectId && <Check className="!text-primary-fg" />}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/projects?new=1">
            <Plus /> New project
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/projects">
            <FolderOpen /> All projects
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
