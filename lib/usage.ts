import mongoose from "mongoose";
import { NextResponse } from "next/server";
import User from "@/models/User";
import { isAdmin } from "@/lib/admin-emails";
import { planForUser } from "@/lib/plans";
import Invoice from "@/models/Invoice";
import Usage, { type IUsage } from "@/models/Usage";
import { indiaMonthKey, indiaMonthStart } from "@/lib/india-time";
import { isDuplicateKeyError } from "@/lib/invoice-number";

export type UsageMetric = "invoicesCreated" | "emailsSent" | "aiFills";

/** Each counter, the plan limit it is measured against, and its name. */
export const METRICS = [
  { key: "invoicesCreated", limit: "invoicesPerMonth", label: "Invoices", noun: "invoices" },
  { key: "emailsSent", limit: "emailsPerMonth", label: "Emails sent", noun: "emails" },
  { key: "aiFills", limit: "aiFillsPerMonth", label: "AI Auto Fill", noun: "AI Auto Fills" },
] as const;

/**
 * This month's counters for an account. The first time a month is read they
 * start from the invoices already saved in it, so counting can begin mid-month.
 */
export async function monthUsage(userId: string): Promise<{ usage: IUsage }> {
  const period = indiaMonthKey();
  const existing = await Usage.findOne({ userId, period });
  if (existing) return { usage: existing };

  const since = indiaMonthStart(0);
  const owner = new mongoose.Types.ObjectId(userId);
  const [invoicesCreated, emailsSent] = await Promise.all([
    Invoice.countDocuments({ userId: owner, createdAt: { $gte: since } }),
    Invoice.countDocuments({ userId: owner, emailSentAt: { $gte: since } }),
  ]);
  try {
    const usage = await Usage.create({ userId, period, invoicesCreated, emailsSent, aiFills: 0 });
    return { usage };
  } catch (error) {
    // Another request made it at the same moment
    if (!isDuplicateKeyError(error)) throw error;
    return { usage: (await Usage.findOne({ userId, period }))! };
  }
}

export interface LimitReached {
  error: string;
  code: "LIMIT_REACHED";
  metric: UsageMetric;
  label: string;
  /** For sentences: "invoices", "emails" */
  noun: string;
  used: number;
  limit: number;
  planName: string;
  resetsAt: Date;
}

export type Reservation =
  | { ok: true; release: () => Promise<void> }
  | { ok: false; response: NextResponse<LimitReached> };

/**
 * Takes one use before the action, if the plan allows it. Checking and
 * counting are one database step, so two requests at once cannot both pass
 * the last free use. Call release() if the action then fails, so a failure
 * does not use up the month. Admins have no limits but are still counted.
 */
export async function reserveUsage(userId: string, metric: UsageMetric): Promise<Reservation> {
  const [{ usage }, user, plan] = await Promise.all([
    monthUsage(userId),
    User.findById(userId).select("email emailVerified").lean(),
    planForUser(userId),
  ]);
  const meter = METRICS.find((m) => m.key === metric)!;
  const limit = user && isAdmin({ email: user.email, verified: user.emailVerified })
    ? null
    : plan.limits[meter.limit];

  const counted = await Usage.findOneAndUpdate(
    limit === null ? { _id: usage._id } : { _id: usage._id, [metric]: { $lt: limit } },
    { $inc: { [metric]: 1 } },
    { new: true }
  );

  if (!counted) {
    const resetsAt = indiaMonthStart(-1);
    const noun = meter.noun;
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            limit === 0
              ? `Your ${plan.name} plan doesn't include ${noun}.`
              : `You've used all ${limit} ${noun} in your ${plan.name} plan this month.`,
          code: "LIMIT_REACHED",
          metric,
          label: meter.label,
          noun,
          used: usage[metric] ?? 0,
          limit: limit!,
          planName: plan.name,
          resetsAt,
        },
        // 402 Payment Required: an upgrade would let it through
        { status: 402 }
      ),
    };
  }

  let released = false;
  return {
    ok: true,
    release: async () => {
      if (released) return;
      released = true;
      try {
        await Usage.updateOne({ _id: usage._id }, { $inc: { [metric]: -1 } });
      } catch (error) {
        console.error(`Could not give back ${metric}:`, error);
      }
    },
  };
}
