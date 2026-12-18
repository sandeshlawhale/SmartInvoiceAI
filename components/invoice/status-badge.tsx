"use client";

import { AlertCircle, CheckCircle2, ChevronDown, CircleDashed, FileText, Send, X } from "lucide-react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { Select, SelectContent, SelectItem } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export const INVOICE_STATUSES = ["draft", "sent", "partial", "paid", "overdue", "cancelled"] as const;

export const statusName = (status: string) =>
  status === "partial" ? "Partially paid" : status[0].toUpperCase() + status.slice(1);

// Icon + word + colour, so the status never depends on colour alone
const STYLES: Record<string, { icon: React.ElementType; className: string }> = {
  draft: { icon: FileText, className: "bg-neu-bg text-neu" },
  sent: { icon: Send, className: "bg-info-bg text-info" },
  partial: { icon: CircleDashed, className: "bg-info-bg text-info" },
  paid: { icon: CheckCircle2, className: "bg-ok-bg text-ok" },
  overdue: { icon: AlertCircle, className: "bg-bad-bg text-bad" },
  cancelled: { icon: X, className: "bg-neu-bg text-neu" },
};

const pill = (status: string) =>
  cn(
    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-medium",
    (STYLES[status] || STYLES.draft).className
  );

export function StatusBadge({ status }: { status: string }) {
  const Icon = (STYLES[status] || STYLES.draft).icon;
  return (
    <span className={cn(pill(status), "h-6")}>
      <Icon className="h-3.5 w-3.5" />
      {statusName(status)}
    </span>
  );
}

interface StatusSelectProps {
  status: string;
  onChange: (status: string) => void;
  label: string;
}

/** The badge as a menu, for changing the status in place. */
export function StatusSelect({ status, onChange, label }: StatusSelectProps) {
  const Icon = (STYLES[status] || STYLES.draft).icon;
  return (
    <Select value={status} onValueChange={onChange}>
      <SelectPrimitive.Trigger
        aria-label={label}
        className={cn(
          pill(status),
          "h-7 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring max-lg:h-9"
        )}
      >
        <Icon className="h-3.5 w-3.5" />
        <SelectPrimitive.Value />
        <ChevronDown className="h-3.5 w-3.5" />
      </SelectPrimitive.Trigger>
      <SelectContent>
        {INVOICE_STATUSES.map((value) => (
          <SelectItem key={value} value={value}>
            {statusName(value)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
