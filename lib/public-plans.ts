import { ensurePlans, passDays } from "@/lib/plans";
import Plan, { type IPlan } from "@/models/Plan";

/** What the pricing section and the billing page show of a plan. */
export function publicPlan(plan: IPlan) {
  return {
    _id: String(plan._id),
    name: plan.name,
    description: plan.description ?? "",
    price: plan.price,
    days: passDays(plan),
    limits: plan.limits,
    features: plan.features,
    isDefault: plan.isDefault,
  };
}

export type PublicPlan = ReturnType<typeof publicPlan>;

/** The plans anyone can see: the free default plan first, then paid plans by price. */
export async function listPublicPlans() {
  await ensurePlans();
  const plans = await Plan.find({ archived: false, $or: [{ isPublic: true }, { isDefault: true }] }).sort({ price: 1 });
  return plans
    .sort((a, b) => Number(b.isDefault) - Number(a.isDefault) || a.price - b.price)
    .map(publicPlan);
}
