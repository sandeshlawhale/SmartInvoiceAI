import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Invoice from "@/models/Invoice";
import nodemailer from "nodemailer";
import { reserveUsage } from "@/lib/usage";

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

    // 1. Get the SMTP configurations from env
    const smtpHost = process.env.SMTP_HOST;
    const smtpPort = process.env.SMTP_PORT;
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    const smtpFrom = process.env.SMTP_FROM || smtpUser;

    if (!smtpHost || !smtpPort || !smtpUser || !smtpPass) {
      console.error("SMTP environment variables are not fully defined in .env file.");
      return NextResponse.json(
        { error: "SMTP mail server configuration is incomplete on the server." },
        { status: 500 }
      );
    }

    await connectDB();

    // 2. Fetch invoice to verify ownership and get details
    const invoice = await Invoice.findOne({ _id: invoiceId, userId: session.user.id });
    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    const reservation = await reserveUsage(session.user.id, "emailsSent");
    if (!reservation.ok) return reservation.response;
    release = reservation.release;

    // Convert base64 PDF to Buffer for attachment
    const pdfBuffer = Buffer.from(pdfBase64, "base64");

    // Initialize SMTP Transporter
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: parseInt(smtpPort),
      secure: process.env.SMTP_SECURE === "true", // true for port 465, false for 587 or other ports
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    // Format body into HTML
    const formattedHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            line-height: 1.6;
            color: #374151;
            margin: 0;
            padding: 0;
            background-color: #f9fafb;
          }
          .wrapper {
            background-color: #f9fafb;
            padding: 32px 16px;
          }
          .container {
            max-width: 600px;
            margin: 0 auto;
            background-color: #ffffff;
            border-radius: 8px;
            padding: 32px;
            border: 1px solid #e5e7eb;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
          }
          .content {
            white-space: pre-line;
            font-size: 16px;
          }
        </style>
      </head>
      <body>
        <div class="wrapper">
          <div class="container">
            <div class="content">${emailBody}</div>
          </div>
        </div>
      </body>
      </html>
    `;

    // 3. Send email using nodemailer SMTP
    const info = await transporter.sendMail({
      from: smtpFrom,
      to: emailRecipient,
      subject: emailSubject,
      html: formattedHtml,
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
    invoice.emailRecipient = emailRecipient;

    // Also update invoice status to "sent" if it was "draft"
    if (invoice.status === "draft") {
      invoice.status = "sent";
    }

    await invoice.save();

    return NextResponse.json({
      success: true,
      message: "Email sent successfully",
      messageId: info.messageId,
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
