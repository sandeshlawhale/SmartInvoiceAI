"use client";

import { useId } from "react";
import { CalendarClock, X } from "lucide-react";
import { DurationInput } from "@/components/forms/duration-input";
import { Button } from "@/components/ui/button";
import { IconAction } from "@/components/ui/icon-action";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cleanDuration, formatPeriod, parseDuration, serviceEndDate } from "@/lib/service-period";
import type { Duration } from "@/types";

interface Period {
  duration?: Duration;
  startDate?: string;
}

interface PeriodFieldsProps extends Period {
  /** What runs for this period; a duration in it ("6 months maintenance") is picked up */
  name: string;
  onChange: (period: Period) => void;
  /** Invoices only: the start date used until another one is chosen */
  defaultStart?: string;
}

/** Optional duration of a service. On invoices also its start, and the end it leads to. */
export function PeriodFields({
  name,
  duration,
  startDate,
  onChange,
  defaultStart,
}: PeriodFieldsProps) {
  const id = useId();
  const onInvoice = defaultStart !== undefined;
  const label = name.trim() || "this item";

  if (!duration) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="text-muted-foreground"
        aria-label={`Add duration to ${label}`}
        onClick={() => onChange({ duration: parseDuration(name) || { value: 0, unit: "month" } })}
      >
        <CalendarClock className="h-4 w-4" />
        Add duration
      </Button>
    );
  }

  const start = startDate || defaultStart;
  const cleaned = cleanDuration(duration);

  return (
    <div className="space-y-2 rounded-lg bg-muted/60 p-3">
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-2">
          <Label htmlFor={`${id}-duration`}>Duration</Label>
          <DurationInput
            id={`${id}-duration`}
            label={`Duration of ${label}`}
            value={duration}
            onChange={(next) => onChange({ duration: next, startDate })}
          />
        </div>
        {onInvoice && (
          <div className="space-y-2">
            <Label htmlFor={`${id}-start`}>Starts on</Label>
            <Input
              id={`${id}-start`}
              type="date"
              className="w-[160px]"
              value={start || ""}
              onChange={(e) => onChange({ duration, startDate: e.target.value || undefined })}
            />
          </div>
        )}
        <div className="ml-auto">
          <IconAction
            icon={X}
            label={`Remove duration of ${label}`}
            onClick={() => onChange({ duration: undefined, startDate: undefined })}
          />
        </div>
      </div>
      {onInvoice && (
        <p aria-live="polite" className="text-xs text-muted-foreground">
          {cleaned && start
            ? `Service period: ${formatPeriod(start, serviceEndDate(start, cleaned))}`
            : "Enter how long it runs, and the end date is worked out."}
        </p>
      )}
    </div>
  );
}
