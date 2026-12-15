"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cleanIncludes } from "@/lib/product-utils";

interface IncludedItemsProps {
  /** What this invoice line includes */
  value: string[];
  /** What the saved product includes; undefined when the item is not a saved product */
  packageItems?: string[];
  onChange: (includes: string[]) => void;
  onSaveToProduct: () => void;
}

/** Sub-items of an invoice line, e.g. "6 months maintenance" with a website. */
export function IncludedItems({ value, packageItems, onChange, onSaveToProduct }: IncludedItemsProps) {
  const unticked = (packageItems || []).filter((entry) => !value.includes(entry));
  const cleaned = cleanIncludes(value);
  const differs =
    packageItems !== undefined && JSON.stringify(cleaned) !== JSON.stringify(packageItems);

  return (
    <div className="mt-2 space-y-1">
      {(value.length > 0 || unticked.length > 0) && (
        <p className="text-xs font-medium text-muted-foreground">What&apos;s included</p>
      )}
      {value.map((entry, index) => (
        <div key={index} className="flex items-center gap-2">
          <input
            type="checkbox"
            checked
            onChange={() => onChange(value.filter((_, i) => i !== index))}
            aria-label={`Remove ${entry || "included item"}`}
            className="h-4 w-4 shrink-0 accent-primary"
          />
          <Input
            value={entry}
            onChange={(e) => onChange(value.map((v, i) => (i === index ? e.target.value : v)))}
            placeholder="e.g. 6 months maintenance"
            aria-label="Included item"
            className="h-8 text-xs"
          />
        </div>
      ))}
      {unticked.map((entry, index) => (
        <label key={`unticked-${index}`} className="flex h-8 cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={false}
            onChange={() => onChange([...value, entry])}
            className="h-4 w-4 shrink-0 accent-primary"
          />
          <span className="text-xs text-muted-foreground line-through">{entry}</span>
        </label>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs"
          onClick={() => onChange([...value, ""])}
        >
          <Plus className="mr-1 h-3 w-3" />
          Add included item
        </Button>
        {differs && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={onSaveToProduct}
          >
            Save list to product
          </Button>
        )}
      </div>
    </div>
  );
}
