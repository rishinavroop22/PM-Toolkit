import { CircleAlert, Info, TriangleExclamationPoint, CircleCheck } from "lucide-react";
import { cn } from "@/lib/utils";

type Tone = "info" | "warning" | "danger" | "success";

const styles: Record<Tone, { cls: string; Icon: typeof Info }> = {
  info: { cls: "border-primary/25 bg-primary/8 text-text [&_svg]:text-primary-fg", Icon: Info },
  warning: { cls: "border-warning/30 bg-warning/10 text-text [&_svg]:text-warning", Icon: TriangleExclamationPoint },
  danger: { cls: "border-danger/30 bg-danger/10 text-text [&_svg]:text-danger", Icon: CircleAlert },
  success: { cls: "border-success/30 bg-success/10 text-text [&_svg]:text-success", Icon: CircleCheck },
};

/** Inline message: amber warnings, red errors, plain language (SPEC §7). Icon + text, never colour alone. */
export function Callout({
  tone = "info",
  title,
  children,
  className,
  action,
}: {
  tone?: Tone;
  title?: string;
  children?: React.ReactNode;
  className?: string;
  action?: React.ReactNode;
}) {
  const { cls, Icon } = styles[tone];
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn("flex items-start gap-3 rounded-xl border px-4 py-3", cls, className)}
    >
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1">
        {title && <p className="font-medium">{title}</p>}
        {children && <div className={cn("text-[13px] leading-5", title && "text-muted")}>{children}</div>}
      </div>
      {action}
    </div>
  );
}
