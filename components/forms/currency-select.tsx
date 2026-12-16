"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CURRENCIES, CURRENCY_LABELS, type Currency } from "@/lib/currency";

interface CurrencySelectProps {
  id?: string;
  /** For places without a visible label, like table rows */
  label?: string;
  value: Currency;
  onChange: (currency: Currency) => void;
  disabled?: boolean;
  describedBy?: string;
  className?: string;
}

export function CurrencySelect({
  id,
  label,
  value,
  onChange,
  disabled,
  describedBy,
  className,
}: CurrencySelectProps) {
  return (
    <Select value={value} onValueChange={(next: Currency) => onChange(next)} disabled={disabled}>
      <SelectTrigger id={id} aria-label={label} aria-describedby={describedBy} className={className}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {CURRENCIES.map((currency) => (
          <SelectItem key={currency} value={currency}>
            {CURRENCY_LABELS[currency]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
