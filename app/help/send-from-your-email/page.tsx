import type { Metadata } from "next";
import { AlertTriangle, ArrowUpRight, Lock, Receipt, ShieldCheck } from "lucide-react";
import { fontVariables } from "@/components/landing/fonts";
import { FormLabel } from "@/components/landing/section";
import { SettingsSlip, type SlipRow } from "@/components/help/settings-slip";
import { APP_PASSWORD_PROVIDERS, PROVIDERS, type ProviderId } from "@/lib/email-providers";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Send invoices from your own email · Smart Invoice AI",
  description:
    "How to connect Gmail, Zoho, Hostinger, GoDaddy, Yahoo, iCloud and other email accounts to Smart Invoice AI, with the exact settings for each.",
};

/*
 * Every setting here was checked against the provider's own help pages in
 * December 2026. The server, port and SSL values come from lib/email-providers,
 * the same list the app's form fills in, so the two can't disagree.
 */

/** A link to a provider's own page, opening in a new tab. The page has no other links. */
function Ext({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-baseline gap-0.5 font-medium text-link underline decoration-link/30 underline-offset-4 transition-colors hover:decoration-link focus:outline-none focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring"
    >
      {children}
      <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 self-center" />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

function preset(id: ProviderId) {
  return PROVIDERS.find((p) => p.id === id)!;
}

/** The rows of a provider's slip, in the order of the app's form */
function slip(id: ProviderId, password: string, passwordNote?: string): SlipRow[] {
  const p = preset(id);
  return [
    { field: "Email provider", value: p.label },
    { field: "Email address", value: "Your full email address", note: "e.g. you@yourbusiness.com" },
    { field: APP_PASSWORD_PROVIDERS.includes(id) ? "App Password" : "Password", value: password, note: passwordNote },
    { field: "Mail server (SMTP)", value: p.host, copy: true },
    { field: "Port", value: String(p.port), copy: true },
    { field: "SSL/TLS from the start", value: p.secure ? "On" : "Off", note: p.secure ? undefined : "The connection is still encrypted: it switches to TLS after connecting" },
  ];
}

function Steps({ children }: { children: React.ReactNode }) {
  return (
    <ol className="space-y-3 text-[16px] leading-relaxed [counter-reset:step]">
      {children}
    </ol>
  );
}

function Step({ children }: { children: React.ReactNode }) {
  return (
    <li className="relative pl-10 [counter-increment:step] before:absolute before:left-0 before:top-0.5 before:grid before:h-7 before:w-7 before:place-items-center before:rounded-full before:border before:font-ledger before:text-xs before:font-medium before:text-muted-foreground before:content-[counter(step)]">
      {children}
    </li>
  );
}

function Note({ tone = "info", children }: { tone?: "info" | "warn"; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "flex gap-3 rounded-xl p-4 text-[15px] leading-relaxed",
        tone === "warn" ? "bg-bad-bg text-bad" : "bg-info-bg text-info"
      )}
    >
      {tone === "warn" ? (
        <AlertTriangle aria-hidden="true" className="mt-1 h-4 w-4 shrink-0" />
      ) : (
        <ShieldCheck aria-hidden="true" className="mt-1 h-4 w-4 shrink-0" />
      )}
      <div className="min-w-0 [&_a]:text-current">{children}</div>
    </div>
  );
}

function Provider({
  id,
  name,
  works,
  children,
}: {
  id: string;
  name: string;
  /** Short line under the name */
  works: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-8 border-t pt-12">
      <h2 id={`${id}-title`} className="font-display text-[30px] font-bold leading-tight tracking-[-0.03em] sm:text-[34px]">
        {name}
      </h2>
      <p className="mt-2 text-[15px] text-muted-foreground">{works}</p>
      <div className="mt-6 space-y-6">{children}</div>
    </section>
  );
}

const INDEX = [
  { id: "gmail", name: "Gmail" },
  { id: "zoho", name: "Zoho Mail" },
  { id: "hostinger", name: "Hostinger" },
  { id: "godaddy", name: "GoDaddy" },
  { id: "yahoo", name: "Yahoo" },
  { id: "icloud", name: "iCloud" },
  { id: "microsoft", name: "Outlook & Microsoft 365" },
  { id: "other", name: "Other providers" },
  { id: "problems", name: "If it doesn't work" },
];

const PROBLEMS = [
  {
    message: "Your email or password was not accepted.",
    fix: "Most providers need an app password for outside apps, not your normal password: see your provider above. Type it without spaces. If you changed your Google or Apple password, your old app password stopped working: create a new one.",
  },
  {
    message: "Couldn't connect to your mail server.",
    fix: "Check the mail server name for typing mistakes, and the port: 465 with SSL/TLS on, or 587 with it off.",
  },
  {
    message: "Couldn't make a secure connection.",
    fix: "The port and the SSL/TLS box don't match. Use 465 with SSL/TLS on, or 587 with it off.",
  },
  {
    message: "Your mail server refused the sender or recipient address.",
    fix: "Leave \"Send from\" empty so it matches your email address. Most providers only let you send from the address you sign in with.",
  },
  {
    message: "That mail server address isn't allowed.",
    fix: "Use your provider's public outgoing (SMTP) server. For safety, Smart Invoice AI doesn't connect to private or local network addresses.",
  },
  {
    message: "Too many tries. Please wait a few minutes.",
    fix: "Each try sends a test email, so they're limited to 5 every 15 minutes. Wait, then try again.",
  },
];

export default function SendFromYourEmailGuide() {
  return (
    <div className={`${fontVariables} min-h-screen bg-background text-foreground`}>
      <header className="mx-auto flex w-full max-w-[760px] items-center gap-2.5 px-5 pt-8 sm:px-8">
        <span aria-hidden="true" className="grid h-7 w-7 place-items-center rounded-[7px] bg-primary text-primary-foreground">
          <Receipt className="h-4 w-4" />
        </span>
        <span className="text-[15px] font-semibold tracking-tight">Smart Invoice AI</span>
        <span className="ml-auto font-ledger text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Help</span>
      </header>

      <main className="mx-auto w-full max-w-[760px] px-5 pb-24 pt-12 sm:px-8 md:pt-16">
        <FormLabel>Pro · Email</FormLabel>
        <h1 className="mt-6 font-display text-[40px] font-extrabold leading-[1.02] tracking-[-0.04em] sm:text-[54px]">
          Send invoices from your own email
        </h1>
        <p className="mt-5 max-w-[60ch] text-[18px] leading-relaxed text-muted-foreground">
          With Pro, your invoice emails can come from your own address, such as you@yourbusiness.com, and show up in
          your own Sent folder. Find your email provider below and copy its settings into the app, box by box.
        </p>

        <section aria-labelledby="how-title" className="mt-12 rounded-2xl border bg-canvas p-6 dark:bg-card sm:p-8">
          <h2 id="how-title" className="font-ledger text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
            In the app
          </h2>
          <div className="mt-5">
            <Steps>
              <Step>
                Open <strong>Email Template</strong> in the sidebar.
              </Step>
              <Step>
                Under <strong>Send from my own email</strong>, click <strong>Use my own email</strong>.
              </Step>
              <Step>Pick your email provider, then enter your email address and password, as your provider&apos;s section below says.</Step>
              <Step>
                Click <strong>Send test email and save</strong>. Your details are saved only if the test email goes
                through: look for &quot;Test email from Smart Invoice AI&quot; in your inbox.
              </Step>
            </Steps>
          </div>
        </section>

        <nav aria-label="Providers" className="mt-10">
          <p className="font-ledger text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">Jump to</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {INDEX.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  className="inline-flex min-h-[40px] items-center rounded-full border px-4 text-sm transition-colors hover:bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {item.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-14 space-y-14">
          <Provider id="gmail" name="Gmail and Google Workspace" works="Works with an App Password.">
            <p className="text-[16px] leading-relaxed">
              Google doesn&apos;t let outside apps use your normal password. You create an <strong>App Password</strong>:
              a 16-character code just for Smart Invoice AI.
            </p>
            <Steps>
              <Step>
                Turn on <strong>2-Step Verification</strong> for your Google Account, if it isn&apos;t on already. It&apos;s
                under &quot;How you sign in to Google&quot; on your{" "}
                <Ext href="https://myaccount.google.com/security">Google Account security page</Ext>.
              </Step>
              <Step>
                Open <Ext href="https://myaccount.google.com/apppasswords">App Passwords</Ext>, type a name such as
                &quot;Smart Invoice AI&quot; and click <strong>Create</strong>.
              </Step>
              <Step>Copy the 16-character code Google shows. You won&apos;t see it again.</Step>
              <Step>In the app, enter your Gmail address, and paste the code as the password, without spaces.</Step>
            </Steps>
            <SettingsSlip title="Gmail" rows={slip("gmail", "Your 16-character App Password", "Not your normal Google password")} />
            <Note>
              <p>
                <strong>Don&apos;t see App Passwords?</strong> Google doesn&apos;t offer them when 2-Step Verification is
                set up with security keys only, when your account has Advanced Protection, or on some work and school
                accounts. For a Google Workspace account, ask your Workspace admin.
              </p>
              <p className="mt-2">
                Changing your Google password cancels your App Passwords: create a new one and update it in the app.
              </p>
              <p className="mt-2">
                Google allows about 500 emails a day from a personal Gmail account, and 2,000 a day from Google
                Workspace. More in{" "}
                <Ext href="https://support.google.com/accounts/answer/185833">Google&apos;s App Password help</Ext>.
              </p>
            </Note>
          </Provider>

          <Provider id="zoho" name="Zoho Mail" works="Works with your password, or an App Password if two-factor sign-in is on.">
            <Steps>
              <Step>
                Find your server name. Personal and free accounts use <strong className="font-ledger">smtp.zoho.com</strong>.
                Paid Zoho plans with your own domain use <strong className="font-ledger">smtppro.zoho.com</strong>. Zoho
                also shows the exact server for your account in its mail settings, which matters if your account is
                in another region, such as India.
              </Step>
              <Step>
                If you&apos;ve turned on two-factor sign-in, create an App Password in{" "}
                <Ext href="https://accounts.zoho.com/home#security/app_password">Zoho Accounts → Security → App Passwords</Ext>.
                Enter it without spaces.
              </Step>
              <Step>
                In the app, pick <strong>Zoho Mail</strong>. If your server is different from the one filled in, click{" "}
                <strong>Show server settings</strong> and change it.
              </Step>
            </Steps>
            <SettingsSlip title="Zoho" rows={slip("zoho", "Your Zoho password", "Or your App Password, if two-factor sign-in is on")} />
            <Note tone="warn">
              <p>
                Zoho&apos;s Forever Free plan doesn&apos;t include outside email apps (IMAP and POP). If the test email
                fails on the free plan, a paid Zoho plan may be needed. Details in{" "}
                <Ext href="https://www.zoho.com/mail/help/zoho-smtp.html">Zoho&apos;s SMTP help</Ext>.
              </p>
            </Note>
          </Provider>

          <Provider id="hostinger" name="Hostinger Email" works="Works with your mailbox password.">
            <Steps>
              <Step>In the app, pick <strong>Hostinger Email</strong>.</Step>
              <Step>Enter your full email address and the password of that mailbox.</Step>
            </Steps>
            <SettingsSlip title="Hostinger" rows={slip("hostinger", "Your mailbox password")} />
            <Note>
              <p>
                If port 465 doesn&apos;t work, try port 587 with SSL/TLS off. Settings from{" "}
                <Ext href="https://www.hostinger.com/support/1575756-how-to-get-email-account-configuration-details-for-hostinger-email/">
                  Hostinger&apos;s email help
                </Ext>
                .
              </p>
            </Note>
          </Provider>

          <Provider id="godaddy" name="GoDaddy Professional Email" works="Works with your mailbox password.">
            <Steps>
              <Step>In the app, pick <strong>GoDaddy Professional Email</strong>.</Step>
              <Step>Enter your full email address and its password.</Step>
            </Steps>
            <SettingsSlip title="GoDaddy" rows={slip("godaddy", "Your email password")} />
            <Note>
              <p>
                These settings are for <strong>Professional Email powered by Titan</strong>, from{" "}
                <Ext href="https://www.godaddy.com/help/set-up-third-party-plugins-or-websites-using-smtp-settings-42788">
                  GoDaddy&apos;s help
                </Ext>
                . If your GoDaddy email is <strong>Microsoft 365 from GoDaddy</strong>, read{" "}
                <a href="#microsoft" className="font-medium underline underline-offset-4">
                  Outlook &amp; Microsoft 365
                </a>{" "}
                instead.
              </p>
            </Note>
          </Provider>

          <Provider id="yahoo" name="Yahoo Mail" works="Works with an App Password.">
            <Steps>
              <Step>
                Open your <Ext href="https://login.yahoo.com/account/security">Yahoo Account Security page</Ext>.
              </Step>
              <Step>
                Under <strong>External connections</strong>, click <strong>Create app password</strong>, name it
                &quot;Smart Invoice AI&quot; and copy the password.
              </Step>
              <Step>In the app, pick <strong>Yahoo Mail</strong>, then enter your Yahoo address and the app password.</Step>
            </Steps>
            <SettingsSlip title="Yahoo" rows={slip("yahoo", "Your Yahoo app password", "Not your normal Yahoo password")} />
            <Note>
              <p>
                Yahoo doesn&apos;t offer app passwords on every account. Use a browser you&apos;ve been signed in to
                for a few days, not a private window. More in{" "}
                <Ext href="https://help.yahoo.com/kb/SLN15241.html">Yahoo&apos;s app password help</Ext>.
              </p>
            </Note>
          </Provider>

          <Provider id="icloud" name="iCloud Mail" works="Works with an app-specific password.">
            <Steps>
              <Step>
                Sign in at <Ext href="https://account.apple.com">account.apple.com</Ext>. Your Apple Account needs
                two-factor authentication.
              </Step>
              <Step>
                Go to <strong>Sign-In and Security</strong>, then <strong>App-Specific Passwords</strong>, and generate
                one named &quot;Smart Invoice AI&quot;.
              </Step>
              <Step>
                In the app, pick <strong>iCloud Mail</strong>, then enter your full iCloud address (such as
                you@icloud.com) and the app-specific password.
              </Step>
            </Steps>
            <SettingsSlip title="iCloud" rows={slip("icloud", "Your app-specific password", "Not your Apple Account password")} />
            <Note>
              <p>
                Changing your Apple Account password cancels app-specific passwords: create a new one and update it in
                the app. More in{" "}
                <Ext href="https://support.apple.com/en-us/102654">Apple&apos;s help</Ext>.
              </p>
            </Note>
          </Provider>

          <Provider id="microsoft" name="Outlook and Microsoft 365" works="Usually doesn't work: Microsoft is turning off password sign-in for outside apps.">
            <Note tone="warn">
              <p>
                <strong>Outlook.com, Hotmail and Live accounts can&apos;t be used.</strong> Microsoft requires its own
                sign-in method for them, not a password, as{" "}
                <Ext href="https://support.microsoft.com/en-us/office/pop-imap-and-smtp-settings-for-outlook-com-d088b986-291d-42b8-9564-9c414e2aa040">
                  Microsoft&apos;s settings page
                </Ext>{" "}
                says.
              </p>
              <p className="mt-2">
                <strong>Microsoft 365 work accounts</strong> work only if your admin allows SMTP sign-in with a
                password (&quot;SMTP AUTH&quot;). Microsoft is switching it off by default for existing organizations
                at the end of December 2026 and will remove it later:{" "}
                <Ext href="https://techcommunity.microsoft.com/blog/exchange/updated-exchange-online-smtp-auth-basic-authentication-deprecation-timeline/4489835">
                  Microsoft&apos;s announcement
                </Ext>
                .
              </p>
            </Note>
            <p className="text-[16px] leading-relaxed">
              If your admin has turned it on, pick <strong>Microsoft 365 (work account)</strong> and enter your work
              email and password. Otherwise, use another provider, or keep sending through Smart Invoice AI.
            </p>
            <SettingsSlip title="Microsoft 365" rows={slip("outlook", "Your Microsoft 365 password", "Only if your admin allows SMTP sign-in")} />
          </Provider>

          <Provider id="other" name="Other providers" works="Most email providers work, with the settings from their help pages.">
            <Steps>
              <Step>
                Search your provider&apos;s help for <strong>&quot;SMTP settings&quot;</strong> or{" "}
                <strong>&quot;outgoing mail server&quot;</strong>. Note the server name and port.
              </Step>
              <Step>
                In the app, pick <strong>Other</strong>, then enter your email address, password, server and port.
              </Step>
              <Step>
                Tick <strong>SSL/TLS from the start</strong> for port 465. Leave it off for 587: the connection still
                switches to an encrypted one.
              </Step>
            </Steps>
            <SettingsSlip
              title="Other"
              rows={[
                { field: "Email provider", value: "Other" },
                { field: "Email address", value: "Your full email address" },
                { field: "Password", value: "Your email password", note: "Or an app password, if your provider uses them" },
                { field: "Mail server (SMTP)", value: "From your provider", note: "e.g. smtp.yourprovider.com" },
                { field: "Port", value: "465 or 587", note: "25 and 2525 also work, if your provider uses them" },
                { field: "SSL/TLS from the start", value: "On for 465, off for 587" },
              ]}
            />
            <Note>
              <p>
                Smart Invoice AI always sends over an encrypted connection, so providers without SSL or TLS can&apos;t be
                used.
              </p>
            </Note>
          </Provider>

          <section id="problems" aria-labelledby="problems-title" className="scroll-mt-8 border-t pt-12">
            <h2 id="problems-title" className="font-display text-[30px] font-bold leading-tight tracking-[-0.03em] sm:text-[34px]">
              If it doesn&apos;t work
            </h2>
            <p className="mt-2 text-[15px] text-muted-foreground">What each message in the app means, and what to do.</p>
            <dl className="mt-6 divide-y rounded-2xl border">
              {PROBLEMS.map((problem) => (
                <div key={problem.message} className="p-5">
                  <dt className="font-medium">&quot;{problem.message}&quot;</dt>
                  <dd className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">{problem.fix}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section aria-labelledby="safe-title" className="rounded-2xl border bg-canvas p-6 dark:bg-card sm:p-8">
            <h2 id="safe-title" className="flex items-center gap-2 font-display text-[22px] font-bold tracking-[-0.02em]">
              <Lock aria-hidden="true" className="h-5 w-5" />
              Your password stays safe
            </h2>
            <ul className="mt-4 space-y-2.5 text-[15px] leading-relaxed">
              <li>It&apos;s stored encrypted, and it&apos;s never shown again, not even to you.</li>
              <li>It&apos;s used only to send the invoice emails you send.</li>
              <li>
                An app password works only for email, and you can cancel it at any time on your provider&apos;s
                security page, without changing your main password.
              </li>
              <li>
                Remove your details at any time with <strong>Remove</strong> on the Email Template page. Your emails
                then go out through Smart Invoice AI again.
              </li>
              <li>
                Each email counts toward your plan&apos;s monthly email limit, and your provider&apos;s own daily limit
                still applies.
              </li>
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}
