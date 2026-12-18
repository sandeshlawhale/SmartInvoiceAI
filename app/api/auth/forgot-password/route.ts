import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { isAdminEmail, normalizeEmail } from "@/lib/admin-emails";
import { APP_NAME, escapeHtml, resendTestMode, sendMail, simpleEmailHtml, systemMailService } from "@/lib/mailer";

const LINK_LIFETIME_MS = 60 * 60 * 1000; // 1 hour
const RESEND_WAIT_MS = 60 * 1000; // one email a minute per account

// The same answer whether or not the account exists, so the form can't be used
// to find out who has one
const SENT = {
  message: "If an account exists for that email, we've sent a link to reset the password.",
};

/** Emails a link to choose a new password */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const email = typeof body.email === "string" ? normalizeEmail(body.email) : "";
    if (!email) {
      return NextResponse.json({ error: "Enter your email address" }, { status: 400 });
    }

    const service = systemMailService();
    if (!service) {
      console.error("Password reset: no mail service is set up (RESEND_* or SMTP_* in .env).");
      return NextResponse.json(
        { error: "Password reset isn't available right now. Please contact support." },
        { status: 503 }
      );
    }

    if (service === "resend" && resendTestMode()) {
      console.warn(
        "Password reset: RESEND_FROM is Resend's test address, which only delivers to your Resend account's email. Set up SMTP_* in .env, or verify a domain in Resend, so other users get reset emails."
      );
    }

    // Admins sign in with Google only, so they have no password to reset
    if (isAdminEmail(email)) return NextResponse.json(SENT);

    await connectDB();
    const user = await User.findOne({ email });
    if (!user) return NextResponse.json(SENT);

    // A link sent less than a minute ago is still on its way
    const sentAt = user.passwordResetExpires ? user.passwordResetExpires.getTime() - LINK_LIFETIME_MS : 0;
    if (Date.now() - sentAt < RESEND_WAIT_MS) return NextResponse.json(SENT);

    const token = crypto.randomBytes(32).toString("hex");
    user.passwordResetTokenHash = crypto.createHash("sha256").update(token).digest("hex");
    user.passwordResetExpires = new Date(Date.now() + LINK_LIFETIME_MS);
    await user.save();

    const baseUrl = (process.env.NEXTAUTH_URL || request.nextUrl.origin).replace(/\/$/, "");
    const link = `${baseUrl}/reset-password?token=${token}`;
    const greeting = `Hi ${user.name},`;
    const text = `${greeting}

Someone asked to reset the password for your ${APP_NAME} account. To choose a new password, open this link:

${link}

The link works once, for 1 hour. If you didn't ask for this, ignore this email: your password stays the same.`;

    const html = simpleEmailHtml(`${escapeHtml(greeting)}

Someone asked to reset the password for your ${APP_NAME} account.

<a href="${link}" style="display:inline-block;background:#111827;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:6px;font-weight:600">Choose a new password</a>

The link works once, for 1 hour. If you didn't ask for this, ignore this email: your password stays the same.`);

    try {
      await sendMail(service, { to: user.email, subject: `Reset your ${APP_NAME} password`, text, html });
    } catch (error) {
      // Let them ask again straight away
      user.passwordResetTokenHash = undefined;
      user.passwordResetExpires = undefined;
      await user.save();
      throw error;
    }

    return NextResponse.json(SENT);
  } catch (error) {
    console.error("Forgot password error:", error);
    return NextResponse.json({ error: "Couldn't send the email. Please try again." }, { status: 500 });
  }
}
