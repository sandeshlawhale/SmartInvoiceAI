"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconAction } from "@/components/ui/icon-action";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { HALF_AND_HALF, MAX_PARTS, getPaymentState, paymentPlanError } from "@/lib/payments";
import { formatCurrency } from "@/lib/utils";
import type { Currency } from "@/lib/currency";
import type { PaymentPart } from "@/types";

interface PaymentPlanFieldsProps {
  value: PaymentPart[];
  onChange: (value: PaymentPart[]) => void;
  grandTotal: number;
  currency: Currency;
  /** The seller charges GST */
  isRegistered: boolean;
}

const isHalfAndHalf = (plan: PaymentPart[]) =>
  JSON.stringify(plan.map(({ label, percent }) => [label, percent])) ===
  JSON.stringify(HALF_AND_HALF.map(({ label, percent }) => [label, percent]));

/** How the customer pays: everything at once, or in parts. */
export function PaymentPlanFields({ value, onChange, grandTotal, currency, isRegistered }: PaymentPlanFieldsProps) {
  // A custom split can look like 50/50 while it is being typed
  const [custom, setCustom] = useState(false);
  const mode = value.length === 0 ? "full" : custom || !isHalfAndHalf(value) ? "custom" : "half";

  const handleMode = (next: string) => {
    setCustom(next === "custom");
    if (next === "full") onChange([]);
    // A custom split starts from 50/50, or from what was there
    if (next === "half" || (next === "custom" && value.length === 0)) onChange(HALF_AND_HALF);
  };

  const patch = (index: number, changes: Partial<PaymentPart>) =>
    onChange(value.map((part, i) => (i === index ? { ...part, ...changes } : part)));

  const { parts } = getPaymentState({ grandTotal, paymentPlan: value });
  const error = paymentPlanError(value);
  const used = value.reduce((sum, part) => sum + part.percent, 0);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="payment-plan">How will the customer pay?</Label>
        <Select value={mode} onValueChange={handleMode}>
          <SelectTrigger id="payment-plan">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="full">Full payment</SelectItem>
            <SelectItem value="half">50% advance, 50% on completion</SelectItem>
            <SelectItem value="custom">Custom split</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {mode === "half" && (
        <p className="text-[13px] text-muted-foreground">
          The invoice shows the full {formatCurrency(grandTotal, currency)} and asks for{" "}
          {formatCurrency(parts[0].amount, currency)} first.
        </p>
      )}

      {mode === "custom" && (
        <div className="space-y-3">
          {value.map((part, index) => (
            <div key={index} role="group" aria-label={`Payment ${index + 1}`} className="flex items-end gap-2">
              <div className="min-w-0 flex-1 space-y-2">
                <Label htmlFor={`part-${index}-label`}>Payment {index + 1}</Label>
                <Input
                  id={`part-${index}-label`}
                  value={part.label}
                  maxLength={40}
                  placeholder="e.g. Design approved"
                  onChange={(e) => patch(index, { label: e.target.value })}
                />
              </div>
              <div className="w-20 space-y-2">
                <Label htmlFor={`part-${index}-percent`}>%</Label>
                <Input
                  id={`part-${index}-percent`}
                  type="number"
                  min={0}
                  max={100}
                  value={part.percent || ""}
                  onChange={(e) => patch(index, { percent: Number(e.target.value) })}
                />
              </div>
              <p className="w-24 pb-2 text-right text-[13px] tabular-nums text-muted-foreground max-sm:hidden">
                {error ? "" : formatCurrency(parts[index].amount, currency)}
              </p>
              {value.length > 2 && (
                <IconAction
                  icon={Trash2}
                  label={`Remove payment ${index + 1}`}
                  danger
                  onClick={() => onChange(value.filter((_, i) => i !== index))}
                />
              )}
            </div>
          ))}
          {error && (
            <p role="alert" className="text-[13px] text-bad">
              {error}.
            </p>
          )}
          {value.length < MAX_PARTS && (
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                // The new part starts with what is still missing to 100%
                onChange([...value, { label: "", percent: Math.max(0, Math.round((100 - used) * 100) / 100) }])
              }
            >
              <Plus className="h-4 w-4" />
              Add payment
            </Button>
          )}
        </div>
      )}

      {mode !== "full" && isRegistered && (
        <p className="text-xs text-muted-foreground">
          GST on services is usually due when you receive an advance. Check with your accountant
          whether you also need a receipt voucher.
        </p>
      )}
    </div>
  );
}
