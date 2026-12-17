import mongoose from "mongoose";
import { z } from "zod";
import Plan, { type IPlan } from "@/models/Plan";
import User from "@/models/User";

/** The plans a new install starts with. Admins can change them afterwards. */
const STARTER_PLANS = [
  {
    seedKey: "free",
    name: "Free",
    description: "For getting started",
    price: 0,
    interval: "month",
    limits: { invoicesPerMonth: 30, emailsPerMonth: 30, aiFillsPerMonth: 20 },
    features: ["30 invoices a month", "30 emails a month", "AI Auto Fill"],
    isPublic: true,
    isDefault: true,
  },
  {
    seedKey: "pro",
    name: "Pro",
    description: "For businesses that invoice every day",
    price: 299,
    interval: "month",
    limits: { invoicesPerMonth: null, emailsPerMonth: 500, aiFillsPerMonth: 300 },
    features: ["Unlimited invoices", "500 emails a month", "Priority support"],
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

/** The plan an account is on: the one given to it, or else the default plan. */
export async function planForUser(userId: string | mongoose.Types.ObjectId) {
  const user = await User.findById(userId).select("planId").lean();
  const plan = user?.planId ? await Plan.findById(user.planId) : null;
  return plan ?? defaultPlan();
}

/** Accounts on each plan, by plan id. Accounts without a plan count for the default one. */
export async function usersPerPlan(defaultPlanId: string) {
  const rows: { _id: mongoose.Types.ObjectId | null; count: number }[] = await User.aggregate([
    { $group: { _id: { $ifNull: ["$planId", null] }, count: { $sum: 1 } } },
  ]);
  const counts = new Map<string, number>();
  for (const row of rows) {
    const id = row._id ? String(row._id) : defaultPlanId;
    counts.set(id, (counts.get(id) ?? 0) + row.count);
  }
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
});

export type PlanInput = z.infer<typeof planInput>;

/** The first problem in a zod error, as one sentence for the admin. */
export function inputError(error: z.ZodError) {
  const issue = error.issues[0];
  return issue ? `${issue.path.join(" ") || "Input"}: ${issue.message}` : "Invalid input";
}
