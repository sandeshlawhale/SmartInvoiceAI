import mongoose from "mongoose";
import Payment, { type IPayment } from "@/models/Payment";
import Plan, { type IPlan } from "@/models/Plan";
import User from "@/models/User";
import { isPaid, passDays } from "@/lib/plans";
import { capturePayment, fetchPayment } from "@/lib/razorpay";

const DAY_MS = 24 * 60 * 60 * 1000;

export class PaymentProblem extends Error {}

let indexesChecked: Promise<void> | null = null;

/**
 * The first payments were saved when every payment had a Razorpay order, so
 * the order index may still require one. Passes given by an admin have none:
 * such an index is rebuilt to allow that, once per server start.
 */
export function ensurePaymentIndexes() {
  indexesChecked ??= (async () => {
    const indexes = await Payment.collection.indexes().catch(() => []);
    const strict = indexes.filter(
      (index) => index.unique && !index.sparse && (index.key.razorpayOrderId || index.key.razorpayPaymentId)
    );
    for (const index of strict) await Payment.collection.dropIndex(index.name!);
    if (strict.length > 0) await Payment.syncIndexes();
  })().catch((error) => {
    indexesChecked = null;
    throw error;
  });
  return indexesChecked;
}

/**
 * Turns on the pass a payment bought, once. Both the checkout window and the
 * webhook call it, often at the same moment: only one of them changes the
 * payment, and the other gets the result.
 *
 * Razorpay is asked for the payment itself, so nothing the browser sends is
 * trusted beyond the ids. A payment that is only authorized is captured first.
 */
export async function activatePayment(orderId: string, paymentId: string): Promise<IPayment> {
  const payment = await Payment.findOne({ razorpayOrderId: orderId });
  if (!payment) throw new PaymentProblem("No purchase was started with this order.");
  if (payment.status === "paid" || payment.status === "refunded") return payment;

  let remote = await fetchPayment(paymentId);
  if (remote.order_id !== orderId) throw new PaymentProblem("This payment belongs to another order.");
  if (remote.amount !== payment.amount || remote.currency !== payment.currency) {
    throw new PaymentProblem("The amount paid does not match the price.");
  }
  if (remote.status === "authorized") remote = await capturePayment(paymentId, payment.amount);
  if (remote.status !== "captured") throw new PaymentProblem(`The payment is ${remote.status}, not complete.`);

  // Normally it starts now. If a second payment went through while a pass was
  // still on (two tabs at once), it starts when that one ends, so nothing is lost.
  const now = new Date();
  const latest = await Payment.findOne({ userId: payment.userId, status: "paid", endsAt: { $gt: now } })
    .sort({ endsAt: -1 })
    .select("endsAt")
    .lean();
  const startsAt = latest?.endsAt && latest.endsAt > now ? latest.endsAt : now;
  const endsAt = new Date(startsAt.getTime() + payment.days * DAY_MS);

  const updated = await Payment.findOneAndUpdate(
    { _id: payment._id, status: { $in: ["created", "failed"] } },
    {
      status: "paid",
      razorpayPaymentId: paymentId,
      paidAt: now,
      startsAt,
      endsAt,
    },
    { new: true }
  );
  // Someone else finished it first
  return updated ?? (await Payment.findById(payment._id))!;
}

/** A payment Razorpay gave back in full: the pass it bought stops now. */
export async function markRefunded(paymentId: string) {
  const now = new Date();
  const payment = await Payment.findOne({ razorpayPaymentId: paymentId });
  if (!payment || payment.status === "refunded") return;
  payment.status = "refunded";
  payment.refundedAt = now;
  if (payment.endsAt && payment.endsAt > now) {
    payment.endsAt = payment.startsAt && payment.startsAt > now ? payment.startsAt : now;
  }
  await payment.save();
}

/**
 * What an admin choosing a plan for an account does. A paid plan becomes a
 * pass that ends on its own, like a purchase: the same plan as the pass
 * running now is added after it ends, another plan replaces it from now. A
 * free plan becomes the account's lasting plan and ends any pass now.
 */
export async function setAccountPlan(userId: string | mongoose.Types.ObjectId, plan: IPlan, note: string) {
  const now = new Date();
  const user = await User.findById(userId);
  if (!user) throw new PaymentProblem("Account not found");
  user.planAssignedAt = now;
  user.planNote = note;

  const running = await Payment.find({ userId, status: "paid", endsAt: { $gt: now } }).sort({ endsAt: 1 });
  const sameRunning = running.length > 0 && running.every((pass) => String(pass.planId) === String(plan._id));

  if (!isPaid(plan)) {
    await endPasses(running, now);
    user.planId = plan._id as mongoose.Types.ObjectId;
    await user.save();
    return { plan, pass: null };
  }

  if (!sameRunning) await endPasses(running, now);
  const startsAt = sameRunning ? running[running.length - 1].endsAt! : now;
  const days = passDays(plan);
  await ensurePaymentIndexes();
  const pass = await Payment.create({
    userId,
    planId: plan._id,
    planName: plan.name,
    source: "admin",
    // Paid to us directly, so the price is recorded as received
    amount: Math.round(plan.price * 100),
    days,
    status: "paid",
    paidAt: now,
    startsAt,
    endsAt: new Date(startsAt.getTime() + days * DAY_MS),
  });

  // A paid plan is never an account's lasting plan: when the pass ends it goes back to a free one
  const lasting = user.planId ? await Plan.findById(user.planId).select("price").lean() : null;
  if (lasting && isPaid(lasting)) user.planId = undefined;
  await user.save();
  return { plan, pass };
}

/** Ends passes now; one that has not started yet never starts. */
async function endPasses(passes: IPayment[], now: Date) {
  for (const pass of passes) {
    pass.endsAt = pass.startsAt && pass.startsAt > now ? pass.startsAt : now;
    await pass.save();
  }
}

export async function markFailed(orderId: string) {
  await Payment.updateOne({ razorpayOrderId: orderId, status: "created" }, { status: "failed" });
}

/** The account's purchases, newest first, as the billing page shows them. */
export async function paymentHistory(userId: string | mongoose.Types.ObjectId) {
  const payments = await Payment.find({ userId, status: { $in: ["paid", "refunded"] } })
    .sort({ paidAt: -1 })
    .limit(50)
    .lean();
  return payments.map(publicPayment);
}

export function publicPayment(payment: Pick<
  IPayment,
  "_id" | "source" | "planName" | "amount" | "days" | "status" | "razorpayPaymentId" | "paidAt" | "startsAt" | "endsAt" | "refundedAt"
>) {
  return {
    _id: String(payment._id),
    /** "admin": paid to us directly and switched on by us */
    source: payment.source ?? "razorpay",
    planName: payment.planName,
    /** In rupees */
    amount: payment.amount / 100,
    days: payment.days,
    status: payment.status,
    paymentId: payment.razorpayPaymentId ?? null,
    paidAt: payment.paidAt ?? null,
    startsAt: payment.startsAt ?? null,
    endsAt: payment.endsAt ?? null,
    refundedAt: payment.refundedAt ?? null,
  };
}
