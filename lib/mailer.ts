/**
 * Sends the app's emails, through one of two services:
 *
 * - SMTP (SMTP_* in .env, optional): the owner's own mailbox. Used for admins'
 *   invoice emails when they haven't saved their own email on the Email Template
 *   page, and for the app's own emails (password resets) while Resend is not set
 *   up or is in test mode.
 * - Resend (RESEND_API_KEY and RESEND_FROM): used for every other user's invoice
 *   emails. RESEND_FROM must be an address on a domain verified in Resend.
 *
 * No service can send "from" a user's own address, such as their Gmail: only
 * the owner of a domain may send mail as it. So emails go out from the app's
 * address under the user's business name, and replies go to the user.
 */
import nodemailer from "nodemailer";
import { Resend } from "resend";

export const APP_NAME = "Smart Invoice AI";

const EMAIL_PATTERN = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

export function validEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim();
  return EMAIL_PATTERN.test(email) ? email : null;
}

/** Keeps user text from turning into HTML in an email */
export function escapeHtml(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** One line, without the characters that could break an email header */
export function headerText(text: string, max = 100) {
  return text.replace(/[\r\n<>"]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

export type MailService = "smtp" | "resend";

export function smtpReady() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  return Boolean(SMTP_HOST && SMTP_PORT && SMTP_USER && SMTP_PASS);
}

export function resendReady() {
  return Boolean(process.env.RESEND_API_KEY && validEmail(process.env.RESEND_FROM));
}

/**
 * Resend's test address (onboarding@resend.dev) delivers only to the email the
 * Resend account was made with, so it can't reach other users or customers.
 */
export function resendTestMode() {
  return resendReady() && /@resend\.dev$/i.test(String(process.env.RESEND_FROM).trim());
}

export interface Mail {
  to: string;
  subject: string;
  text: string;
  html: string;
  /** The name shown as the sender; the address is always the app's */
  fromName?: string;
  replyTo?: { name: string; address: string } | null;
  attachments?: { filename: string; content: Buffer }[];
}

async function sendWithSmtp(mail: Mail) {
  const user = process.env.SMTP_USER as string;
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT as string),
    // true for port 465, false for 587 and others
    secure: process.env.SMTP_SECURE === "true",
    auth: { user, pass: process.env.SMTP_PASS },
  });
  const info = await transporter.sendMail({
    from: { name: mail.fromName || APP_NAME, address: validEmail(process.env.SMTP_FROM) || user },
    ...(mail.replyTo ? { replyTo: mail.replyTo } : {}),
    to: mail.to,
    subject: mail.subject,
    text: mail.text,
    html: mail.html,
    attachments: mail.attachments,
  });
  return info.messageId as string;
}

async function sendWithResend(mail: Mail) {
  const resend = new Resend(process.env.RESEND_API_KEY);
  const name = headerText(mail.fromName || APP_NAME);
  const { data, error } = await resend.emails.send({
    from: `${name} <${process.env.RESEND_FROM}>`,
    ...(mail.replyTo ? { replyTo: `${headerText(mail.replyTo.name)} <${mail.replyTo.address}>` } : {}),
    to: mail.to,
    subject: mail.subject,
    text: mail.text,
    html: mail.html,
    attachments: mail.attachments,
  });
  if (error) throw new Error(error.message);
  return data?.id ?? "";
}

export async function sendMail(service: MailService, mail: Mail) {
  return service === "resend" ? sendWithResend(mail) : sendWithSmtp(mail);
}

/**
 * The service for the app's own emails, such as password resets: Resend once it
 * is set up with a verified domain, else SMTP. Resend's test address is used
 * only when there is no SMTP, as it can only reach the Resend account's owner.
 * Null when neither is set up.
 */
export function systemMailService(): MailService | null {
  if (resendReady() && !(resendTestMode() && smtpReady())) return "resend";
  if (smtpReady()) return "smtp";
  return null;
}

/** A plain email in the app's style, from lines of text */
export function simpleEmailHtml(body: string) {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:32px 16px;background:#f9fafb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#374151;line-height:1.6">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:8px;padding:32px">
    <div style="white-space:pre-line;font-size:16px">${body}</div>
  </div>
</body>
</html>`;
}
