import mongoose from "mongoose";
import Invoice from "@/models/Invoice";
import Usage, { type IUsage } from "@/models/Usage";
import { indiaMonthKey, indiaMonthStart } from "@/lib/india-time";
import { isDuplicateKeyError } from "@/lib/invoice-number";

export type UsageMetric = "invoicesCreated" | "emailsSent" | "aiFills";

/** Each counter, the plan limit it is measured against, and its name. */
export const METRICS = [
  { key: "invoicesCreated", limit: "invoicesPerMonth", label: "Invoices" },
  { key: "emailsSent", limit: "emailsPerMonth", label: "Emails sent" },
  { key: "aiFills", limit: "aiFillsPerMonth", label: "AI Auto Fill" },
] as const;

/**
 * This month's counters for an account. The first time a month is read they
 * start from the invoices already saved in it, so counting can begin mid-month.
 * Returns whether the record was just made.
 */
export async function monthUsage(userId: string): Promise<{ usage: IUsage; created: boolean }> {
  const period = indiaMonthKey();
  const existing = await Usage.findOne({ userId, period });
  if (existing) return { usage: existing, created: false };

  const since = indiaMonthStart(0);
  const owner = new mongoose.Types.ObjectId(userId);
  const [invoicesCreated, emailsSent] = await Promise.all([
    Invoice.countDocuments({ userId: owner, createdAt: { $gte: since } }),
    Invoice.countDocuments({ userId: owner, emailSentAt: { $gte: since } }),
  ]);
  try {
    const usage = await Usage.create({ userId, period, invoicesCreated, emailsSent, aiFills: 0 });
    return { usage, created: true };
  } catch (error) {
    // Another request made it at the same moment
    if (!isDuplicateKeyError(error)) throw error;
    return { usage: (await Usage.findOne({ userId, period }))!, created: false };
  }
}

/**
 * Counts one use, after it happened. Never throws: a counter must not make
 * a saved invoice or a sent email look failed.
 */
export async function recordUsage(userId: string, metric: UsageMetric) {
  try {
    const { usage, created } = await monthUsage(userId);
    // A new record already counted the invoice or email it was started from
    if (created && metric !== "aiFills") return;
    await Usage.updateOne({ _id: usage._id }, { $inc: { [metric]: 1 } });
  } catch (error) {
    console.error(`Could not count ${metric}:`, error);
  }
}
