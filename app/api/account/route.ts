import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { isAdmin } from "@/lib/admin-emails";
import { indiaMonthStart } from "@/lib/india-time";
import { planForUser } from "@/lib/plans";
import { METRICS, monthUsage } from "@/lib/usage";
import User from "@/models/User";

export const dynamic = "force-dynamic";

/** The signed-in account: who it is, its plan, and this month's usage. */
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
    const [plan, { usage }] = await Promise.all([
      planForUser(session.user.id),
      monthUsage(session.user.id),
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
      usage: {
        periodStart: indiaMonthStart(0),
        resetsAt: indiaMonthStart(-1),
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
