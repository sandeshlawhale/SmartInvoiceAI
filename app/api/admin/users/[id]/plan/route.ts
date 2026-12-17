import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { setAccountPlan } from "@/lib/billing";
import Plan from "@/models/Plan";
import User from "@/models/User";

export const dynamic = "force-dynamic";

/**
 * Puts an account on a plan: { planId, note }. A paid plan lasts a fixed time
 * (31 days for a monthly plan) and then ends on its own; see setAccountPlan.
 */
export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const denied = await requireAdmin();
    if (denied) return denied;
    await connectDB();

    const { planId, note } = await request.json();
    if (!mongoose.isValidObjectId(params.id) || !mongoose.isValidObjectId(planId)) {
      return NextResponse.json({ error: "Account or plan not found" }, { status: 404 });
    }

    const [user, plan] = await Promise.all([User.findById(params.id), Plan.findById(planId)]);
    if (!user || !plan) {
      return NextResponse.json({ error: "Account or plan not found" }, { status: 404 });
    }
    // An account may stay on an archived plan, but nobody new is put on one
    if (plan.archived && String(user.planId) !== String(plan._id)) {
      return NextResponse.json({ error: "This plan is archived" }, { status: 409 });
    }

    const { pass } = await setAccountPlan(
      user._id as mongoose.Types.ObjectId,
      plan,
      typeof note === "string" ? note.trim().slice(0, 300) : ""
    );

    return NextResponse.json({
      success: true,
      plan: { _id: String(plan._id), name: plan.name },
      // A paid plan runs from startsAt to endsAt, then the account is back on its free plan
      pass: pass ? { startsAt: pass.startsAt, endsAt: pass.endsAt } : null,
    });
  } catch (error: unknown) {
    console.error("Assign plan error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
