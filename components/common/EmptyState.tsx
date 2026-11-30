import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** SPEC §7: illustration-style icon, one sentence, up to two buttons. */
export function EmptyState({
  icon: Icon,
  accent = "var(--primary)",
  title,
  children,
  actions,
  className,
}: {
  icon: LucideIcon;
  accent?: string;
  title: string;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-[14px] border border-dashed border-border px-6 py-14 text-center",
        className,
      )}
    >
      <div className="relative mb-5">
        <span
          aria-hidden
          className="absolute inset-0 -m-3 rounded-full blur-xl"
          style={{ background: `color-mix(in srgb, ${accent} 18%, transparent)` }}
        />
        <span
          className="relative grid size-14 place-items-center rounded-2xl border bg-surface"
          style={{ color: accent, borderColor: `color-mix(in srgb, ${accent} 35%, var(--border))` }}
        >
          <Icon className="size-6" strokeWidth={1.75} />
        </span>
      </div>
      <h3 className="text-h3">{title}</h3>
      {children && <p className="mt-1 max-w-md text-muted">{children}</p>}
      {actions && <div className="mt-6 flex flex-wrap justify-center gap-2">{actions}</div>}
    </div>
  );
}
