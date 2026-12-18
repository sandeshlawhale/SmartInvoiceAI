import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { isAdmin } from "@/lib/admin-emails";
import { accountPlan, isPaid, passDays } from "@/lib/plans";
import { createOrder, razorpayConfigured, razorpayKeyId } from "@/lib/razorpay";
import { TERMS_VERSION } from "@/constants/legal";
import Payment from "@/models/Payment";
import Plan from "@/models/Plan";
import User from "@/models/User";

export const dynamic = "force-dynamic";

const refuse = (error: string, status = 409) => NextResponse.json({ error }, { status });

/**
 * Starts buying a plan: { planId, acceptTerms: true }. Creates a Razorpay
 * order for the plan's price, which the checkout window then pays.
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return refuse("Unauthorized", 401);
    if (!razorpayConfigured()) return refuse("Payments are not set up yet.", 503);

    const { planId, acceptTerms } = await request.json().catch(() => ({}));
    if (acceptTerms !== true) return refuse("Please agree to the terms and refund policy first.", 400);
    if (!mongoose.isValidObjectId(planId)) return refuse("Plan not found", 404);

    await connectDB();
    const user = await User.findById(session.user.id).select("name email emailVerified").lean();
    if (!user) return refuse("Account not found", 404);
    if (isAdmin({ email: user.email, verified: user.emailVerified })) {
      return refuse("Admin accounts have no limits and don't need a plan.");
    }

    const current = await accountPlan(session.user.id);
    if (current.pass) {
      return refuse("Your current plan is still on. You can buy again after it ends.");
    }
    if (current.source === "assigned" && isPaid(current.plan)) {
      return refuse("Your plan was set up for you. Write to us to change it.");
    }

    const plan = await Plan.findById(planId);
    if (!plan || plan.archived || !plan.isPublic || !isPaid(plan)) return refuse("This plan can't be bought.", 404);

    const amount = Math.round(plan.price * 100);
    const paymentId = new mongoose.Types.ObjectId();
    const order = await createOrder({
      amount,
      receipt: String(paymentId),
      notes: { userId: String(user._id), planId: String(plan._id), plan: plan.name },
    });

    await Payment.create({
      _id: paymentId,
      userId: user._id,
      planId: plan._id,
      planName: plan.name,
      amount,
      days: passDays(plan),
      razorpayOrderId: order.id,
      termsVersion: TERMS_VERSION,
      termsAcceptedAt: new Date(),
    });

    return NextResponse.json({
      keyId: razorpayKeyId(),
      orderId: order.id,
      amount,
      currency: "INR",
      planName: plan.name,
      days: passDays(plan),
      prefill: { name: user.name, email: user.email },
    });
  } catch (error: unknown) {
    console.error("Checkout error:", error);
    return refuse("Could not start the payment. Please try again.", 500);
  }
}
