import { formatCurrency } from "@/lib/utils";

export interface AdminPlan {
  _id: string;
  name: string;
  description?: string;
  price: number;
  interval: "month" | "year";
  limits: {
    invoicesPerMonth: number | null;
    emailsPerMonth: number | null;
    aiFillsPerMonth: number | null;
  };
  features: string[];
  isPublic: boolean;
  ownEmail: boolean;
  isDefault: boolean;
  archived: boolean;
  /** Accounts on the plan */
  users: number;
  madeFor: { _id: string; name: string; email: string } | null;
}

export const LIMITS = [
  { key: "invoicesPerMonth", label: "Invoices a month" },
  { key: "emailsPerMonth", label: "Emails a month" },
  { key: "aiFillsPerMonth", label: "AI fills a month" },
] as const;

export function formatLimit(value: number | null) {
  return value === null ? "Unlimited" : value.toLocaleString("en-IN");
}

export function formatPrice(plan: Pick<AdminPlan, "price" | "interval">) {
  return plan.price === 0
    ? "Free"
    : // Whole rupees without ".00"
      `${formatCurrency(plan.price).replace(/\.00$/, "")} / ${plan.interval === "year" ? "year" : "month"}`;
}
