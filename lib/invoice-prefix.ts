/** Invoice number pieces that are safe to use in the browser too. */

/** "26-27" for any date from 1 April 2026 to 31 March 2027 (Indian time). */
export function financialYear(date?: string | Date): string {
  const parsed = date ? new Date(date) : new Date();
  const value = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  const india = new Date(value.getTime() + 5.5 * 60 * 60 * 1000);
  const year = india.getUTCFullYear() - (india.getUTCMonth() < 3 ? 1 : 0);
  return `${String(year % 100).padStart(2, "0")}-${String((year + 1) % 100).padStart(2, "0")}`;
}

/** Used when a business has no prefix of its own, as every invoice did before prefixes */
export const DEFAULT_INVOICE_PREFIX = "INV";

/**
 * At most 5 letters or numbers: with "/26-27/" and up to 4 digits that keeps
 * every number within GST's 16 characters.
 */
export const INVOICE_PREFIX_PATTERN = /^[A-Z0-9]{1,5}$/;

const FILLER_WORDS = new Set(["THE", "AND", "OF", "&"]);

/** A business name's initials, e.g. "Sharma Traders" → "ST"; one word gives its first 3 letters. */
export function prefixFromName(name: string | null | undefined): string {
  const words = String(name ?? "")
    .replace(/^\s*m\/s\.?\s*/i, "") // "M/s." (Messrs) isn't part of the name
    .toUpperCase()
    .split(/[^A-Z0-9&]+/)
    .filter((word) => word && !FILLER_WORDS.has(word));
  const prefix =
    words.length === 1 ? words[0].slice(0, 3) : words.map((word) => word[0]).join("").slice(0, 5);
  return INVOICE_PREFIX_PATTERN.test(prefix) ? prefix : DEFAULT_INVOICE_PREFIX;
}

/**
 * The prefix to save from what was typed: empty means "from the business name".
 * Returns null when what was typed isn't allowed.
 */
export function cleanInvoicePrefix(typed: unknown, businessName: string): string | null {
  const prefix = String(typed ?? "").trim().toUpperCase();
  if (!prefix) return prefixFromName(businessName);
  return INVOICE_PREFIX_PATTERN.test(prefix) ? prefix : null;
}

export const INVOICE_PREFIX_ERROR = "Invoice prefix can have up to 5 letters or numbers";

/** GST rule: at most 16 characters, only letters, digits, "-" and "/". */
export function invoiceNumberError(invoiceNumber: string): string | null {
  return /^[A-Za-z0-9/-]{1,16}$/.test(invoiceNumber)
    ? null
    : "Invoice number can have at most 16 characters: letters, numbers, - and /";
}
