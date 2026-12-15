"use client";

import { useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { cn, formatCurrency } from "@/lib/utils";
import { normalizeName } from "@/lib/product-utils";
import type { Product } from "@/types";

interface ProductNameInputProps {
  value: string;
  products: Product[];
  onChange: (name: string) => void;
  onSelect: (product: Product) => void;
}

/** Free-text item name with suggestions from the product catalog. */
export function ProductNameInput({ value, products, onChange, onSelect }: ProductNameInputProps) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const query = normalizeName(value);
  const matches = products.filter((p) => normalizeName(p.name).includes(query)).slice(0, 8);
  const isNew = query !== "" && !products.some((p) => normalizeName(p.name) === query);
  const showList = open && matches.length > 0;

  const choose = (product: Product) => {
    onSelect(product);
    setOpen(false);
    setActive(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setOpen(false);
    } else if (e.key === "ArrowDown" && matches.length > 0) {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i + 1) % matches.length);
    } else if (e.key === "ArrowUp" && matches.length > 0) {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i <= 0 ? matches.length - 1 : i - 1));
    } else if (e.key === "Enter" && showList && matches[active]) {
      e.preventDefault();
      choose(matches[active]);
    }
  };

  return (
    <div className="relative">
      <Input
        role="combobox"
        aria-label="Item name"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        placeholder="Type an item name or pick a product"
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={handleKeyDown}
      />
      {showList && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
        >
          {matches.map((product, index) => (
            <li
              key={product._id}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              // Keep focus in the input, so blur does not close the list first
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(product)}
              className={cn(
                "flex cursor-pointer justify-between gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent",
                index === active && "bg-accent"
              )}
            >
              <span>{product.name}</span>
              <span className="shrink-0 text-muted-foreground">{formatCurrency(product.price)}</span>
            </li>
          ))}
        </ul>
      )}
      {isNew && (
        <p className="mt-1 text-xs text-muted-foreground">
          New item. It will be added to Products when you save.
        </p>
      )}
    </div>
  );
}
