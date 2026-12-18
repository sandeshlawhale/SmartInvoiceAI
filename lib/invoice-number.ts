import Invoice from "@/models/Invoice";
import { DEFAULT_INVOICE_PREFIX, INVOICE_PREFIX_PATTERN, financialYear } from "@/lib/invoice-prefix";

export {
  cleanInvoicePrefix,
  DEFAULT_INVOICE_PREFIX,
  financialYear,
  INVOICE_PREFIX_ERROR,
  INVOICE_PREFIX_PATTERN,
  invoiceNumberError,
  prefixFromName,
} from "@/lib/invoice-prefix";

/** Next number in a seller's series for the financial year, e.g. ST/26-27/001. */
export async function nextInvoiceNumber(
  userId: string,
  seller: { _id?: unknown; invoicePrefix?: string | null } | null | undefined,
  date?: string | Date,
  skip = 0
): Promise<string> {
  const sellerId = seller?._id;
  const own = seller?.invoicePrefix ?? "";
  const prefix = `${INVOICE_PREFIX_PATTERN.test(own) ? own : DEFAULT_INVOICE_PREFIX}/${financialYear(date)}/`;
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

export const isDuplicateKeyError = (error: unknown) =>
  typeof error === "object" && error !== null && (error as { code?: number }).code === 11000;
