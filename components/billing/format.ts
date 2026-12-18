import { formatCurrency } from "@/lib/utils";
import type { PublicPlan } from "@/lib/public-plans";

/** Whole rupees without ".00": ₹299 */
export const rupees = (amount: number) => formatCurrency(amount).replace(/\.00$/, "");

const IST = "Asia/Kolkata";

/** 16 Jan 2027 */
export const dateOnly = (date: string | Date) =>
  new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: IST });

/** 16 Jan 2027, 3:42 pm */
export const dateTime = (date: string | Date) =>
  new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: IST,
  });

const LIMIT_NOUNS = [
  { key: "invoicesPerMonth", one: "invoice", many: "invoices" },
  { key: "emailsPerMonth", one: "email", many: "emails" },
  { key: "aiFillsPerMonth", one: "AI Auto Fill", many: "AI Auto Fills" },
] as const;

/** "Unlimited invoices", "500 emails", "No AI Auto Fills"; in a sentence, "unlimited invoices" */
export function limitLines(limits: PublicPlan["limits"], inSentence = false) {
  return LIMIT_NOUNS.map(({ key, one, many }) => {
    const value = limits[key];
    if (value === null) return `${inSentence ? "unlimited" : "Unlimited"} ${many}`;
    if (value === 0) return `${inSentence ? "no" : "No"} ${many}`;
    return `${value.toLocaleString("en-IN")} ${value === 1 ? one : many}`;
  });
}

/** "a, b and c" */
export function listInWords(items: string[]) {
  return items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/**
 * A plan's feature lines without those that restate a limit ("500 emails a
 * month"): the limits are shown from the plan itself, which stays correct
 * when an admin changes a number and forgets the text.
 */
export function extraFeatures(features: string[]) {
  return features.filter(
    (feature) =>
      !(/^(unlimited|\d[\d,]*)\s/i.test(feature.trim()) && /(invoice|email|ai\b|auto fill)/i.test(feature)) &&
      !/^ai auto fills?$/i.test(feature.trim())
  );
}

/** Everything a plan gives, limits first, as short lines */
export function planLines(plan: Pick<PublicPlan, "limits" | "features">, suffix = "") {
  return [...limitLines(plan.limits).map((line) => line + suffix), ...extraFeatures(plan.features)];
}
