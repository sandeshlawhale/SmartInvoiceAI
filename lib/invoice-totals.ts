export interface TotalsItem {
  quantity: number;
  price: number;
  gst: number;
}

const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

/** How an invoice is taxed. Older invoices have no taxType; they show one GST total. */
export interface TaxSettings {
  taxType?: "none" | "intra" | "inter";
  reverseCharge?: boolean;
}

// Under reverse charge the customer pays the GST to the government directly
const chargesGst = (tax: TaxSettings) => tax.taxType !== "none" && !tax.reverseCharge;

/** Line total including GST (when it is charged), before any invoice-level discount. */
export function calculateLineTotal(item: TotalsItem, tax: TaxSettings = {}): number {
  const amount = (Number(item.price) || 0) * (Number(item.quantity) || 0);
  return round2(chargesGst(tax) ? amount + (amount * (Number(item.gst) || 0)) / 100 : amount);
}

/**
 * Invoice totals. The discount reduces the taxable value, so GST is charged on
 * the discounted amount. With mixed GST rates the discount is spread across the
 * lines in proportion to their value.
 */
export function calculateInvoiceTotals(
  items: TotalsItem[],
  discountType?: string,
  discountValue?: number,
  tax: TaxSettings = {}
) {
  let subtotal = 0;
  let fullGst = 0;
  for (const item of items) {
    const amount = (Number(item.price) || 0) * (Number(item.quantity) || 0);
    subtotal += amount;
    fullGst += (amount * (Number(item.gst) || 0)) / 100;
  }

  const value = Math.max(0, Number(discountValue) || 0);
  let discount = 0;
  if (discountType === "flat") discount = value;
  if (discountType === "percentage") discount = (subtotal * value) / 100;
  discount = Math.min(discount, subtotal);

  const taxableRatio = subtotal > 0 ? (subtotal - discount) / subtotal : 0;

  const roundedSubtotal = round2(subtotal);
  const discountAmount = round2(discount);
  const gst = chargesGst(tax) ? fullGst * taxableRatio : 0;
  // CGST and SGST must be equal, so round one half and double it
  const totalGst = tax.taxType === "intra" ? round2(round2(gst / 2) * 2) : round2(gst);
  const grandTotal = round2(roundedSubtotal - discountAmount + totalGst);

  return { subtotal: roundedSubtotal, discountAmount, totalGst, grandTotal };
}
