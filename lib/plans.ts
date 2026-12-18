import mongoose from "mongoose";
import { z } from "zod";
import Plan, { type IPlan } from "@/models/Plan";
import User from "@/models/User";
import Payment from "@/models/Payment";

/** The plans a new install starts with. Admins can change them afterwards. */
const STARTER_PLANS = [
  {
    seedKey: "free",
    name: "Free",
    description: "For getting started",
    price: 0,
    interval: "month",
    limits: { invoicesPerMonth: 30, emailsPerMonth: 20, aiFillsPerMonth: 20 },
    features: ["30 invoices a month", "20 emails a month", "AI Auto Fill"],
    ownEmail: false,
    isPublic: true,
    isDefault: true,
  },
  {
    seedKey: "pro",
    name: "Pro",
    description: "For businesses that invoice every day",
    price: 299,
    interval: "month",
    limits: { invoicesPerMonth: null, emailsPerMonth: 300, aiFillsPerMonth: 300 },
    features: ["Unlimited invoices", "300 emails a month", "Send from your own email", "Priority support"],
    ownEmail: true,
    isPublic: true,
    isDefault: false,
  },
] as const;

/** Creates the starter plans when there are no plans yet. Safe to call often. */
export async function ensurePlans() {
  if (await Plan.exists({})) return;
  // Upserts, so two requests at once cannot create them twice
  await Promise.all(
    STARTER_PLANS.map((plan) =>
      Plan.updateOne({ seedKey: plan.seedKey }, { $setOnInsert: plan }, { upsert: true })
    )
  );
}

export async function defaultPlan() {
  await ensurePlans();
  const plan = await Plan.findOne({ isDefault: true });
  if (!plan) throw new Error("No default plan");
  return plan;
}

/** The pass the account has paid for and is inside of now, if any. */
export function activePass(userId: string | mongoose.Types.ObjectId, now = new Date()) {
  return Payment.findOne({
    userId,
    status: "paid",
    startsAt: { $lte: now },
    endsAt: { $gt: now },
  }).sort({ startsAt: 1 });
}

export type PlanSource = "pass" | "assigned" | "default";

/**
 * The plan an account is on, and why: a pass it paid for while that lasts,
 * else the plan an admin gave it, else the default plan.
 */
export async function accountPlan(userId: string | mongoose.Types.ObjectId) {
  const [pass, user] = await Promise.all([
    activePass(userId),
    User.findById(userId).select("planId").lean(),
  ]);
  if (pass) {
    const plan = await Plan.findById(pass.planId);
    if (plan) return { plan, source: "pass" as PlanSource, pass };
  }
  const assigned = user?.planId ? await Plan.findById(user.planId) : null;
  if (assigned && !assigned.isDefault) return { plan: assigned, source: "assigned" as PlanSource, pass: null };
  return { plan: assigned ?? (await defaultPlan()), source: "default" as PlanSource, pass: null };
}

export async function planForUser(userId: string | mongoose.Types.ObjectId) {
  return (await accountPlan(userId)).plan;
}

/** How long one purchase of a plan lasts. Fixed lengths, so nobody has to count months. */
export function passDays(plan: Pick<IPlan, "interval">) {
  return plan.interval === "year" ? 365 : 31;
}

/** The plan of each account with a pass running now, by account id */
export async function activePassPlans(userIds?: mongoose.Types.ObjectId[]) {
  const now = new Date();
  const passes = await Payment.find({
    status: "paid",
    startsAt: { $lte: now },
    endsAt: { $gt: now },
    ...(userIds && { userId: { $in: userIds } }),
  })
    .select("userId planId endsAt")
    .lean();
  return new Map(passes.map((pass) => [String(pass.userId), { planId: String(pass.planId), endsAt: pass.endsAt! }]));
}

/**
 * Accounts on each plan, by plan id: a pass running now counts for its plan,
 * else the account's own plan, else the default one.
 */
export async function usersPerPlan(defaultPlanId: string) {
  const passes = await activePassPlans();
  const onPass = [...passes.keys()].map((id) => new mongoose.Types.ObjectId(id));
  const rows: { _id: mongoose.Types.ObjectId | null; count: number }[] = await User.aggregate([
    { $match: { _id: { $nin: onPass } } },
    { $group: { _id: { $ifNull: ["$planId", null] }, count: { $sum: 1 } } },
  ]);
  const counts = new Map<string, number>();
  const add = (id: string, n: number) => counts.set(id, (counts.get(id) ?? 0) + n);
  for (const row of rows) add(row._id ? String(row._id) : defaultPlanId, row.count);
  for (const pass of passes.values()) add(pass.planId, 1);
  return counts;
}

export function isPaid(plan: Pick<IPlan, "price">) {
  return plan.price > 0;
}

/** Price for one month, so monthly and yearly plans can be added up. */
export function monthlyPrice(plan: Pick<IPlan, "price" | "interval">) {
  return plan.interval === "year" ? plan.price / 12 : plan.price;
}

const limitField = z
  .union([z.number().int().min(0), z.null()])
  .optional()
  .transform((value) => value ?? null);

/** What an admin may set on a plan. */
export const planInput = z.object({
  name: z.string().trim().min(1, "Name is required").max(60),
  description: z.string().trim().max(200).optional().default(""),
  price: z.number().min(0, "Price cannot be negative").max(10_000_000),
  interval: z.enum(["month", "year"]).default("month"),
  limits: z.object({
    invoicesPerMonth: limitField,
    emailsPerMonth: limitField,
    aiFillsPerMonth: limitField,
  }),
  features: z.array(z.string().trim().min(1).max(80)).max(12).default([]),
  isPublic: z.boolean().default(true),
  ownEmail: z.boolean().default(false),
});

export type PlanInput = z.infer<typeof planInput>;

/** The first problem in a zod error, as one sentence for the admin. */
export function inputError(error: z.ZodError) {
  const issue = error.issues[0];
  return issue ? `${issue.path.join(" ") || "Input"}: ${issue.message}` : "Invalid input";
}
