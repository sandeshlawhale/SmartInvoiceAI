"use client";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Duration } from "@/types";

interface DurationInputProps {
  id?: string;
  /** For screen readers, e.g. "Duration of Hosting" */
  label: string;
  /** A value of 0 is an empty box */
  value?: Duration;
  onChange: (duration: Duration) => void;
}

/** A number and its unit, e.g. 6 months. */
export function DurationInput({ id, label, value, onChange }: DurationInputProps) {
  const unit = value?.unit || "month";
  return (
    <div className="flex gap-2">
      <Input
        id={id}
        type="number"
        min={1}
        max={9999}
        step={1}
        aria-label={label}
        placeholder="e.g. 6"
        className="w-20 shrink-0"
        value={value?.value || ""}
        onChange={(e) => onChange({ value: Number(e.target.value), unit })}
      />
      <Select
        value={unit}
        onValueChange={(next: Duration["unit"]) => onChange({ value: value?.value || 0, unit: next })}
      >
        <SelectTrigger aria-label={`${label}: unit`} className="min-w-[104px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="day">Days</SelectItem>
          <SelectItem value="month">Months</SelectItem>
          <SelectItem value="year">Years</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
