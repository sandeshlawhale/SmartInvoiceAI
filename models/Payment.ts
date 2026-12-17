import mongoose, { Schema, Document, Model } from "mongoose";
import { defineModel } from "@/lib/define-model";

export type PaymentStatus = "created" | "paid" | "failed" | "refunded";

/**
 * One purchase of a paid plan. A paid payment is a pass: the plan is on from
 * startsAt to endsAt, then the account goes back to its usual plan. Nothing renews.
 */
export interface IPayment extends Document {
  userId: mongoose.Types.ObjectId;
  planId: mongoose.Types.ObjectId;
  /** The plan's name when it was bought, for the history even if the plan changes */
  planName: string;
  /** In paise, as Razorpay counts it */
  amount: number;
  currency: "INR";
  /** How long the pass lasts, fixed when it is bought */
  days: number;
  status: PaymentStatus;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  /** The version of the terms the buyer agreed to */
  termsVersion: string;
  termsAcceptedAt: Date;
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
    planName: { type: String, required: true },
    amount: { type: Number, required: true, min: 100 },
    currency: { type: String, enum: ["INR"], default: "INR" },
    days: { type: Number, required: true, min: 1 },
    status: { type: String, enum: ["created", "paid", "failed", "refunded"], default: "created" },
    razorpayOrderId: { type: String, required: true, unique: true },
    razorpayPaymentId: { type: String, unique: true, sparse: true },
    termsVersion: { type: String, required: true },
    termsAcceptedAt: { type: Date, required: true },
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
