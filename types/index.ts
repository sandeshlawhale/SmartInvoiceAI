import type { Currency } from "@/lib/currency";

export interface Customer {
  _id?: string;
  userId: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  gstin?: string;
  shippingAddress?: string;
  createdAt?: string;
  updatedAt?: string;
}

/** How long a service runs */
export interface Duration {
  value: number;
  unit: "day" | "month" | "year";
}

/** Something that comes along with a product. The dates are only set on invoices. */
export interface IncludedItem {
  name: string;
  duration?: Duration;
  /** YYYY-MM-DD */
  startDate?: string;
  endDate?: string;
}

/** Lists saved before durations were added hold plain text */
export type IncludedEntry = string | IncludedItem;

export interface Product {
  _id?: string;
  userId: string;
  name: string;
  price: number;
  currency?: Currency;
  gst: number;
  hsnCode?: string;
  type?: "product" | "service";
  description?: string;
  unit?: string;
  category?: string;
  /** Services only */
  duration?: Duration;
  includes?: IncludedEntry[];
  createdAt?: string;
  updatedAt?: string;
}

export interface InvoiceItem {
  productId?: string;
  name: string;
  quantity: number;
  unit?: string;
  price: number;
  /** Only while editing: see convertItems */
  priceBefore?: { currency: Currency; price: number; converted: number };
  gst: number;
  total: number;
  hsnCode?: string;
  description?: string;
  /** Service period; dates are YYYY-MM-DD */
  duration?: Duration;
  startDate?: string;
  endDate?: string;
  includes?: IncludedEntry[];
}

/** One part of a split payment, e.g. 50% in advance */
export interface PaymentPart {
  label: string;
  percent: number;
}

/** Money received for an invoice */
export interface Payment {
  _id?: string;
  amount: number;
  date: string | Date;
  method?: string;
}

export interface Invoice {
  _id?: string;
  userId: string;
  invoiceNumber: string;
  customerId?: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  customerAddress?: string;
  customerCity?: string;
  customerState?: string;
  customerPincode?: string;
  customerGstin?: string;
  customerShippingAddress?: string;
  sellerId?: string;
  sellerDetails?: {
    businessName: string;
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    gstin?: string;
    phone?: string;
    email?: string;
    pan?: string;
    accountHolder?: string;
    bankName?: string;
    accountNumber?: string;
    ifscCode?: string;
    upiId?: string;
  };
  taxType?: "none" | "intra" | "inter";
  placeOfSupply?: string;
  reverseCharge?: boolean;
  items: InvoiceItem[];
  subtotal: number;
  totalGst: number;
  grandTotal: number;
  invoiceDate: string | Date;
  dueDate?: string | Date;
  status: "draft" | "sent" | "partial" | "paid" | "overdue" | "cancelled";
  currency?: Currency;
  /** Rupees for one dollar, from when the currency was chosen */
  exchangeRate?: number;
  /** Empty: everything is paid at once */
  paymentPlan?: PaymentPart[];
  payments?: Payment[];
  notes?: string;
  customField?: string;
  discountName?: string;
  discountDescription?: string;
  discountType?: "flat" | "percentage";
  discountValue?: number;
  emailSent?: boolean;
  emailSentAt?: string | Date;
  emailRecipient?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CompanyProfile {
  _id?: string;
  userId: string;
  businessName: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  gstin?: string;
  phone?: string;
  email?: string;
  logo?: string;
  bankName?: string;
  accountNumber?: string;
  ifscCode?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Seller {
  _id?: string;
  userId: string;
  businessName: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  gstin?: string;
  phone?: string;
  email?: string;
  logo?: string;
  pan?: string;
  accountHolder?: string;
  upiId?: string;
  bankName?: string;
  accountNumber?: string;
  ifscCode?: string;
  /** New invoices from this seller start in it */
  currency?: Currency;
  isDefault?: boolean;
  customField?: string;
  /** Starts this business's invoice numbers, e.g. "ST" in ST/26-27/001 */
  invoicePrefix?: string;
  createdAt?: string;
  updatedAt?: string;
}


/** One page of a list, as the API returns it for ?page= */
export interface PagedList<T> {
  items: T[];
  /** Records on all pages together */
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
