"use client";

import { useId, useState } from "react";
import { Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn, formatPrice } from "@/lib/utils";
import { normalizeName } from "@/lib/product-utils";
import type { Product } from "@/types";

interface ProductNameInputProps {
  value: string;
  products: Product[];
  onChange: (name: string) => void;
  onSelect: (product: Product) => void;
  /** Offered when the typed name is not a saved product */
  onCreate?: (name: string) => void;
  /** Enter pressed without picking a suggestion */
  onEnter?: () => void;
  onLeave?: () => void;
  label?: string;
  placeholder?: string;
  className?: string;
}

/** Free-text name with suggestions from the product catalog. */
export function ProductNameInput({
  value,
  products,
  onChange,
  onSelect,
  onCreate,
  onEnter,
  onLeave,
  label = "Item name",
  placeholder = "Type an item name or pick a product",
  className,
}: ProductNameInputProps) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const query = normalizeName(value);
  const matches = products.filter((p) => normalizeName(p.name).includes(query)).slice(0, 8);
  const isNew = query !== "" && !products.some((p) => normalizeName(p.name) === query);

  const options = matches.map((product) => ({
    key: product._id || product.name,
    content: (
      <>
        <span>{product.name}</span>
        <span className="shrink-0 text-muted-foreground">{formatPrice(product.price, product.currency)}</span>
      </>
    ),
    choose: () => onSelect(product),
  }));
  if (isNew && onCreate) {
    options.push({
      key: "create",
      content: (
        <span className="flex items-center font-medium text-link">
          <Plus className="mr-1 h-4 w-4 shrink-0" />
          Create &quot;{value.trim()}&quot; as a new product
        </span>
      ),
      choose: () => onCreate(value.trim()),
    });
  }
  const showList = open && options.length > 0;

  const choose = (index: number) => {
    setOpen(false);
    setActive(-1);
    options[index].choose();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setOpen(false);
    } else if (e.key === "ArrowDown" && options.length > 0) {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i + 1) % options.length);
    } else if (e.key === "ArrowUp" && options.length > 0) {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i <= 0 ? options.length - 1 : i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault(); // never submits a surrounding form
      if (showList && options[active]) choose(active);
      else onEnter?.();
    }
  };

  return (
    <div className="relative flex-1">
      <Input
        role="combobox"
        aria-label={label}
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        placeholder={placeholder}
        className={className}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          setOpen(false);
          onLeave?.();
        }}
        onKeyDown={handleKeyDown}
      />
      {showList && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-lg border bg-popover p-1 text-popover-foreground shadow-md"
        >
          {options.map((option, index) => (
            <li
              key={option.key}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              // Keep focus in the input, so blur does not close the list first
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(index)}
              className={cn(
                "flex cursor-pointer justify-between gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent",
                index === active && "bg-accent"
              )}
            >
              {option.content}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
