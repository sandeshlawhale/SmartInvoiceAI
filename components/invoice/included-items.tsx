"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProductNameInput } from "@/components/invoice/product-name-input";
import { PeriodFields } from "@/components/invoice/period-fields";
import { normalizeName } from "@/lib/product-utils";
import { parseDuration, productIncludes, toIncludedItem } from "@/lib/service-period";
import type { Duration, IncludedEntry, IncludedItem, Product } from "@/types";

interface IncludedItemsProps {
  /** Name of the item that includes these, so it is not suggested to itself */
  itemName: string;
  value: IncludedEntry[];
  products: Product[];
  onChange: (includes: IncludedItem[]) => void;
  /** Opens the product form; the new product should then be added to the list */
  onCreateProduct?: (name: string) => void;
  /** Invoice rows only: what the saved product includes, so entries can be unticked */
  packageItems?: IncludedEntry[];
  /** Invoice rows only: the day included services start, unless changed */
  defaultStart?: string;
  onSaveToProduct?: () => void;
}

/**
 * What comes along with an item at no separate price, e.g. "6 months
 * maintenance" with a website. Suggests the other products; free text works too.
 * Services can have a duration, and on invoices a start date.
 */
export function IncludedItems({
  itemName,
  value,
  products,
  onChange,
  onCreateProduct,
  packageItems,
  defaultStart,
  onSaveToProduct,
}: IncludedItemsProps) {
  const [draft, setDraft] = useState("");

  const entries = value.map(toIncludedItem);
  const inPackage = productIncludes(packageItems);
  const names = new Set(entries.map((entry) => normalizeName(entry.name)));
  const used = new Set([normalizeName(itemName), ...Array.from(names)]);
  const unticked = inPackage.filter((entry) => !names.has(normalizeName(entry.name)));
  const differs =
    packageItems !== undefined &&
    JSON.stringify(productIncludes(value)) !== JSON.stringify(inPackage);

  const add = (text: string, duration?: Duration) => {
    setDraft("");
    const name = text.trim();
    if (!name || used.has(normalizeName(name))) return;
    onChange([...entries, { name, duration: duration || parseDuration(name) }]);
  };
  const update = (index: number, changes: Partial<IncludedItem>) =>
    onChange(entries.map((entry, i) => (i === index ? { ...entry, ...changes } : entry)));
  const remove = (index: number) => onChange(entries.filter((_, i) => i !== index));

  return (
    <div className="space-y-2">
      {entries.map((entry, index) => (
        <div key={index} className="space-y-2">
          <div className="flex items-center gap-2">
            {packageItems && (
              <input
                type="checkbox"
                checked
                onChange={() => remove(index)}
                aria-label={`Remove ${entry.name || "included item"}`}
                className="h-4 w-4 shrink-0 accent-primary"
              />
            )}
            <Input
              value={entry.name}
              onChange={(e) => update(index, { name: e.target.value })}
              aria-label="Included item"
            />
            {!packageItems && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="shrink-0"
                aria-label={`Remove ${entry.name || "included item"}`}
                onClick={() => remove(index)}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
          <PeriodFields
            name={entry.name}
            duration={entry.duration}
            startDate={entry.startDate}
            defaultStart={defaultStart}
            onChange={(period) => update(index, period)}
          />
        </div>
      ))}
      {unticked.map((entry) => (
        <label key={entry.name} className="flex h-8 cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={false}
            onChange={() => onChange([...entries, entry])}
            className="h-4 w-4 shrink-0 accent-primary"
          />
          <span className="text-sm text-muted-foreground line-through">{entry.name}</span>
        </label>
      ))}
      <ProductNameInput
        label="Add included item"
        placeholder="Add what's included, e.g. 6 months maintenance"
        value={draft}
        products={products.filter((p) => !used.has(normalizeName(p.name)))}
        onChange={setDraft}
        onSelect={(product) => add(product.name, product.duration)}
        onCreate={
          onCreateProduct && !used.has(normalizeName(draft))
            ? (name) => {
                setDraft("");
                onCreateProduct(name);
              }
            : undefined
        }
        onEnter={() => add(draft)}
        onLeave={() => add(draft)}
      />
      {differs && onSaveToProduct && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onSaveToProduct}
        >
          Save list to product
        </Button>
      )}
    </div>
  );
}
