import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Invoice from "@/models/Invoice";
import { reserveUsage } from "@/lib/usage";
import CompanyProfile from "@/models/CompanyProfile";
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
 * Admins (the app's owner) send through SMTP, their own mailbox. Everyone else
 * sends through Resend, so nobody else's invoices go out from the owner's email.
 */
function mailServiceFor(isAdmin: boolean): MailService | null {
  if (isAdmin) return smtpReady() ? "smtp" : resendReady() ? "resend" : null;
  return resendReady() ? "resend" : null;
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

    const service = mailServiceFor(session.user.isAdmin === true);
    if (!service) {
      console.error("Invoice emails: no mail service is set up (RESEND_* or SMTP_* in .env).");
      return NextResponse.json(
        { error: "Sending invoices by email isn't available yet. Please download the PDF and send it yourself." },
        { status: 503 }
      );
    }

    await connectDB();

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

    const messageId = await sendMail(service, {
      fromName: `${businessName} via ${APP_NAME}`,
      replyTo: replyTo ? { name: businessName, address: replyTo } : null,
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
    });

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
