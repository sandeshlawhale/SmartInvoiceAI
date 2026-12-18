import mongoose, { Schema, Document, Model } from "mongoose";
import { CURRENCIES, DEFAULT_CURRENCY, type Currency } from "@/lib/currency";
import { defineModel } from "@/lib/define-model";

export interface ISeller extends Document {
  userId: mongoose.Types.ObjectId;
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
  currency?: Currency;
  isDefault?: boolean;
  customField?: string;
  /** Starts this business's invoice numbers, e.g. "ST" in ST/26-27/001 */
  invoicePrefix?: string;
  createdAt: Date;
  updatedAt: Date;
}

const SellerSchema: Schema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    businessName: {
      type: String,
      required: true,
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },
    city: {
      type: String,
      trim: true,
    },
    state: {
      type: String,
      trim: true,
    },
    pincode: {
      type: String,
      trim: true,
    },
    gstin: {
      type: String,
      trim: true,
      uppercase: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
    },
    logo: {
      type: String,
    },
    pan: {
      type: String,
      trim: true,
      uppercase: true,
    },
    accountHolder: {
      type: String,
      trim: true,
    },
    upiId: {
      type: String,
      trim: true,
    },
    bankName: {
      type: String,
      trim: true,
    },
    accountNumber: {
      type: String,
      trim: true,
    },
    ifscCode: {
      type: String,
      trim: true,
      uppercase: true,
    },
    // New invoices from this seller start in it
    currency: {
      type: String,
      enum: CURRENCIES,
      default: DEFAULT_CURRENCY,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    customField: {
      type: String,
      trim: true,
    },
    // Businesses made before prefixes have none, and keep numbering with INV
    invoicePrefix: {
      type: String,
      trim: true,
      uppercase: true,
      match: /^[A-Z0-9]{1,5}$/,
    },
  },
  {
    timestamps: true,
  }
);

SellerSchema.index({ userId: 1 });
SellerSchema.index({ userId: 1, isDefault: 1 });

const Seller = defineModel<Model<ISeller>>("Seller", SellerSchema);

export default Seller;

