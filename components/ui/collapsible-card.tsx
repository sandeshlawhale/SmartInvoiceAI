"use client";

import { ChevronRight } from "lucide-react";

interface CollapsibleCardProps {
  title: string;
  icon?: React.ElementType;
  /** Short text after the title, e.g. "Optional" */
  hint?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}

/** Card whose content can be folded away. */
export function CollapsibleCard({
  title,
  icon: Icon,
  hint,
  open,
  onOpenChange,
  children,
}: CollapsibleCardProps) {
  return (
    <details
      open={open}
      onToggle={(e) => onOpenChange(e.currentTarget.open)}
      className="group min-w-0 rounded-xl border bg-card shadow-[0_1px_2px_rgb(15_23_42/0.05)] dark:shadow-none"
    >
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl px-5 py-4 text-[15px] font-semibold tracking-tight [&::-webkit-details-marker]:hidden">
        {Icon && <Icon className="h-4 w-4 text-primary" />}
        {title}
        {hint && <span className="text-[13px] font-normal text-muted-foreground">{hint}</span>}
        <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground transition-transform group-open:rotate-90" />
      </summary>
      <div className="px-5 pb-5">{children}</div>
    </details>
  );
}
