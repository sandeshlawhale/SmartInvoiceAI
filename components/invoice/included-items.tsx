"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProductNameInput } from "@/components/invoice/product-name-input";
import { cleanIncludes, normalizeName } from "@/lib/product-utils";
import type { Product } from "@/types";

interface IncludedItemsProps {
  /** Name of the item that includes these, so it is not suggested to itself */
  itemName: string;
  value: string[];
  products: Product[];
  onChange: (includes: string[]) => void;
  /** Opens the product form; the new product should then be added to the list */
  onCreateProduct?: (name: string) => void;
  /** Invoice rows only: what the saved product includes, so entries can be unticked */
  packageItems?: string[];
  onSaveToProduct?: () => void;
}

/**
 * What comes along with an item at no separate price, e.g. "6 months
 * maintenance" with a website. Suggests the other products; free text works too.
 */
export function IncludedItems({
  itemName,
  value,
  products,
  onChange,
  onCreateProduct,
  packageItems,
  onSaveToProduct,
}: IncludedItemsProps) {
  const [draft, setDraft] = useState("");

  const used = new Set([itemName, ...value].map(normalizeName));
  const unticked = (packageItems || []).filter((entry) => !value.includes(entry));
  const differs =
    packageItems !== undefined &&
    JSON.stringify(cleanIncludes(value)) !== JSON.stringify(packageItems);

  const add = (entry: string) => {
    setDraft("");
    if (entry.trim() && !used.has(normalizeName(entry))) onChange([...value, entry.trim()]);
  };

  return (
    <div className="space-y-2">
      {value.map((entry, index) => (
        <div key={index} className="flex items-center gap-2">
          {packageItems && (
            <input
              type="checkbox"
              checked
              onChange={() => onChange(value.filter((_, i) => i !== index))}
              aria-label={`Remove ${entry || "included item"}`}
              className="h-4 w-4 shrink-0 accent-primary"
            />
          )}
          <Input
            value={entry}
            onChange={(e) => onChange(value.map((v, i) => (i === index ? e.target.value : v)))}
            aria-label="Included item"
          />
          {!packageItems && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="shrink-0"
              aria-label={`Remove ${entry || "included item"}`}
              onClick={() => onChange(value.filter((_, i) => i !== index))}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      ))}
      {unticked.map((entry) => (
        <label key={entry} className="flex h-8 cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={false}
            onChange={() => onChange([...value, entry])}
            className="h-4 w-4 shrink-0 accent-primary"
          />
          <span className="text-sm text-muted-foreground line-through">{entry}</span>
        </label>
      ))}
      <ProductNameInput
        label="Add included item"
        placeholder="Add what's included, e.g. 6 months maintenance"
        value={draft}
        products={products.filter((p) => !used.has(normalizeName(p.name)))}
        onChange={setDraft}
        onSelect={(product) => add(product.name)}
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
