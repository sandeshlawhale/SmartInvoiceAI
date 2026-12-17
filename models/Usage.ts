import mongoose, { Schema, Document, Model } from "mongoose";
import { defineModel } from "@/lib/define-model";

/**
 * What one account used in one stretch of time: an Indian calendar month, or
 * a paid pass from purchase to end (see usageWindow). Counted as things
 * happen, so deleting an invoice does not give its use back.
 */
export interface IUsage extends Document {
  userId: mongoose.Types.ObjectId;
  /** "2026-12", "2026-12+<pass id>" after a pass ended that month, or "pass:<pass id>" */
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
