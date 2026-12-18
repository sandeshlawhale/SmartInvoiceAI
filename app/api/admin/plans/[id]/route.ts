import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { defaultPlan, inputError, planInput, usersPerPlan } from "@/lib/plans";
import Payment from "@/models/Payment";
import Plan from "@/models/Plan";
import User from "@/models/User";

export const dynamic = "force-dynamic";

type Context = { params: { id: string } };

async function findPlan(id: string) {
  return mongoose.isValidObjectId(id) ? Plan.findById(id) : null;
}

const notFound = () => NextResponse.json({ error: "Plan not found" }, { status: 404 });
const conflict = (error: string) => NextResponse.json({ error }, { status: 409 });

/**
 * Changes a plan. Send the plan's fields to edit it, or only one of:
 * { archived: true | false } or { isDefault: true }.
 */
export async function PATCH(request: NextRequest, { params }: Context) {
  try {
    const denied = await requireAdmin();
    if (denied) return denied;
    await connectDB();

    const plan = await findPlan(params.id);
    if (!plan) return notFound();
    const body = await request.json();

    if (typeof body.archived === "boolean") {
      if (body.archived && plan.isDefault) {
        return conflict("The default plan cannot be archived. Make another plan the default first.");
      }
      plan.archived = body.archived;
    } else if (body.isDefault === true) {
      if (plan.archived) return conflict("An archived plan cannot be the default.");
      // Accounts without a plan follow the default. Pin them to the old one first,
      // or making a paid plan the default would upgrade everyone.
      const previous = await defaultPlan();
      if (String(previous._id) !== String(plan._id)) {
        await User.updateMany(
          { $or: [{ planId: { $exists: false } }, { planId: null }] },
          { $set: { planId: previous._id } }
        );
        await Plan.updateMany({ _id: { $ne: plan._id } }, { $set: { isDefault: false } });
        plan.isDefault = true;
      }
    } else {
      const parsed = planInput.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: inputError(parsed.error) }, { status: 400 });
      }
      if (plan.isDefault && !parsed.data.isPublic) {
        return conflict("The default plan must stay public.");
      }
      plan.set(parsed.data);
    }

    await plan.save();
    return NextResponse.json(plan);
  } catch (error: unknown) {
    console.error("Update plan error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

/** Deletes a plan nobody is on. Plans in use are archived instead. */
export async function DELETE(_request: NextRequest, { params }: Context) {
  try {
    const denied = await requireAdmin();
    if (denied) return denied;
    await connectDB();

    const plan = await findPlan(params.id);
    if (!plan) return notFound();
    if (plan.isDefault) return conflict("The default plan cannot be deleted.");

    const fallback = await defaultPlan();
    const users = (await usersPerPlan(String(fallback._id))).get(String(plan._id)) ?? 0;
    if (users > 0) {
      return conflict(
        `${users} ${users === 1 ? "account is" : "accounts are"} on this plan. Move them to another plan, or archive it instead.`
      );
    }

    const paying = await Payment.countDocuments({ planId: plan._id, status: "paid", endsAt: { $gt: new Date() } });
    if (paying > 0) {
      return conflict(
        `${paying} ${paying === 1 ? "account has" : "accounts have"} paid for this plan and it is still on. Archive it instead.`
      );
    }

    await plan.deleteOne();
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("Delete plan error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
