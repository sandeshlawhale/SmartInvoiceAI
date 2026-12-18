import type { ISeller } from "@/models/Seller";
import { TaxSettings, calculateLineTotal } from "@/lib/invoice-totals";
import { resolveItemPeriods } from "@/lib/service-period";
import { formatPhoneNumber } from "@/lib/utils";
import type { Duration, IncludedEntry } from "@/types";

export interface InvoiceItemInput {
  productId?: string;
  name: string;
  quantity: number;
  unit?: string;
  price: number;
  gst: number;
  hsnCode?: string;
  description?: string;
  duration?: Duration;
  startDate?: string;
  includes?: IncludedEntry[];
}

/** Normalizes items from a request and recalculates each line total and end date. */
export function prepareItems(
  items: InvoiceItemInput[] = [],
  tax: TaxSettings = {},
  invoiceDate: Date | string = new Date()
) {
  const invoiceDay = new Date(invoiceDate).toISOString().slice(0, 10);
  return items.map((item) => {
    const quantity = Number(item.quantity) || 0;
    const price = Number(item.price) || 0;
    const gst = tax.taxType === "none" ? 0 : Number(item.gst) || 0;
    return {
      productId: item.productId || undefined,
      name: (item.name || "").trim(),
      quantity,
      unit: item.unit?.trim() || undefined,
      price,
      gst,
      total: calculateLineTotal({ quantity, price, gst }, tax),
      hsnCode: item.hsnCode || undefined,
      description: item.description || undefined,
      ...resolveItemPeriods(item, invoiceDay),
    };
  });
}

/** The copy of the seller that is stored on the invoice. */
export function toSellerDetails(seller: ISeller) {
  return {
    businessName: seller.businessName,
    address: seller.address,
    city: seller.city,
    state: seller.state,
    pincode: seller.pincode,
    gstin: seller.gstin,
    phone: formatPhoneNumber(seller.phone),
    email: seller.email,
    pan: seller.pan,
    accountHolder: seller.accountHolder,
    bankName: seller.bankName,
    accountNumber: seller.accountNumber,
    ifscCode: seller.ifscCode,
    upiId: seller.upiId,
  };
}
