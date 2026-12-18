import Product from "@/models/Product";
import { normalizeName } from "@/lib/product-utils";
import { productIncludes } from "@/lib/service-period";
import type { Currency } from "@/lib/currency";
import type { Duration, IncludedEntry } from "@/types";

interface SyncItem {
  name: string;
  price: number;
  gst: number;
  hsnCode?: string;
  unit?: string;
  description?: string;
  duration?: Duration;
  includes?: IncludedEntry[];
}

/** Invoices find products by name, so a user can't have two with the same name. */
export async function isProductNameTaken(
  userId: string,
  name: string,
  exceptId?: string
): Promise<boolean> {
  const products = await Product.find({ userId }).select("name");
  return products.some(
    (product) =>
      String(product._id) !== exceptId && normalizeName(product.name) === normalizeName(name)
  );
}

/**
 * Adds invoice items that are not in the user's catalog yet, and returns the
 * names that were added. Existing products are never changed. A failure here is
 * logged, not thrown, because the invoice itself is already saved.
 */
export async function addMissingProducts(
  userId: string,
  items: SyncItem[],
  currency?: Currency
): Promise<string[]> {
  try {
    const existing = await Product.find({ userId }).select("name");
    const known = new Set(existing.map((product) => normalizeName(product.name)));

    const missing = items.filter((item) => {
      const key = normalizeName(item.name);
      if (!key || known.has(key)) return false;
      known.add(key);
      return true;
    });
    if (missing.length === 0) return [];

    const created = await Product.create(
      missing.map((item) => ({
        userId,
        name: item.name.trim().replace(/\s+/g, " "),
        price: item.price,
        currency,
        gst: item.gst,
        hsnCode: item.hsnCode || undefined,
        // Codes for services (SAC) start with 99
        type: item.duration || item.hsnCode?.startsWith("99") ? "service" : "product",
        unit: item.unit,
        description: item.description,
        duration: item.duration,
        includes: productIncludes(item.includes),
      }))
    );
    return created.map((product) => product.name);
  } catch (error) {
    console.error("Could not add invoice items to products:", error);
    return [];
  }
}
