import { toCurrency } from "@/lib/currency";
import { resolveGst } from "@/lib/gst";
import { calculateInvoiceTotals, calculateLineTotal } from "@/lib/invoice-totals";
import { resolveItemPeriods } from "@/lib/service-period";
import type { InvoiceItem, Seller } from "@/types";

const SAMPLE_SELLER: Partial<Seller> = {
  businessName: "Your Business Name",
  address: "12 MG Road",
  city: "Pune",
  state: "Maharashtra",
  pincode: "411001",
  gstin: "27ABCDE1234F1Z5",
  phone: "+91 98765 43210",
  email: "hello@yourbusiness.com",
  accountHolder: "Your Business Name",
  bankName: "State Bank of India",
  accountNumber: "00001234567",
  ifscCode: "SBIN0000001",
  upiId: "yourbusiness@upi",
  customField: "50% advance, balance on delivery.\nLate payments are charged 2% per month.",
};

const SAMPLE_ITEMS: InvoiceItem[] = [
  {
    name: "Website",
    description: "Five page company website",
    quantity: 1,
    unit: "job",
    price: 45000,
    gst: 18,
    total: 0,
    hsnCode: "998314",
    includes: [{ name: "Hosting", duration: { value: 1, unit: "year" } }, { name: "Logo design" }],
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

/** A made-up invoice for design previews, from the user's own seller if there is one. */
export function sampleInvoice(ownSeller?: Seller | null) {
  const seller = ownSeller || SAMPLE_SELLER;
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
    const taxed = { ...item, gst: tax.taxType === "none" ? 0 : item.gst };
    return {
      ...taxed,
      ...resolveItemPeriods(item, invoiceDate),
      total: calculateLineTotal(taxed, tax),
    };
  });
  const { subtotal, totalGst, grandTotal } = calculateInvoiceTotals(items, undefined, 0, tax);

  return {
    invoiceNumber: "INV/26-27/001",
    invoiceDate,
    dueDate: new Date(today.getTime() + 15 * 24 * 60 * 60 * 1000),
    seller,
    buyer,
    items,
    subtotal,
    totalGst,
    grandTotal,
    currency: toCurrency(seller.currency),
    taxType: tax.taxType,
    placeOfSupply: tax.placeOfSupply,
    customField: seller.customField,
  };
}
