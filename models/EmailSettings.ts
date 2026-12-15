import mongoose, { Schema, Document, Model } from "mongoose";

export interface IEmailSettings extends Document {
  userId: mongoose.Types.ObjectId;
  emailSubject: string;
  emailBody: string;
  reviewLink?: string;
  emailSignature?: string;
  createdAt: Date;
  updatedAt: Date;
}

const EmailSettingsSchema: Schema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    emailSubject: {
      type: String,
      required: true,
      default: "Invoice {{invoiceNumber}} from {{businessName}}",
    },
    emailBody: {
      type: String,
      required: true,
      default: `Hi {{customerName}},

I hope you're doing well.

Thank you for choosing to work with me. It was a pleasure working on your project.

Your invoice is attached to this email for your reference.

If you need any future updates, a new website, AI automation, dashboard, or any software solution, I'd be happy to work with you again.

If you're satisfied with my work, I'd really appreciate your feedback. You can leave a review here:

{{reviewLink}}

If you have any questions regarding this invoice, simply reply to this email.

Looking forward to working with you again.

Best regards,

{{businessName}}`,
    },
    reviewLink: {
      type: String,
      default: "",
    },
    emailSignature: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

EmailSettingsSchema.index({ userId: 1 });

const EmailSettings: Model<IEmailSettings> =
  mongoose.models.EmailSettings ||
  mongoose.model<IEmailSettings>("EmailSettings", EmailSettingsSchema);

export default EmailSettings;
