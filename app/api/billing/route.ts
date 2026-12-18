import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { isAdmin } from "@/lib/admin-emails";
import { accountPlan, isPaid } from "@/lib/plans";
import { listPublicPlans, publicPlan } from "@/lib/public-plans";
import { paymentHistory } from "@/lib/billing";
import { razorpayConfigured } from "@/lib/razorpay";
import User from "@/models/User";

export const dynamic = "force-dynamic";

/** The signed-in account's plan, the plans it can buy, and what it has paid for. */
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await connectDB();
    const user = await User.findById(session.user.id).select("email emailVerified").lean();
    if (!user) return NextResponse.json({ error: "Account not found" }, { status: 404 });
    const admin = isAdmin({ email: user.email, verified: user.emailVerified });

    const [{ plan, source, pass }, plans, payments] = await Promise.all([
      accountPlan(session.user.id),
      listPublicPlans(),
      paymentHistory(session.user.id),
    ]);

    return NextResponse.json({
      current: publicPlan(plan),
      source: admin ? "admin" : source,
      pass: pass ? { planName: pass.planName, startsAt: pass.startsAt, endsAt: pass.endsAt, amount: pass.amount / 100 } : null,
      canBuy: !admin && !pass && !(source === "assigned" && isPaid(plan)),
      paymentsReady: razorpayConfigured(),
      plans,
      payments,
    });
  } catch (error: unknown) {
    console.error("Billing error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
