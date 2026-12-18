/** Mail server settings of common email providers, for the "Send from my own email" form. */
export const PROVIDERS = [
  { id: "gmail", label: "Gmail", host: "smtp.gmail.com", port: 465, secure: true,
    help: "Use an App Password, not your normal Gmail password. Turn on 2-Step Verification, then create one at myaccount.google.com/apppasswords." },
  { id: "outlook", label: "Outlook / Microsoft 365", host: "smtp.office365.com", port: 587, secure: false,
    help: "Some Microsoft accounts have this kind of sign-in switched off. If the test fails, ask your admin to allow \"SMTP AUTH\", or use another provider." },
  { id: "zoho", label: "Zoho Mail", host: "smtp.zoho.in", port: 465, secure: true,
    help: "For accounts made outside India, the server is smtp.zoho.com: pick Other. With 2-factor sign-in on, use an app-specific password." },
  { id: "hostinger", label: "Hostinger", host: "smtp.hostinger.com", port: 465, secure: true,
    help: "Use your full email address and its mailbox password." },
  { id: "godaddy", label: "GoDaddy", host: "smtpout.secureserver.net", port: 465, secure: true,
    help: "Use your full email address and its mailbox password." },
  { id: "other", label: "Other", host: "", port: 465, secure: true,
    help: "Your email provider lists these as the SMTP or outgoing mail server settings." },
] as const;

export type ProviderId = (typeof PROVIDERS)[number]["id"];

export const MAIL_PORTS = [465, 587, 25, 2525];
