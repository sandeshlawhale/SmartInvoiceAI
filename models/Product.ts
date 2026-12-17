import mongoose, { Schema, Document, Model } from "mongoose";
import { CURRENCIES, DEFAULT_CURRENCY, type Currency } from "@/lib/currency";
import { defineModel } from "@/lib/define-model";
import type { Duration, IncludedEntry } from "@/types";

export interface IProduct extends Document {
  userId: mongoose.Types.ObjectId;
  name: string;
  price: number;
  currency?: Currency;
  gst: number;
  hsnCode?: string;
  type?: "product" | "service";
  description?: string;
  unit?: string;
  category?: string;
  duration?: Duration;
  includes?: IncludedEntry[];
  createdAt: Date;
  updatedAt: Date;
}

export const DurationSchema: Schema = new Schema(
  {
    value: { type: Number, required: true, min: 1 },
    unit: { type: String, enum: ["day", "month", "year"], required: true },
  },
  { _id: false }
);

const ProductSchema: Schema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    // What the price is in
    currency: {
      type: String,
      enum: CURRENCIES,
      default: DEFAULT_CURRENCY,
    },
    gst: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
      default: 0,
    },
    hsnCode: {
      type: String,
      trim: true,
    },
    type: {
      type: String,
      enum: ["product", "service"],
      default: "product",
    },
    description: {
      type: String,
      trim: true,
    },
    unit: {
      type: String,
      trim: true,
    },
    category: {
      type: String,
      trim: true,
    },
    duration: {
      type: DurationSchema,
    },
    // Plain text, or { name, duration }
    includes: {
      type: [Schema.Types.Mixed],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// For the product list, newest first
ProductSchema.index({ userId: 1, createdAt: -1, _id: -1 });

const Product = defineModel<Model<IProduct>>("Product", ProductSchema);

export default Product;

