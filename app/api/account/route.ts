import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { isAdmin } from "@/lib/admin-emails";
import { accountPlan, isPaid } from "@/lib/plans";
import { METRICS, currentUsage } from "@/lib/usage";
import User from "@/models/User";

export const dynamic = "force-dynamic";

/** The signed-in account: who it is, its plan, and what it has used so far. */
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const user = await User.findById(session.user.id)
      .select("name email googleId password emailVerified createdAt")
      .lean();
    if (!user) return NextResponse.json({ error: "Account not found" }, { status: 404 });

    const admin = isAdmin({ email: user.email, verified: user.emailVerified });
    const [{ plan, source, pass }, { usage, window }] = await Promise.all([
      accountPlan(session.user.id),
      currentUsage(session.user.id),
    ]);

    return NextResponse.json({
      name: user.name,
      email: user.email,
      signIn: user.googleId ? (user.password ? "both" : "google") : "password",
      createdAt: user.createdAt,
      isAdmin: admin,
      // Admins have no limits, whatever plan their account is on
      plan: admin
        ? { name: "Admin", price: 0, interval: "month", isPublic: true }
        : { name: plan.name, price: plan.price, interval: plan.interval, isPublic: plan.isPublic },
      billing: {
        source: admin ? "admin" : source,
        /** The paid pass running now */
        pass: pass ? { startsAt: pass.startsAt, endsAt: pass.endsAt } : null,
        /** Free accounts can buy; one with a pass or a paid plan given by an admin cannot */
        canBuy: !admin && !pass && !(source === "assigned" && isPaid(plan)),
      },
      usage: {
        kind: window.kind,
        periodStart: window.start,
        resetsAt: window.end,
        metrics: METRICS.map(({ key, limit, label, noun }) => ({
          key,
          label,
          noun,
          used: usage[key] ?? 0,
          limit: admin ? null : plan.limits[limit],
        })),
      },
    });
  } catch (error: unknown) {
    console.error("Account error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
