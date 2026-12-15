import mongoose, { Schema, Document, Model } from "mongoose";
import type { InvoiceDesign } from "@/lib/invoice-design";

/** The design of one seller. Sellers without it use the shared InvoiceCustomization. */
export interface ISellerDesign extends Document {
  userId: mongoose.Types.ObjectId;
  sellerId: mongoose.Types.ObjectId;
  design: InvoiceDesign;
}

const SellerDesignSchema: Schema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    sellerId: { type: Schema.Types.ObjectId, ref: "Seller", required: true },
    design: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

SellerDesignSchema.index({ userId: 1, sellerId: 1 }, { unique: true });

const SellerDesign: Model<ISellerDesign> =
  mongoose.models.SellerDesign || mongoose.model<ISellerDesign>("SellerDesign", SellerDesignSchema);

export default SellerDesign;
