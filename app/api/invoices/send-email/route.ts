import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Invoice from "@/models/Invoice";
import { reserveUsage } from "@/lib/usage";
import CompanyProfile from "@/models/CompanyProfile";
import SenderEmail from "@/models/SenderEmail";
import { planForUser } from "@/lib/plans";
import { openAccount, ownEmailErrorMessage, sendFromOwnEmail } from "@/lib/own-email";
import {
  APP_NAME,
  escapeHtml,
  headerText,
  resendReady,
  sendMail,
  simpleEmailHtml,
  smtpReady,
  validEmail,
  type MailService,
} from "@/lib/mailer";

/**
 * How an account's invoice emails go out:
 * - Admins (the app's owner): through SMTP in .env, their own mailbox.
 * - Accounts whose plan allows it and who saved their own mailbox: through it,
 *   from their own address.
 * - Everyone else: through Resend, from the app's address under their business
 *   name. So nobody else's invoices go out from the owner's email.
 */
async function mailRouteFor(userId: string, isAdmin: boolean) {
  if (isAdmin) {
    const service: MailService | null = smtpReady() ? "smtp" : resendReady() ? "resend" : null;
    return service ? ({ kind: "app", service } as const) : null;
  }
  const plan = await planForUser(userId);
  if (plan.ownEmail) {
    const saved = await SenderEmail.findOne({ userId });
    if (saved) return { kind: "own", saved } as const;
  }
  return resendReady() ? ({ kind: "app", service: "resend" } as const) : null;
}

export async function POST(request: NextRequest) {
  // Gives back the reserved use if the email does not go out
  let release: (() => Promise<void>) | null = null;
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { invoiceId, emailSubject, emailBody, emailRecipient, pdfBase64 } = await request.json();

    if (!invoiceId || !emailSubject || !emailBody || !emailRecipient || !pdfBase64) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    if (typeof emailSubject !== "string" || typeof emailBody !== "string" || typeof pdfBase64 !== "string") {
      return NextResponse.json({ error: "Invalid email fields" }, { status: 400 });
    }
    const recipient = validEmail(emailRecipient);
    if (!recipient) {
      return NextResponse.json({ error: "Enter a valid recipient email address" }, { status: 400 });
    }

    await connectDB();

    const route = await mailRouteFor(session.user.id, session.user.isAdmin === true);
    if (!route) {
      console.error("Invoice emails: no mail service is set up (RESEND_* or SMTP_* in .env).");
      return NextResponse.json(
        { error: "Sending invoices by email isn't available yet. Please download the PDF and send it yourself." },
        { status: 503 }
      );
    }

    // 2. Fetch invoice to verify ownership and get details
    const invoice = await Invoice.findOne({ _id: invoiceId, userId: session.user.id });
    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    // Who the email is from: the seller on the invoice, else the user's profile
    const profile = invoice.sellerDetails?.businessName
      ? null
      : await CompanyProfile.findOne({ userId: session.user.id }).select("businessName email").lean<{
          businessName?: string;
          email?: string;
        }>();
    const businessName =
      headerText(invoice.sellerDetails?.businessName || profile?.businessName || session.user.name || "") ||
      APP_NAME;
    const replyTo =
      validEmail(invoice.sellerDetails?.email) || validEmail(profile?.email) || validEmail(session.user.email);

    const reservation = await reserveUsage(session.user.id, "emailsSent");
    if (!reservation.ok) return reservation.response;
    release = reservation.release;

    // Convert base64 PDF to Buffer for attachment
    const pdfBuffer = Buffer.from(pdfBase64, "base64");

    const mail = {
      to: recipient,
      subject: emailSubject.replace(/[\r\n]+/g, " ").trim().slice(0, 200),
      text: emailBody,
      html: simpleEmailHtml(escapeHtml(emailBody)),
      attachments: [
        {
          filename: `Invoice-${invoice.invoiceNumber.replace(/\//g, "-")}.pdf`,
          content: pdfBuffer,
        },
      ],
    };

    let messageId: string;
    let sentFrom: string | null = null;
    if (route.kind === "own") {
      // From their own address; replies go to the seller's email if it's a different one
      const ownReplyTo = replyTo && replyTo.toLowerCase() !== route.saved.fromEmail ? replyTo : null;
      try {
        messageId = await sendFromOwnEmail(openAccount(route.saved), {
          ...mail,
          fromName: businessName,
          replyTo: ownReplyTo ? { name: businessName, address: ownReplyTo } : null,
        });
      } catch (error) {
        console.error("Own email send failed:", error);
        const message = ownEmailErrorMessage(error);
        await SenderEmail.updateOne({ _id: route.saved._id }, { lastError: message });
        await release?.();
        release = null;
        return NextResponse.json(
          {
            error: `${message} Update your email settings on the Email Template page.`,
            code: "OWN_EMAIL_FAILED",
          },
          { status: 502 }
        );
      }
      sentFrom = route.saved.fromEmail;
      if (route.saved.lastError || !route.saved.verifiedAt) {
        await SenderEmail.updateOne({ _id: route.saved._id }, { lastError: "", verifiedAt: new Date() });
      }
    } else {
      messageId = await sendMail(route.service, {
        ...mail,
        fromName: `${businessName} via ${APP_NAME}`,
        replyTo: replyTo ? { name: businessName, address: replyTo } : null,
      });
    }

    // The email is out: it counts even if saving the invoice below fails
    release = null;

    // 4. Update invoice status
    invoice.emailSent = true;
    invoice.emailSentAt = new Date();
    invoice.emailRecipient = recipient;

    // Also update invoice status to "sent" if it was "draft"
    if (invoice.status === "draft") {
      invoice.status = "sent";
    }

    await invoice.save();

    return NextResponse.json({
      success: true,
      message: "Email sent successfully",
      messageId,
      sentFrom,
      emailSentAt: invoice.emailSentAt,
    }, { status: 200 });

  } catch (error: unknown) {
    await release?.();
    console.error("Send email endpoint error:", error);
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
