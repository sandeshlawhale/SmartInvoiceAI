import Product from "@/models/Product";
import { cleanIncludes, normalizeName } from "@/lib/product-utils";

interface SyncItem {
  name: string;
  price: number;
  gst: number;
  hsnCode?: string;
  includes?: string[];
}

/**
 * Adds invoice items that are not in the user's catalog yet, and returns the
 * names that were added. Existing products are never changed. A failure here is
 * logged, not thrown, because the invoice itself is already saved.
 */
export async function addMissingProducts(userId: string, items: SyncItem[]): Promise<string[]> {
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
        gst: item.gst,
        hsnCode: item.hsnCode || undefined,
        includes: cleanIncludes(item.includes),
      }))
    );
    return created.map((product) => product.name);
  } catch (error) {
    console.error("Could not add invoice items to products:", error);
    return [];
  }
}
