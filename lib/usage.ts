import mongoose from "mongoose";
import { NextResponse } from "next/server";
import User from "@/models/User";
import { isAdmin } from "@/lib/admin-emails";
import { activePass, planForUser } from "@/lib/plans";
import Payment from "@/models/Payment";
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

export interface UsageWindow {
  /** Stored as the usage period: "2026-12", "2026-12+<pass id>" or "pass:<pass id>" */
  key: string;
  start: Date;
  /** When the limits are next fresh */
  end: Date;
  /** A paid pass counts from its purchase to its end; other plans by calendar month */
  kind: "pass" | "month";
}

/**
 * The stretch of time an account's limits are counted over. A pass counts
 * from the moment it was bought until it ends. Otherwise it is the calendar
 * month, but starting when a pass ended if that happened this month, so what
 * was used on the pass does not count against the plan that follows it.
 */
export async function usageWindow(userId: string, now = new Date()): Promise<UsageWindow> {
  const pass = await activePass(userId, now);
  if (pass?.startsAt && pass.endsAt) {
    return { key: `pass:${pass._id}`, start: pass.startsAt, end: pass.endsAt, kind: "pass" };
  }

  const monthStart = indiaMonthStart(0, now);
  const monthEnd = indiaMonthStart(-1, now);
  const ended = await Payment.findOne({
    userId,
    status: { $in: ["paid", "refunded"] },
    endsAt: { $gt: monthStart, $lte: now },
  })
    .sort({ endsAt: -1 })
    .select("endsAt")
    .lean();
  if (ended?.endsAt) {
    return { key: `${indiaMonthKey(now)}+${ended._id}`, start: ended.endsAt, end: monthEnd, kind: "month" };
  }
  return { key: indiaMonthKey(now), start: monthStart, end: monthEnd, kind: "month" };
}

/**
 * The counters for the account's current window. The first time a window is
 * read they start from the invoices already saved in it, so counting can
 * begin part of the way through.
 */
export async function currentUsage(userId: string): Promise<{ usage: IUsage; window: UsageWindow }> {
  const window = await usageWindow(userId);
  const period = window.key;
  const existing = await Usage.findOne({ userId, period });
  if (existing) return { usage: existing, window };

  const since = window.start;
  const owner = new mongoose.Types.ObjectId(userId);
  const [invoicesCreated, emailsSent] = await Promise.all([
    Invoice.countDocuments({ userId: owner, createdAt: { $gte: since } }),
    Invoice.countDocuments({ userId: owner, emailSentAt: { $gte: since } }),
  ]);
  try {
    const usage = await Usage.create({ userId, period, invoicesCreated, emailsSent, aiFills: 0 });
    return { usage, window };
  } catch (error) {
    // Another request made it at the same moment
    if (!isDuplicateKeyError(error)) throw error;
    return { usage: (await Usage.findOne({ userId, period }))!, window };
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
  /** "pass" when the limit runs until a paid plan ends, "month" for a calendar month */
  period: UsageWindow["kind"];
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
  const [{ usage, window }, user, plan] = await Promise.all([
    currentUsage(userId),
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
    const resetsAt = window.end;
    const noun = meter.noun;
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            limit === 0
              ? `Your ${plan.name} plan doesn't include ${noun}.`
              : window.kind === "pass"
                ? `You've used all ${limit} ${noun} in your ${plan.name} plan.`
                : `You've used all ${limit} ${noun} in your ${plan.name} plan this month.`,
          code: "LIMIT_REACHED",
          metric,
          label: meter.label,
          noun,
          used: usage[metric] ?? 0,
          limit: limit!,
          planName: plan.name,
          resetsAt,
          period: window.kind,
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
