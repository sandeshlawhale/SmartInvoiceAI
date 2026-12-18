/**
 * Sending invoice emails from a user's own mailbox (SMTP), for plans that allow it.
 *
 * The user types in a mail server, so the server's address is checked before
 * every connection: only mail ports, and never an address inside our own
 * network (localhost, private ranges). Otherwise the form could be used to
 * reach the database or other internal services. The checked IP address is
 * the one connected to, so the name cannot point somewhere else in between.
 */
import dns from "dns/promises";
import net from "net";
import nodemailer from "nodemailer";
import type { Mail } from "@/lib/mailer";
import { openSecret } from "@/lib/secret-box";

export { PROVIDERS, MAIL_PORTS, type ProviderId } from "@/lib/email-providers";
import { MAIL_PORTS } from "@/lib/email-providers";


const blocked = new net.BlockList();
for (const [address, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15],
  ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
] as const) {
  blocked.addSubnet(address, prefix, "ipv4");
}
for (const [address, prefix] of [
  ["::", 128], ["::1", 128], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8], ["2001:db8::", 32], ["64:ff9b::", 96],
] as const) {
  blocked.addSubnet(address, prefix, "ipv6");
}

function isBlockedIp(ip: string) {
  // An IPv4 address written as IPv6, e.g. ::ffff:127.0.0.1
  const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  if (mapped) return blocked.check(mapped[1], "ipv4");
  return blocked.check(ip, net.isIPv6(ip) ? "ipv6" : "ipv4");
}

export class OwnEmailError extends Error {}

/** The IP address to connect to for a mail server, after checking it is a public one */
export async function safeMailServer(host: string, port: number) {
  if (!MAIL_PORTS.includes(port)) {
    throw new OwnEmailError(`Use one of the mail ports: ${MAIL_PORTS.join(", ")}.`);
  }
  if (!/^[a-z0-9.-]+$/i.test(host) || host.length > 253) {
    throw new OwnEmailError("Enter the mail server's name, e.g. smtp.gmail.com.");
  }
  let addresses: { address: string }[];
  try {
    addresses = await dns.lookup(host, { all: true });
  } catch {
    throw new OwnEmailError(`Couldn't find the mail server "${host}". Check its name.`);
  }
  if (addresses.length === 0 || addresses.some(({ address }) => isBlockedIp(address))) {
    throw new OwnEmailError("That mail server address isn't allowed. Use your email provider's public SMTP server.");
  }
  return addresses[0].address;
}

export interface OwnEmailAccount {
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string;
  fromEmail: string;
}

/** Explains a sending failure in words the user can act on */
export function ownEmailErrorMessage(error: unknown) {
  if (error instanceof OwnEmailError) return error.message;
  const err = error as { code?: string; responseCode?: number; message?: string };
  if (err.code === "EAUTH" || err.responseCode === 535 || err.responseCode === 534) {
    return "Your email or password was not accepted. For Gmail, use an App Password, not your normal password.";
  }
  if (["ETIMEDOUT", "ECONNECTION", "ESOCKET", "ECONNREFUSED", "EDNS"].includes(err.code ?? "")) {
    return "Couldn't connect to your mail server. Check the server name and port.";
  }
  if (err.code === "EENVELOPE") {
    return "Your mail server refused the sender or recipient address. Check the \"Send from\" address.";
  }
  if (err.code === "ETLS") {
    return "Couldn't make a secure connection. Try port 465 with SSL, or 587 without.";
  }
  return `Your mail server refused the email${err.message ? `: ${err.message.slice(0, 200)}` : "."}`;
}

/** Sends one email through the user's own mailbox. Throws OwnEmailError or the server's error. */
export async function sendFromOwnEmail(account: OwnEmailAccount, mail: Mail) {
  const ip = await safeMailServer(account.host, account.port);
  const transporter = nodemailer.createTransport({
    host: ip,
    port: account.port,
    secure: account.secure,
    // Never send the password over an unencrypted connection
    requireTLS: !account.secure,
    tls: { servername: account.host },
    auth: { user: account.username, pass: account.password },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 30_000,
  });
  const info = await transporter.sendMail({
    from: { name: mail.fromName || account.fromEmail, address: account.fromEmail },
    ...(mail.replyTo ? { replyTo: mail.replyTo } : {}),
    to: mail.to,
    subject: mail.subject,
    text: mail.text,
    html: mail.html,
    attachments: mail.attachments,
  });
  return info.messageId as string;
}

function openSaved(locked: string) {
  try {
    return openSecret(locked);
  } catch {
    // EMAIL_ENCRYPTION_KEY changed or is missing
    throw new OwnEmailError("Your saved email password can't be used anymore. Please enter it again.");
  }
}

/** The saved account with its password opened, for sending */
export function openAccount(saved: {
  host: string; port: number; secure: boolean; username: string; passwordLocked: string; fromEmail: string;
}): OwnEmailAccount {
  return {
    host: saved.host,
    port: saved.port,
    secure: saved.secure,
    username: saved.username,
    password: openSaved(saved.passwordLocked),
    fromEmail: saved.fromEmail,
  };
}
