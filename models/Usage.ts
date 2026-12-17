import mongoose, { Schema, Document, Model } from "mongoose";
import { defineModel } from "@/lib/define-model";

/**
 * What one account used in one Indian calendar month. Counted as things
 * happen, so deleting an invoice does not give its use back.
 */
export interface IUsage extends Document {
  userId: mongoose.Types.ObjectId;
  /** "2026-12" */
  period: string;
  invoicesCreated: number;
  emailsSent: number;
  aiFills: number;
}

const UsageSchema = new Schema<IUsage>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    period: { type: String, required: true },
    invoicesCreated: { type: Number, default: 0 },
    emailsSent: { type: Number, default: 0 },
    aiFills: { type: Number, default: 0 },
  },
  { timestamps: true }
);

UsageSchema.index({ userId: 1, period: 1 }, { unique: true });

const Usage = defineModel<Model<IUsage>>("Usage", UsageSchema);

export default Usage;
