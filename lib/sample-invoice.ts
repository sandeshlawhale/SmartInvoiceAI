import { toCurrency } from "@/lib/currency";
import { resolveGst } from "@/lib/gst";
import type { InvoiceDesign } from "@/lib/invoice-design";
import { calculateInvoiceTotals, calculateLineTotal } from "@/lib/invoice-totals";
import { HALF_AND_HALF } from "@/lib/payments";
import { resolveItemPeriods } from "@/lib/service-period";
import type { Invoice, InvoiceItem, Seller } from "@/types";

const SAMPLE_PLACE = { city: "Pune", state: "Maharashtra", pincode: "411001" };

const SAMPLE_DETAILS = {
  address: "12 MG Road",
  phone: "+91 98765 43210",
  email: "hello@yourbusiness.com",
  bankName: "State Bank of India",
  accountNumber: "00001234567",
  ifscCode: "SBIN0000001",
  // Not a real UPI handle, so scanning the sample can't pay anyone
  upiId: "yourbusiness@bank",
  customField: "Late payments are charged 2% per month.",
};

const SAMPLE_SIGNATURE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="80" viewBox="0 0 120 40">' +
    '<path fill="none" stroke="#1f2937" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" ' +
    'd="M10 30C18 8 30 2 28 12S14 36 24 31s11-15 14-14-4 12 1 11 7-10 10-9-3 9 2 8 8-9 11-7-2 7 4 6 16-9 34-10"/></svg>'
)}`;

// Short on purpose: with every feature on, the sample still fits on one A4 page
const SAMPLE_ITEMS: InvoiceItem[] = [
  {
    name: "Website",
    quantity: 1,
    price: 45000,
    gst: 18,
    total: 0,
    hsnCode: "998314",
    includes: [{ name: "Logo design" }],
  },
  {
    name: "Maintenance",
    quantity: 1,
    price: 12000,
    gst: 18,
    total: 0,
    hsnCode: "998313",
    duration: { value: 6, unit: "month" },
  },
];

/** The user's own details, with made-up ones for everything that is still empty. */
function completeSeller(own?: Seller | null): Partial<Seller> {
  const seller: Partial<Seller> = own
    ? { ...own }
    : { businessName: "Your Business Name", gstin: "27ABCDE1234F1Z5" };
  for (const key of Object.keys(SAMPLE_DETAILS) as (keyof typeof SAMPLE_DETAILS)[]) {
    seller[key] ||= SAMPLE_DETAILS[key];
  }
  seller.accountHolder ||= seller.businessName;
  // These belong together. A missing GSTIN stays missing: it decides whether GST is charged.
  if (!seller.city && !seller.state) Object.assign(seller, SAMPLE_PLACE);
  return seller;
}

/** The design with made-up texts where it has none, so that every switch shows something. */
export const sampleDesign = (design: InvoiceDesign): InvoiceDesign => ({
  ...design,
  tagline: design.tagline || "Your tagline goes here",
  website: design.website || "www.yourbusiness.com",
  socialLinks: design.socialLinks || "@yourbusiness",
  notes: design.notes || "Your footer note goes here.",
  thankYouMessage: design.thankYouMessage || "Thank you for your business!",
  signatureUrl: design.signatureUrl || SAMPLE_SIGNATURE,
});

/**
 * A made-up invoice for design previews, from the user's own seller if there is
 * one. It has a discount, notes, and a split payment with the first part paid.
 */
export function sampleInvoice(ownSeller?: Seller | null) {
  const seller = completeSeller(ownSeller);
  const currency = toCurrency(seller.currency);
  const today = new Date();
  const invoiceDate = today.toISOString().slice(0, 10);
  const buyer = {
    name: "Acme Corporation",
    address: "45 Business Park, Andheri East",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400069",
    phone: "+91 91234 56780",
    email: "billing@example.com",
  };
  const tax = resolveGst(seller, buyer);
  const items = SAMPLE_ITEMS.map((item) => {
    const priced = {
      ...item,
      price: currency === "USD" ? item.price / 100 : item.price,
      gst: tax.taxType === "none" ? 0 : item.gst,
    };
    return {
      ...priced,
      ...resolveItemPeriods(item, invoiceDate),
      total: calculateLineTotal(priced, tax),
    };
  });
  const discount = {
    discountName: "Festival offer",
    discountType: "percentage" as const,
    discountValue: 10,
  };
  const { subtotal, totalGst, grandTotal } = calculateInvoiceTotals(
    items,
    discount.discountType,
    discount.discountValue,
    tax
  );
  const status: Invoice["status"] = "partial";

  return {
    invoiceNumber: "INV/26-27/001",
    invoiceDate,
    dueDate: new Date(today.getTime() + 15 * 24 * 60 * 60 * 1000),
    seller,
    buyer,
    items,
    ...discount,
    subtotal,
    totalGst,
    grandTotal,
    currency,
    status,
    paymentPlan: HALF_AND_HALF,
    payments: [{ amount: Math.round(grandTotal * 50) / 100, date: invoiceDate }],
    taxType: tax.taxType,
    placeOfSupply: tax.placeOfSupply,
    notes: "Support is free for the first 30 days.",
    customField: seller.customField,
  };
}
