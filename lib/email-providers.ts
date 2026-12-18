/**
 * Mail server settings of common email providers, for the "Send from my own
 * email" form and the public guide at /help/send-from-your-email. Checked
 * against each provider's own help pages in December 2026.
 */
export const PROVIDERS = [
  { id: "gmail", label: "Gmail / Google Workspace", host: "smtp.gmail.com", port: 465, secure: true,
    help: "Use an App Password, not your normal Gmail password. Turn on 2-Step Verification, then create one at myaccount.google.com/apppasswords." },
  { id: "zoho", label: "Zoho Mail", host: "smtp.zoho.com", port: 465, secure: true,
    help: "Paid Zoho plans with your own domain use smtppro.zoho.com. Zoho shows the exact server for your account in Mail Settings. With two-factor sign-in on, use an App Password." },
  { id: "hostinger", label: "Hostinger Email", host: "smtp.hostinger.com", port: 465, secure: true,
    help: "Use your full email address and its mailbox password." },
  { id: "godaddy", label: "GoDaddy Professional Email", host: "smtpout.secureserver.net", port: 465, secure: true,
    help: "For Professional Email powered by Titan. Use your full email address and its mailbox password." },
  { id: "yahoo", label: "Yahoo Mail", host: "smtp.mail.yahoo.com", port: 465, secure: true,
    help: "Use an App Password from your Yahoo Account Security page, not your normal password." },
  { id: "icloud", label: "iCloud Mail", host: "smtp.mail.me.com", port: 587, secure: false,
    help: "Use an app-specific password from account.apple.com, not your Apple Account password." },
  { id: "outlook", label: "Microsoft 365 (work account)", host: "smtp.office365.com", port: 587, secure: false,
    help: "Works only if your Microsoft 365 admin has allowed SMTP sign-in with a password, which Microsoft is switching off. Outlook.com and Hotmail accounts can't be used." },
  { id: "other", label: "Other", host: "", port: 465, secure: true,
    help: "Your email provider lists these as the SMTP or outgoing mail server settings." },
] as const;

export type ProviderId = (typeof PROVIDERS)[number]["id"];

/** Providers that need an app password, not the account's normal password */
export const APP_PASSWORD_PROVIDERS: readonly string[] = ["gmail", "yahoo", "icloud"];

export const MAIL_PORTS = [465, 587, 25, 2525];

/** The public guide to setting up "Send from my own email" */
export const OWN_EMAIL_GUIDE_PATH = "/help/send-from-your-email";
