import mongoose, { Schema, Document, Model } from "mongoose";
import { defineModel } from "@/lib/define-model";

export type PaymentStatus = "created" | "paid" | "failed" | "refunded";

/**
 * One pass on a paid plan: bought through Razorpay, or given by an admin
 * (paid to us some other way). A paid pass has the plan on from startsAt to
 * endsAt, then the account goes back to its usual plan. Nothing renews.
 */
export interface IPayment extends Document {
  userId: mongoose.Types.ObjectId;
  planId: mongoose.Types.ObjectId;
  /** razorpay: bought in the app; admin: given from the admin pages */
  source: "razorpay" | "admin";
  /** The plan's name when it was bought, for the history even if the plan changes */
  planName: string;
  /** In paise, as Razorpay counts it */
  amount: number;
  currency: "INR";
  /** How long the pass lasts, fixed when it is bought */
  days: number;
  status: PaymentStatus;
  /** Only for Razorpay purchases */
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  /** The version of the terms the buyer agreed to, for purchases in the app */
  termsVersion?: string;
  termsAcceptedAt?: Date;
  paidAt?: Date;
  startsAt?: Date;
  endsAt?: Date;
  refundedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentSchema = new Schema<IPayment>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    planId: { type: Schema.Types.ObjectId, ref: "Plan", required: true },
    source: { type: String, enum: ["razorpay", "admin"], default: "razorpay" },
    planName: { type: String, required: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, enum: ["INR"], default: "INR" },
    days: { type: Number, required: true, min: 1 },
    status: { type: String, enum: ["created", "paid", "failed", "refunded"], default: "created" },
    razorpayOrderId: { type: String, unique: true, sparse: true },
    razorpayPaymentId: { type: String, unique: true, sparse: true },
    termsVersion: String,
    termsAcceptedAt: Date,
    paidAt: Date,
    startsAt: Date,
    endsAt: Date,
    refundedAt: Date,
  },
  { timestamps: true }
);

// The account's passes, newest first
PaymentSchema.index({ userId: 1, status: 1, endsAt: -1 });

const Payment = defineModel<Model<IPayment>>("Payment", PaymentSchema);

export default Payment;
