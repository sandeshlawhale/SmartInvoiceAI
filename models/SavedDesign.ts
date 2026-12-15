import mongoose, { Schema, Document, Model } from "mongoose";
import type { InvoiceDesign } from "@/lib/invoice-design";

/**
 * A design as it was when invoices were saved, so they keep their look when the
 * design changes later. Never edited; invoices with the same design share one.
 */
export interface ISavedDesign extends Document {
  userId: mongoose.Types.ObjectId;
  hash: string;
  design: InvoiceDesign;
}

const SavedDesignSchema: Schema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  hash: { type: String, required: true },
  design: { type: Schema.Types.Mixed, required: true },
});

SavedDesignSchema.index({ userId: 1, hash: 1 }, { unique: true });

const SavedDesign: Model<ISavedDesign> =
  mongoose.models.SavedDesign || mongoose.model<ISavedDesign>("SavedDesign", SavedDesignSchema);

export default SavedDesign;
