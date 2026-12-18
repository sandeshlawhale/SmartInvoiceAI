import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { isAdminEmail } from "@/lib/admin-emails";

const INVALID_LINK = "This link has expired or was already used. Please ask for a new one.";

/** Sets a new password from an emailed reset link */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const token = typeof body.token === "string" ? body.token : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!/^[a-f0-9]{64}$/.test(token)) {
      return NextResponse.json({ error: INVALID_LINK }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 });
    }

    await connectDB();
    const user = await User.findOne({
      passwordResetTokenHash: crypto.createHash("sha256").update(token).digest("hex"),
      passwordResetExpires: { $gt: new Date() },
    });
    if (!user || isAdminEmail(user.email)) {
      return NextResponse.json({ error: INVALID_LINK }, { status: 400 });
    }

    user.password = await bcrypt.hash(password, 10);
    // Opening the emailed link proved they own the email
    user.emailVerified = true;
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    return NextResponse.json({ message: "Password updated. You can log in with it now." });
  } catch (error) {
    console.error("Reset password error:", error);
    return NextResponse.json({ error: "Couldn't update the password. Please try again." }, { status: 500 });
  }
}
