"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { CurrencySelect } from "@/components/forms/currency-select";
import { DurationInput } from "@/components/forms/duration-input";
import { TextField } from "@/components/forms/text-field";
import { IncludedItems } from "@/components/invoice/included-items";
import { useToast } from "@/hooks/use-toast";
import { toCurrency } from "@/lib/currency";
import { UNITS } from "@/lib/product-utils";
import { cleanDuration, parseDuration, productIncludes } from "@/lib/service-period";
import type { Duration, IncludedEntry, Product } from "@/types";

interface ProductFormProps {
  onClose: () => void;
  /** The product to edit; leave out to create one */
  product?: Product | null;
  /** Starting values for a new product */
  initial?: Partial<Product>;
  /** Other products, suggested as included items */
  products: Product[];
  onSaved?: (product: Product) => void;
  /** A second product was created from the "What's included" list */
  onExtraCreated?: (product: Product) => void;
  /** Off for the form that is opened from another product form */
  canCreateIncluded?: boolean;
}

/** The one form for products and services, used on the Products page and in invoices. */
export function ProductFormDialog({ open, ...props }: ProductFormProps & { open: boolean }) {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && props.onClose()}>
      <DialogContent className="max-w-2xl">
        <ProductForm {...props} />
      </DialogContent>
    </Dialog>
  );
}

// Separate component: it is created fresh each time the dialog opens
function ProductForm({
  onClose,
  product,
  initial,
  products,
  onSaved,
  onExtraCreated,
  canCreateIncluded = true,
}: ProductFormProps) {
  const { toast } = useToast();
  const start = product || initial || {};
  const [saving, setSaving] = useState(false);
  const [newIncluded, setNewIncluded] = useState<string | null>(null);
  const [includes, setIncludes] = useState<IncludedEntry[]>(productIncludes(start.includes));
  const [duration, setDuration] = useState<Duration | undefined>(start.duration);
  const [form, setForm] = useState({
    type: start.type || (start.duration ? "service" : "product"),
    name: start.name || "",
    description: start.description || "",
    price: start.price ? String(start.price) : product ? "0" : "",
    // New products start in the currency used last
    currency: toCurrency(start.currency || (!product && products[0]?.currency)),
    unit: start.unit || "",
    gst: start.gst ? String(start.gst) : "",
    hsnCode: start.hsnCode || "",
    category: start.category || "",
  });
  const set = (field: keyof typeof form) => (value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const isService = form.type === "service";
  const categories = Array.from(
    new Set(products.map((p) => p.category).filter((c): c is string => Boolean(c)))
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const response = await fetch(product ? `/api/products/${product._id}` : "/api/products", {
        method: product ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          gst: Number(form.gst) || 0,
          duration: (isService && cleanDuration(duration)) || null,
          includes,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to save product");

      toast({
        title: "Success",
        description: `${data.name} ${product ? "updated" : "added to Products"}`,
      });
      onClose();
      onSaved?.(data);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save product",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{product ? "Edit" : "Add New"} {isService ? "Service" : "Product"}</DialogTitle>
        <DialogDescription>
          {product
            ? "Changes apply to new invoices. Saved invoices stay as they are."
            : "Save it once, then pick it on any invoice."}
        </DialogDescription>
      </DialogHeader>
      <form onSubmit={handleSubmit} className="space-y-4">
        <fieldset className="flex gap-2">
          <legend className="sr-only">Type</legend>
          {(["product", "service"] as const).map((type) => (
            <label
              key={type}
              className="flex flex-1 cursor-pointer items-center gap-2 rounded-lg border border-input px-3 py-2 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/10"
            >
              <input
                type="radio"
                name="product-type"
                value={type}
                checked={form.type === type}
                onChange={() => set("type")(type)}
                className="accent-primary"
              />
              {type === "product" ? "Product (goods)" : "Service"}
            </label>
          ))}
        </fieldset>

        <TextField
          label="Name"
          required
          value={form.name}
          onChange={set("name")}
          placeholder={isService ? "e.g. Web app development" : "e.g. Office chair"}
        />
        <TextField
          label="Description"
          value={form.description}
          onChange={set("description")}
          placeholder="Short text shown under the name on invoices"
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField
            label="Price"
            required
            type="number"
            min={0}
            step="0.01"
            value={form.price}
            onChange={set("price")}
            hint="Before GST"
          />
          <div className="space-y-2">
            <Label htmlFor="product-currency">Price is in</Label>
            <CurrencySelect
              id="product-currency"
              value={toCurrency(form.currency)}
              onChange={set("currency")}
              describedBy="product-currency-hint"
            />
            <p id="product-currency-hint" className="text-xs text-muted-foreground">
              Converted on invoices in the other currency
            </p>
          </div>
          <TextField
            label="Unit"
            value={form.unit}
            onChange={set("unit")}
            suggestions={UNITS}
            placeholder={isService ? "e.g. project, month, hour" : "e.g. pcs, kg, box"}
            hint="What one quantity means"
          />
          <TextField
            label="GST %"
            type="number"
            min={0}
            max={100}
            step="0.01"
            value={form.gst}
            onChange={set("gst")}
            placeholder="0"
          />
          <TextField
            label={isService ? "SAC code" : "HSN code"}
            value={form.hsnCode}
            onChange={set("hsnCode")}
            placeholder={isService ? "e.g. 998314" : "e.g. 9403"}
          />
        </div>
        {isService && (
          <div className="space-y-2">
            <Label htmlFor="product-duration">Duration (optional)</Label>
            <div className="max-w-[260px]">
              <DurationInput
                id="product-duration"
                label="Duration (optional)"
                value={duration}
                onChange={setDuration}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              For services that run for a fixed time, like 6 months of maintenance. Invoices then
              show the start and end date.
            </p>
          </div>
        )}
        <TextField
          label="Category"
          value={form.category}
          onChange={set("category")}
          suggestions={categories}
        />

        <div className="space-y-2 rounded-lg border p-3">
          <Label>What&apos;s included (optional)</Label>
          <p className="text-xs text-muted-foreground">
            Things the customer gets along with this, at no separate price. They show as a list
            under the name on invoices. Pick from your products or type anything.
          </p>
          <IncludedItems
            itemName={form.name}
            value={includes}
            products={products.filter((p) => p._id !== product?._id)}
            onChange={setIncludes}
            onCreateProduct={canCreateIncluded ? setNewIncluded : undefined}
          />
        </div>

        <DialogFooter>
          <Button variant="outline" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : product ? "Update" : "Save"}
          </Button>
        </DialogFooter>
      </form>

      {/* Outside the form, so saving this one does not submit the form behind it */}
      {canCreateIncluded && (
        <ProductFormDialog
          open={newIncluded !== null}
          onClose={() => setNewIncluded(null)}
          initial={{
            name: newIncluded || "",
            type: form.type,
            gst: Number(form.gst) || 0,
            duration: parseDuration(newIncluded || ""),
          }}
          products={products}
          canCreateIncluded={false}
          onSaved={(created) => {
            setIncludes((prev) => [...prev, { name: created.name, duration: created.duration }]);
            onExtraCreated?.(created);
          }}
        />
      )}
    </>
  );
}
