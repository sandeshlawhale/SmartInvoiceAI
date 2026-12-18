import mongoose, { Schema, Document, Model } from "mongoose";
import { defineModel } from "@/lib/define-model";

/**
 * A user's own mailbox, used to send their invoice emails when their plan
 * allows it. The password is stored locked (lib/secret-box) and never leaves
 * the server.
 */
export interface ISenderEmail extends Document {
  userId: mongoose.Types.ObjectId;
  /** Which preset they picked, e.g. "gmail", or "other" */
  provider: string;
  host: string;
  port: number;
  /** TLS from the start (port 465); otherwise upgraded with STARTTLS */
  secure: boolean;
  username: string;
  passwordLocked: string;
  /** The address emails are sent from */
  fromEmail: string;
  /** When a test email last went out, or a real one */
  verifiedAt?: Date;
  /** Why the last send failed, shown to the user; empty when it works */
  lastError?: string;
  createdAt: Date;
  updatedAt: Date;
}

const SenderEmailSchema = new Schema<ISenderEmail>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    provider: { type: String, default: "other" },
    host: { type: String, required: true, trim: true, lowercase: true },
    port: { type: Number, required: true },
    secure: { type: Boolean, default: true },
    username: { type: String, required: true, trim: true },
    passwordLocked: { type: String, required: true },
    fromEmail: { type: String, required: true, trim: true, lowercase: true },
    verifiedAt: { type: Date },
    lastError: { type: String, default: "" },
  },
  { timestamps: true }
);

const SenderEmail = defineModel<Model<ISenderEmail>>("SenderEmail", SenderEmailSchema);

export default SenderEmail;
