import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { defaultPlan, inputError, planInput, usersPerPlan } from "@/lib/plans";
import Plan from "@/models/Plan";
import User from "@/models/User";

export const dynamic = "force-dynamic";

/** Every plan, archived ones last, with how many accounts are on each. */
export async function GET() {
  try {
    const denied = await requireAdmin();
    if (denied) return denied;
    await connectDB();

    const fallback = await defaultPlan();
    const [plans, counts] = await Promise.all([
      Plan.find().sort({ archived: 1, isPublic: -1, price: 1, createdAt: 1 }).lean(),
      usersPerPlan(String(fallback._id)),
    ]);
    const madeFor = await User.find({ _id: { $in: plans.map((p) => p.madeForUserId).filter(Boolean) } })
      .select("name email")
      .lean();
    const userOf = new Map(madeFor.map((user) => [String(user._id), user]));

    return NextResponse.json(
      plans.map((plan) => {
        const user = plan.madeForUserId ? userOf.get(String(plan.madeForUserId)) : null;
        return {
          ...plan,
          _id: String(plan._id),
          users: counts.get(String(plan._id)) ?? 0,
          madeFor: user ? { _id: String(user._id), name: user.name, email: user.email } : null,
        };
      })
    );
  } catch (error: unknown) {
    console.error("Admin plans error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

/**
 * Creates a plan. With assignTo (an account id) it is a custom plan for that
 * account: private, and given to the account at once.
 */
export async function POST(request: NextRequest) {
  try {
    const denied = await requireAdmin();
    if (denied) return denied;
    await connectDB();

    const body = await request.json();
    const parsed = planInput.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: inputError(parsed.error) }, { status: 400 });
    }

    const assignTo = typeof body.assignTo === "string" ? body.assignTo : null;
    if (assignTo && (!mongoose.isValidObjectId(assignTo) || !(await User.exists({ _id: assignTo })))) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }

    await defaultPlan();
    const plan = await Plan.create({
      ...parsed.data,
      ...(assignTo && { isPublic: false, madeForUserId: assignTo }),
    });

    if (assignTo) {
      await User.updateOne(
        { _id: assignTo },
        {
          $set: {
            planId: plan._id,
            planAssignedAt: new Date(),
            planNote: typeof body.note === "string" ? body.note.trim().slice(0, 300) : "",
          },
        }
      );
    }

    return NextResponse.json(plan, { status: 201 });
  } catch (error: unknown) {
    console.error("Create plan error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
