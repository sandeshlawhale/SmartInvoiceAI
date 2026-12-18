import type { Invoice, Payment, PaymentPart } from "@/types";

export const PAYMENT_METHODS = ["UPI", "Bank transfer", "Cash", "Cheque", "Card", "Other"] as const;

export const HALF_AND_HALF: PaymentPart[] = [
  { label: "Advance", percent: 50 },
  { label: "On completion", percent: 50 },
];

export const MAX_PARTS = 6;
const MAX_LABEL = 40;

// Amounts are added up in paise, so nothing is lost to decimals
const toPaise = (rupees?: number) => Math.round((Number(rupees) || 0) * 100);
const toRupees = (paise: number) => paise / 100;
// Percentages with two decimals, as whole numbers
const toPoints = (percent: number) => Math.round((Number(percent) || 0) * 100);

/** What is wrong with a payment split, or null. No parts means: paid in full at once. */
export function paymentPlanError(plan: PaymentPart[]): string | null {
  if (plan.length === 0) return null;
  if (plan.length < 2) return "Split the payment into at least 2 parts";
  if (plan.length > MAX_PARTS) return `Split the payment into at most ${MAX_PARTS} parts`;
  if (plan.some((part) => toPoints(part.percent) <= 0)) return "Every payment part needs a percentage above 0";
  const total = plan.reduce((sum, part) => sum + toPoints(part.percent), 0);
  if (total !== 10000) return `The payment parts must add up to 100%. They are at ${total / 100}%`;
  return null;
}

/** A payment split from a request, tidied up. */
export function preparePaymentPlan(plan: unknown): PaymentPart[] {
  if (!Array.isArray(plan)) return [];
  return plan.map((part, index) => ({
    label: String(part?.label || "").trim().slice(0, MAX_LABEL) || `Payment ${index + 1}`,
    percent: toPoints(part?.percent) / 100,
  }));
}

export const sumPayments = (payments: Pick<Payment, "amount">[] = []) =>
  toRupees(payments.reduce((sum, payment) => sum + toPaise(payment.amount), 0));

type PaymentFields = Pick<Invoice, "grandTotal"> &
  Partial<Pick<Invoice, "status" | "paymentPlan" | "payments">>;

/**
 * What was received, what is left, and what to ask for now. A payment smaller
 * or larger than its part changes what the next request asks for. Invoices
 * marked as paid by hand count as fully paid.
 */
export function getPaymentState({ grandTotal, status, paymentPlan = [], payments = [] }: PaymentFields) {
  const total = toPaise(grandTotal);
  const received =
    status === "paid" ? total : Math.min(total, toPaise(sumPayments(payments)));

  // When the received money reached an amount, in the order it came in
  let sum = 0;
  const milestones = [...payments]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .map(({ amount, date }) => ({ sum: (sum += toPaise(amount)), date }));
  const reachedOn = (paise: number) => milestones.find((step) => step.sum >= paise)?.date;

  // Invoices that were paid at once have a single part
  const isPaid = total > 0 && received >= total;
  const plan = paymentPlan.length > 0 || !isPaid ? paymentPlan : [{ label: "Full payment", percent: 100 }];

  let points = 0;
  let before = 0;
  let current = -1;
  const parts = plan.map((part, index) => {
    points += toPoints(part.percent);
    // Up to and including this part; the last one takes what rounding left over
    const until = index === plan.length - 1 ? total : Math.round((total * points) / 10000);
    const partPaid = received >= until;
    if (!partPaid && current < 0) current = index;
    const state = partPaid ? "paid" : current === index ? "due" : "later";
    const amount = until - before;
    before = until;
    return {
      label: part.label,
      percent: part.percent,
      amount: toRupees(amount),
      until,
      state: state as "paid" | "due" | "later",
      /** Unknown when the invoice was marked as paid by hand */
      paidOn: partPaid ? reachedOn(until) : undefined,
    };
  });

  const balance = total - received;
  return {
    received: toRupees(received),
    balance: toRupees(balance),
    dueNow: toRupees(current >= 0 ? parts[current].until - received : balance),
    parts,
    /** Position of the part to pay now, or -1 */
    current,
    isPaid,
  };
}

/**
 * Keeps the status true to the recorded payments. "Paid" chosen by hand stays:
 * it means the rest was received as well.
 */
export function statusFromPayments(
  status: Invoice["status"],
  grandTotal: number,
  payments: Pick<Payment, "amount">[] = []
): Invoice["status"] {
  if (status === "cancelled") return status;
  const received = toPaise(sumPayments(payments));
  if (received === 0) return status === "partial" ? "sent" : status;
  if (received >= toPaise(grandTotal)) return "paid";
  return status === "draft" || status === "sent" ? "partial" : status;
}
