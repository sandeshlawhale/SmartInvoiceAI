import mongoose, { Schema, Document, Model } from "mongoose";
import { CURRENCIES, DEFAULT_CURRENCY, type Currency } from "@/lib/currency";
import { defineModel } from "@/lib/define-model";
import { DurationSchema } from "@/models/Product";
import { PAYMENT_METHODS } from "@/lib/payments";
import type { Duration, IncludedEntry, Payment, PaymentPart } from "@/types";

export interface IInvoiceItem {
  productId?: mongoose.Types.ObjectId;
  name: string;
  quantity: number;
  unit?: string;
  price: number;
  gst: number;
  total: number;
  hsnCode?: string;
  description?: string;
  duration?: Duration;
  startDate?: string;
  endDate?: string;
  includes?: IncludedEntry[];
}

export interface IInvoice extends Document {
  userId: mongoose.Types.ObjectId;
  invoiceNumber: string;
  customerId?: mongoose.Types.ObjectId;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  customerAddress?: string;
  customerCity?: string;
  customerState?: string;
  customerPincode?: string;
  customerGstin?: string;
  customerShippingAddress?: string;
  sellerId?: mongoose.Types.ObjectId;
  /** The SavedDesign this invoice looks like; older invoices have none */
  designId?: mongoose.Types.ObjectId;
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
  items: IInvoiceItem[];
  subtotal: number;
  totalGst: number;
  grandTotal: number;
  invoiceDate: Date;
  dueDate?: Date;
  status: "draft" | "sent" | "partial" | "paid" | "overdue" | "cancelled";
  currency?: Currency;
  exchangeRate?: number;
  paymentPlan: PaymentPart[];
  payments: Payment[];
  notes?: string;
  customField?: string;
  discountName?: string;
  discountDescription?: string;
  discountType?: "flat" | "percentage";
  discountValue?: number;
  emailSent?: boolean;
  emailSentAt?: Date;
  emailRecipient?: string;
  createdAt: Date;
  updatedAt: Date;
}

const InvoiceItemSchema: Schema = new Schema(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
    },
    name: {
      type: String,
      required: true,
    },
    unit: {
      type: String,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    gst: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    total: {
      type: Number,
      required: true,
      min: 0,
    },
    hsnCode: {
      type: String,
    },
    description: {
      type: String,
    },
    // Service period, as YYYY-MM-DD days
    duration: {
      type: DurationSchema,
    },
    startDate: {
      type: String,
    },
    endDate: {
      type: String,
    },
    // Plain text, or { name, duration, startDate, endDate }
    includes: {
      type: [Schema.Types.Mixed],
      default: undefined,
    },
  },
  { _id: false }
);

const PaymentPartSchema: Schema = new Schema(
  {
    label: { type: String, required: true },
    percent: { type: Number, required: true, min: 0, max: 100 },
  },
  { _id: false }
);

const PaymentSchema: Schema = new Schema({
  amount: { type: Number, required: true, min: 0.01 },
  date: { type: Date, required: true },
  method: { type: String, enum: PAYMENT_METHODS },
});

const InvoiceSchema: Schema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    invoiceNumber: {
      type: String,
      required: true,
    },
    customerId: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
    },
    customerName: {
      type: String,
      required: true,
    },
    customerEmail: {
      type: String,
    },
    customerPhone: {
      type: String,
    },
    customerAddress: {
      type: String,
    },
    customerCity: {
      type: String,
    },
    customerState: {
      type: String,
    },
    customerPincode: {
      type: String,
    },
    sellerId: {
      type: Schema.Types.ObjectId,
      ref: "Seller",
    },
    designId: {
      type: Schema.Types.ObjectId,
      ref: "SavedDesign",
    },
    sellerDetails: {
      businessName: String,
      address: String,
      city: String,
      state: String,
      pincode: String,
      gstin: String,
      phone: String,
      email: String,
      pan: String,
      accountHolder: String,
      bankName: String,
      accountNumber: String,
      ifscCode: String,
      upiId: String,
    },
    customerShippingAddress: {
      type: String,
    },
    customerGstin: {
      type: String,
    },
    // Not set on invoices made before the CGST/SGST/IGST split was added
    taxType: {
      type: String,
      enum: ["none", "intra", "inter"],
    },
    // GST state code, e.g. "27"
    placeOfSupply: {
      type: String,
    },
    reverseCharge: {
      type: Boolean,
    },
    items: {
      type: [InvoiceItemSchema],
      required: true,
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    totalGst: {
      type: Number,
      required: true,
      min: 0,
    },
    grandTotal: {
      type: Number,
      required: true,
      min: 0,
    },
    invoiceDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    dueDate: {
      type: Date,
    },
    status: {
      type: String,
      enum: ["draft", "sent", "partial", "paid", "overdue", "cancelled"],
      default: "draft",
    },
    currency: {
      type: String,
      enum: CURRENCIES,
      default: DEFAULT_CURRENCY,
    },
    // Rupees for one dollar, from when the currency was chosen
    exchangeRate: {
      type: Number,
      min: 0,
    },
    // Empty when everything is paid at once
    paymentPlan: {
      type: [PaymentPartSchema],
      default: [],
    },
    payments: {
      type: [PaymentSchema],
      default: [],
    },
    notes: {
      type: String,
    },
    customField: {
      type: String,
    },
    discountName: {
      type: String,
    },
    discountDescription: {
      type: String,
    },
    discountType: {
      type: String,
      enum: ["flat", "percentage"],
    },
    discountValue: {
      type: Number,
      min: 0,
    },
    emailSent: {
      type: Boolean,
      default: false,
    },
    emailSentAt: {
      type: Date,
    },
    emailRecipient: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

// Each seller (GSTIN) has its own number series
InvoiceSchema.index({ userId: 1, sellerId: 1, invoiceNumber: 1 }, { unique: true });
InvoiceSchema.index({ userId: 1, invoiceDate: -1 });

const Invoice = defineModel<Model<IInvoice>>("Invoice", InvoiceSchema);

export default Invoice;

