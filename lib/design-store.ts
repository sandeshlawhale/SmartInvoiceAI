import { createHash } from "crypto";
import { isValidObjectId } from "mongoose";
import { DEFAULT_DESIGN, type InvoiceDesign, completeDesign } from "@/lib/invoice-design";
import { isDuplicateKeyError } from "@/lib/invoice-number";
import Invoice, { type IInvoice } from "@/models/Invoice";
import InvoiceCustomization from "@/models/InvoiceCustomization";
import SavedDesign from "@/models/SavedDesign";
import SellerDesign from "@/models/SellerDesign";

interface DesignOwner {
  id: string;
  name?: string | null;
}

/** The design used by every seller without one of its own. */
export async function getSharedDesign(user: DesignOwner): Promise<InvoiceDesign> {
  const saved = await InvoiceCustomization.findOne({ userId: user.id }).lean();
  const design = completeDesign(saved);
  // Older records got the account name without the user choosing it: drop it,
  // so the seller's name is used
  if (!saved?.businessNameChosen && [user.name, "Smart Invoice AI"].includes(design.businessName)) {
    design.businessName = "";
  }
  return design;
}

/** The design new invoices of this seller get. */
export async function getSellerDesign(user: DesignOwner, sellerId?: unknown) {
  if (sellerId && isValidObjectId(sellerId)) {
    const own = await SellerDesign.findOne({ userId: user.id, sellerId }).lean();
    if (own) return completeDesign(own.design);
  }
  return getSharedDesign(user);
}

async function saveCopy(userId: string, design: InvoiceDesign) {
  // Always the same key order, so equal designs get the same hash
  const keys = Object.keys(DEFAULT_DESIGN) as (keyof InvoiceDesign)[];
  const hash = createHash("sha256")
    .update(JSON.stringify(keys.map((key) => [key, design[key]])))
    .digest("hex");
  const existing = await SavedDesign.findOne({ userId, hash }).select("_id").lean();
  if (existing) return existing._id;
  try {
    return (await SavedDesign.create({ userId, hash, design }))._id;
  } catch (error) {
    // Another invoice saved the same design at the same moment
    if (!isDuplicateKeyError(error)) throw error;
    return (await SavedDesign.findOne({ userId, hash }).select("_id").lean())!._id;
  }
}

/** Keeps a copy of the seller's current design, for an invoice to refer to. */
export async function keepCurrentDesign(user: DesignOwner, sellerId?: unknown) {
  return saveCopy(user.id, await getSellerDesign(user, sellerId));
}

/** Invoices from before designs were kept: the shared design, without newer additions. */
const asBefore = (design: InvoiceDesign): InvoiceDesign => ({
  ...design,
  template: "classic",
  paperSize: "a5",
  showUpiQr: false,
  showAmountInWords: false,
});

/** The design an existing invoice was saved with. */
export async function getInvoiceDesign(user: DesignOwner, invoice: Pick<IInvoice, "designId">) {
  const saved =
    invoice.designId && (await SavedDesign.findOne({ _id: invoice.designId, userId: user.id }).lean());
  return saved ? completeDesign(saved.design) : asBefore(await getSharedDesign(user));
}

/** Call before the shared design changes: older invoices then keep how they look now. */
export async function keepDesignOfOlderInvoices(user: DesignOwner) {
  const older = { userId: user.id, designId: { $exists: false } };
  if (!(await Invoice.exists(older))) return;
  const designId = await saveCopy(user.id, asBefore(await getSharedDesign(user)));
  await Invoice.updateMany(older, { $set: { designId } }, { timestamps: false });
}
