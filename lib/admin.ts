import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { isAdmin } from "@/lib/admin-emails";
import User from "@/models/User";

/**
 * For admin API routes. Checks the account in the database on every request,
 * so removing an email from ADMIN_EMAILS takes effect at once.
 *
 *   const denied = await requireAdmin();
 *   if (denied) return denied;
 */
export async function requireAdmin(): Promise<NextResponse | null> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();
  const user = await User.findById(session.user.id).select("email emailVerified").lean();
  if (!user || !isAdmin({ email: user.email, verified: user.emailVerified })) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return null;
}

const INDIA_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** Start of a calendar month in India: 0 is this month, 1 the one before. */
export function indiaMonthStart(monthsAgo = 0, now = new Date()) {
  const india = new Date(now.getTime() + INDIA_OFFSET_MS);
  return new Date(
    Date.UTC(india.getUTCFullYear(), india.getUTCMonth() - monthsAgo, 1) - INDIA_OFFSET_MS
  );
}
