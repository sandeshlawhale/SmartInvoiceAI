import mongoose, { Schema, Document, Model } from "mongoose";

export interface IInvoiceCustomization extends Document {
  userId: mongoose.Types.ObjectId;
  logoUrl?: string;
  signatureUrl?: string;
  businessName: string;
  businessNameChosen?: boolean;
  tagline?: string;
  primaryColor: string;
  template?: string;
  paperSize?: string;
  headerLayout: string;
  footerLayout: string;
  showLogo: boolean;
  showBusinessName: boolean;
  showTagline: boolean;
  showPhone: boolean;
  showEmail: boolean;
  showWebsite: boolean;
  showAddress: boolean;
  showThankYou: boolean;
  showNotes: boolean;
  showWebsiteFooter: boolean;
  showSocialLinks: boolean;
  showPoweredBy: boolean;
  showHsn?: boolean;
  showServiceDates?: boolean;
  showPaymentDetails?: boolean;
  showTerms?: boolean;
  showSignature?: boolean;
  showUpiQr?: boolean;
  showAmountInWords?: boolean;
  thankYouMessage: string;
  notes: string;
  website?: string;
  socialLinks?: string;
  createdAt: Date;
  updatedAt: Date;
}

const InvoiceCustomizationSchema: Schema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    logoUrl: {
      type: String,
      default: "",
    },
    signatureUrl: {
      type: String,
      default: "",
    },
    businessName: {
      type: String,
      default: "", // empty: invoices show the seller's name
    },
    // Older records got the account name as businessName without the user
    // choosing it. Set once the user has saved from the Customize page.
    businessNameChosen: {
      type: Boolean,
      default: false,
    },
    tagline: {
      type: String,
      default: "",
    },
    primaryColor: {
      type: String,
      default: "#3b82f6", // Default Indigo/Blue color
    },
    // Settings without a default here get it from DEFAULT_DESIGN
    template: String,
    paperSize: String,
    showHsn: Boolean,
    showServiceDates: Boolean,
    showPaymentDetails: Boolean,
    showTerms: Boolean,
    showSignature: Boolean,
    showUpiQr: Boolean,
    showAmountInWords: Boolean,
    headerLayout: {
      type: String,
      enum: ["layout1", "layout2", "layout3"],
      default: "layout1",
    },
    footerLayout: {
      type: String,
      enum: ["layout1", "layout2", "layout3"],
      default: "layout1",
    },
    showLogo: {
      type: Boolean,
      default: true,
    },
    showBusinessName: {
      type: Boolean,
      default: true,
    },
    showTagline: {
      type: Boolean,
      default: true,
    },
    showPhone: {
      type: Boolean,
      default: true,
    },
    showEmail: {
      type: Boolean,
      default: true,
    },
    showWebsite: {
      type: Boolean,
      default: true,
    },
    showAddress: {
      type: Boolean,
      default: true,
    },
    showThankYou: {
      type: Boolean,
      default: true,
    },
    showNotes: {
      type: Boolean,
      default: true,
    },
    showWebsiteFooter: {
      type: Boolean,
      default: true,
    },
    showSocialLinks: {
      type: Boolean,
      default: true,
    },
    showPoweredBy: {
      type: Boolean,
      default: true,
    },
    thankYouMessage: {
      type: String,
      default: "Thank you for your business!",
    },
    notes: {
      type: String,
      default: "",
    },
    website: {
      type: String,
      default: "",
    },
    socialLinks: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

InvoiceCustomizationSchema.index({ userId: 1 });

const InvoiceCustomization: Model<IInvoiceCustomization> =
  mongoose.models.InvoiceCustomization ||
  mongoose.model<IInvoiceCustomization>("InvoiceCustomization", InvoiceCustomizationSchema);

export default InvoiceCustomization;
