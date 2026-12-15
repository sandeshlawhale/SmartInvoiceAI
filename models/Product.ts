import mongoose, { Schema, Document, Model } from "mongoose";

export interface IProduct extends Document {
  userId: mongoose.Types.ObjectId;
  name: string;
  price: number;
  gst: number;
  hsnCode?: string;
  type?: "product" | "service";
  description?: string;
  unit?: string;
  category?: string;
  includes?: string[];
  createdAt: Date;
  updatedAt: Date;
}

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
    includes: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

ProductSchema.index({ userId: 1 });

const Product: Model<IProduct> =
  mongoose.models.Product || mongoose.model<IProduct>("Product", ProductSchema);

export default Product;

