import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { planForUser } from "@/lib/plans";
import { APP_NAME, resendReady, simpleEmailHtml, smtpReady, validEmail } from "@/lib/mailer";
import { MAIL_PORTS, PROVIDERS } from "@/lib/email-providers";
import { openAccount, ownEmailErrorMessage, sendFromOwnEmail } from "@/lib/own-email";
import { lockSecret, secretBoxReady } from "@/lib/secret-box";
import SenderEmail, { type ISenderEmail } from "@/models/SenderEmail";

export const dynamic = "force-dynamic";

// Each save sends a test email: a few a quarter of an hour is plenty
const TEST_WINDOW_MS = 15 * 60 * 1000;
const TESTS_PER_WINDOW = 5;
const recentTests = new Map<string, number[]>();

function tooManyTests(userId: string) {
  const now = Date.now();
  const times = (recentTests.get(userId) ?? []).filter((time) => now - time < TEST_WINDOW_MS);
  recentTests.set(userId, times);
  if (times.length >= TESTS_PER_WINDOW) return true;
  times.push(now);
  return false;
}

/** What the browser may see: never the password */
function publicView(saved: ISenderEmail | null) {
  return saved
    ? {
        provider: saved.provider,
        host: saved.host,
        port: saved.port,
        secure: saved.secure,
        username: saved.username,
        fromEmail: saved.fromEmail,
        verifiedAt: saved.verifiedAt ?? null,
        lastError: saved.lastError || "",
      }
    : null;
}

async function context() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;
  await connectDB();
  const plan = await planForUser(session.user.id);
  const isAdmin = session.user.isAdmin === true;
  return {
    userId: session.user.id,
    isAdmin,
    planName: plan.name,
    // Admins can always save their own email; without one they use SMTP in .env
    allowed: isAdmin || plan.ownEmail === true,
    /** How invoices go out without a saved email: "smtp" (.env), "resend" or "none" */
    fallback: isAdmin && smtpReady() ? "smtp" : resendReady() ? "resend" : "none",
  };
}

/** The saved mailbox, and whether the account's plan lets it be used */
export async function GET() {
  try {
    const ctx = await context();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const saved = await SenderEmail.findOne({ userId: ctx.userId });
    if (ctx.allowed && !secretBoxReady()) {
      console.warn(
        "Send from own email is off: EMAIL_ENCRYPTION_KEY is missing or shorter than 32 characters in .env. Pro accounts' emails go through Resend until it's set."
      );
    }
    return NextResponse.json({
      allowed: ctx.allowed,
      isAdmin: ctx.isAdmin,
      planName: ctx.planName,
      fallback: ctx.fallback,
      available: secretBoxReady(),
      account: publicView(saved),
    });
  } catch (error) {
    console.error("Get sender email error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

const input = z.object({
  provider: z.enum(PROVIDERS.map((p) => p.id) as [string, ...string[]]).default("other"),
  host: z.string().trim().toLowerCase().min(1, "Enter the mail server").max(253),
  port: z.coerce.number().int().refine((port) => MAIL_PORTS.includes(port), `Use one of the mail ports: ${MAIL_PORTS.join(", ")}`),
  secure: z.boolean(),
  username: z.string().trim().min(1, "Enter the username").max(254),
  // Empty keeps the saved password
  password: z.string().max(500).optional().default(""),
  fromEmail: z.string().trim().toLowerCase().max(254),
});

/** Checks the mailbox by sending a test email to it, then saves it */
export async function PUT(request: NextRequest) {
  try {
    const ctx = await context();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!ctx.allowed) {
      return NextResponse.json(
        { error: "Upgrade to Pro to send from your own email." },
        { status: 403 }
      );
    }
    if (!secretBoxReady()) {
      console.error("Sender email: EMAIL_ENCRYPTION_KEY is not set in .env.");
      return NextResponse.json({ error: "Sending from your own email isn't available right now." }, { status: 503 });
    }

    const parsed = input.safeParse(await request.json().catch(() => ({})));
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid details" }, { status: 400 });
    }
    const data = parsed.data;
    const fromEmail = validEmail(data.fromEmail);
    if (!fromEmail) return NextResponse.json({ error: "Enter a valid \"Send from\" email address" }, { status: 400 });

    const saved = await SenderEmail.findOne({ userId: ctx.userId });
    let password = data.password;
    if (!password && saved) {
      try {
        password = openAccount(saved).password;
      } catch {
        // Saved under a different EMAIL_ENCRYPTION_KEY: it must be typed again
      }
    }
    if (!password) return NextResponse.json({ error: "Enter the password" }, { status: 400 });

    if (tooManyTests(ctx.userId)) {
      return NextResponse.json({ error: "Too many tries. Please wait a few minutes and try again." }, { status: 429 });
    }

    const account = { host: data.host, port: data.port, secure: data.secure, username: data.username, password, fromEmail };
    try {
      const text = `This is a test email from ${APP_NAME}.\n\nYour invoices will now be sent from ${fromEmail}. You don't need to reply.`;
      await sendFromOwnEmail(account, {
        fromName: APP_NAME,
        to: fromEmail,
        subject: `Test email from ${APP_NAME}`,
        text,
        html: simpleEmailHtml(text),
      });
    } catch (error) {
      return NextResponse.json({ error: ownEmailErrorMessage(error) }, { status: 400 });
    }

    const updated = await SenderEmail.findOneAndUpdate(
      { userId: ctx.userId },
      {
        userId: ctx.userId,
        provider: data.provider,
        host: data.host,
        port: data.port,
        secure: data.secure,
        username: data.username,
        passwordLocked: lockSecret(password),
        fromEmail,
        verifiedAt: new Date(),
        lastError: "",
      },
      { upsert: true, new: true }
    );
    return NextResponse.json({ account: publicView(updated) });
  } catch (error) {
    console.error("Save sender email error:", error);
    return NextResponse.json({ error: "Couldn't save your email settings. Please try again." }, { status: 500 });
  }
}

/** Forgets the mailbox; invoices go back to being sent by the app */
export async function DELETE() {
  try {
    const ctx = await context();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    await SenderEmail.deleteOne({ userId: ctx.userId });
    return NextResponse.json({ account: null });
  } catch (error) {
    console.error("Delete sender email error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
