import mongoose, { Schema, Document, Model } from "mongoose";
import { defineModel } from "@/lib/define-model";

/** A limit per calendar month; null means unlimited. */
export interface PlanLimits {
  invoicesPerMonth: number | null;
  emailsPerMonth: number | null;
  aiFillsPerMonth: number | null;
}

export interface IPlan extends Document {
  name: string;
  description?: string;
  /** In rupees for each billing period. 0 is a free plan. */
  price: number;
  interval: "month" | "year";
  limits: PlanLimits;
  /** Short lines for the pricing page */
  features: string[];
  /** Accounts on it may send invoice emails from their own mailbox (SMTP) */
  ownEmail: boolean;
  /** Shown on the pricing page. Off for a custom plan agreed with one customer. */
  isPublic: boolean;
  /** New accounts, and accounts without a plan, are on it. Always exactly one. */
  isDefault: boolean;
  /** Can no longer be given to anyone; accounts already on it keep it */
  archived: boolean;
  /** The account a custom plan was made for, if any */
  madeForUserId?: mongoose.Types.ObjectId;
  /** Marks the plans the app creates itself, so they are created only once */
  seedKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

const limit = { type: Number, default: null, min: 0 };

const PlanSchema = new Schema<IPlan>(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    price: { type: Number, required: true, min: 0, default: 0 },
    interval: { type: String, enum: ["month", "year"], default: "month" },
    limits: {
      invoicesPerMonth: limit,
      emailsPerMonth: limit,
      aiFillsPerMonth: limit,
    },
    features: { type: [String], default: [] },
    ownEmail: { type: Boolean, default: false },
    isPublic: { type: Boolean, default: true },
    isDefault: { type: Boolean, default: false },
    archived: { type: Boolean, default: false },
    madeForUserId: { type: Schema.Types.ObjectId, ref: "User" },
    seedKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true }
);

const Plan = defineModel<Model<IPlan>>("Plan", PlanSchema);

export default Plan;
