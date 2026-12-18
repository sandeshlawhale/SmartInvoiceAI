import Invoice from "@/models/Invoice";

/** "26-27" for any date from 1 April 2026 to 31 March 2027 (Indian time). */
export function financialYear(date?: string | Date): string {
  const parsed = date ? new Date(date) : new Date();
  const value = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  const india = new Date(value.getTime() + 5.5 * 60 * 60 * 1000);
  const year = india.getUTCFullYear() - (india.getUTCMonth() < 3 ? 1 : 0);
  return `${String(year % 100).padStart(2, "0")}-${String((year + 1) % 100).padStart(2, "0")}`;
}

/** Next number in a seller's series for the financial year, e.g. INV/26-27/001. */
export async function nextInvoiceNumber(
  userId: string,
  sellerId: unknown,
  date?: string | Date,
  skip = 0
): Promise<string> {
  const prefix = `INV/${financialYear(date)}/`;
  const used = await Invoice.find({
    userId,
    sellerId: sellerId || null,
    invoiceNumber: { $regex: `^${prefix}\\d+$` },
  }).select("invoiceNumber");
  const last = used.reduce(
    (max, invoice) => Math.max(max, Number(invoice.invoiceNumber.slice(prefix.length))),
    0
  );
  return `${prefix}${String(last + 1 + skip).padStart(3, "0")}`;
}

/** GST rule: at most 16 characters, only letters, digits, "-" and "/". */
export function invoiceNumberError(invoiceNumber: string): string | null {
  return /^[A-Za-z0-9/-]{1,16}$/.test(invoiceNumber)
    ? null
    : "Invoice number can have at most 16 characters: letters, numbers, - and /";
}

export const isDuplicateKeyError = (error: unknown) =>
  typeof error === "object" && error !== null && (error as { code?: number }).code === 11000;
