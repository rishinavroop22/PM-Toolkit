"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { PanelLeftClose, PanelLeftOpen, Settings } from "lucide-react";
import { MODULES, moduleHref } from "./nav";
import { Logo } from "./Logo";
import { ProjectSwitcher } from "./ProjectSwitcher";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export function Sidebar({
  projectId,
  collapsed,
  onToggle,
  onOpenSettings,
}: {
  projectId: string;
  collapsed: boolean;
  onToggle: () => void;
  onOpenSettings: () => void;
}) {
  const pathname = usePathname();
  const base = `/p/${projectId}`;
  const activeKey =
    MODULES.find((m) => m.segment && pathname.startsWith(`${base}/${m.segment}`))?.key ?? "overview";

  const wrap = (label: string, node: React.ReactElement) =>
    collapsed ? (
      <Tooltip content={label} side="right">
        {node}
      </Tooltip>
    ) : (
      node
    );

  return (
    <aside
      className={cn(
        "sticky top-0 flex h-dvh shrink-0 flex-col border-r border-border bg-surface transition-[width] duration-200 ease-out print:hidden",
        collapsed ? "w-16" : "w-60",
      )}
    >
      <div className={cn("flex h-14 items-center", collapsed ? "justify-center" : "px-4")}>
        <Link href="/" aria-label="PM Toolkit home" className="rounded-md">
          <Logo collapsed={collapsed} />
        </Link>
      </div>

      <div className={cn("px-3 pb-3", collapsed && "flex justify-center px-0")}>
        <ProjectSwitcher projectId={projectId} collapsed={collapsed} />
      </div>

      <nav aria-label="Modules" className="flex-1 overflow-y-auto px-3 py-2">
        {!collapsed && <p className="px-2 pb-2 text-small text-muted">Modules</p>}
        <ul className="flex flex-col gap-0.5">
          {MODULES.map((m) => {
            const active = m.key === activeKey;
            const Icon = m.icon;
            return (
              <li key={m.key}>
                {wrap(
                  m.label,
                  <Link
                    href={moduleHref(projectId, m.segment)}
                    aria-current={active ? "page" : undefined}
                    aria-label={collapsed ? m.label : undefined}
                    className={cn(
                      "relative flex h-9 items-center gap-3 rounded-lg px-2.5 text-[13px] font-medium transition-colors",
                      active ? "text-text" : "text-muted hover:bg-surface-2/60 hover:text-text",
                      collapsed && "justify-center px-0",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="sidebar-active"
                        className="absolute inset-0 rounded-lg border border-border bg-surface-2"
                        transition={{ type: "spring", stiffness: 500, damping: 40 }}
                      />
                    )}
                    <Icon className="relative size-4 shrink-0" style={{ color: active ? m.accent : undefined }} />
                    {!collapsed && (
                      <>
                        <span className="relative flex-1">{m.label}</span>
                        <span
                          aria-hidden
                          className="relative size-1.5 rounded-full transition-opacity"
                          style={{ background: m.accent, opacity: active ? 1 : 0.35 }}
                        />
                      </>
                    )}
                  </Link>,
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      <div className={cn("flex flex-col gap-0.5 border-t border-border p-3", collapsed && "items-center")}>
        {wrap(
          "Project settings",
          <button
            onClick={onOpenSettings}
            aria-label={collapsed ? "Project settings" : undefined}
            className={cn(
              "flex h-9 w-full items-center gap-3 rounded-lg px-2.5 text-[13px] font-medium text-muted transition-colors hover:bg-surface-2/60 hover:text-text",
              collapsed && "w-9 justify-center px-0",
            )}
          >
            <Settings className="size-4 shrink-0" />
            {!collapsed && "Project settings"}
          </button>,
        )}
        {wrap(
          collapsed ? "Expand sidebar" : "Collapse sidebar",
          <button
            onClick={onToggle}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={cn(
              "flex h-9 w-full items-center gap-3 rounded-lg px-2.5 text-[13px] font-medium text-muted transition-colors hover:bg-surface-2/60 hover:text-text",
              collapsed && "w-9 justify-center px-0",
            )}
          >
            {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
            {!collapsed && "Collapse"}
          </button>,
        )}
      </div>
    </aside>
  );
}
