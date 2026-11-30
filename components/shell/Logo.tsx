import { cn } from "@/lib/utils";

/** Mark: three stacked bars stepping right — a tiny Gantt — in the brand gradient. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={cn("size-7 shrink-0", className)} aria-hidden="true">
      <defs>
        <linearGradient id="pmtk-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4C6FFF" />
          <stop offset="100%" stopColor="#22D3EE" />
        </linearGradient>
      </defs>
      <rect width="28" height="28" rx="8" fill="url(#pmtk-g)" />
      <rect x="6" y="7.5" width="9" height="3" rx="1.5" fill="white" />
      <rect x="10" y="12.5" width="11" height="3" rx="1.5" fill="white" fillOpacity="0.85" />
      <rect x="14" y="17.5" width="8" height="3" rx="1.5" fill="white" fillOpacity="0.7" />
    </svg>
  );
}

export function Logo({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      {!collapsed && <span className="text-[15px] font-semibold tracking-[-0.02em]">PM Toolkit</span>}
    </span>
  );
}
