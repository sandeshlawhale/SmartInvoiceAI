# Smart Invoice AI: Setup Guide

How to run Smart Invoice AI on your own computer. For what the app does, see the [README](README.md).

## What you need
- **Node.js 20 or later**
- **MongoDB**: on your computer, or a free cloud database at [MongoDB Atlas](https://www.mongodb.com/atlas)
- **A Gemini API key** for the AI features: free at [Google AI Studio](https://aistudio.google.com/apikey)

Everything else (Google sign-in, emails, payments, GSTIN lookup) is optional. The app runs without it, with that feature switched off.

## 1. Install
```bash
npm install
```

## 2. Add your keys
```bash
cp .env.example .env
```
Open `.env` and fill it in. Every key in [.env.example](.env.example) has a comment saying what it's for and where to get it. In short:

| Key | Needed? | What it's for |
|---|---|---|
| `MONGODB_URI` | Required | The database |
| `NEXTAUTH_URL` | Required | The app's address, e.g. `http://localhost:3000`. Also used in emailed links |
| `NEXTAUTH_SECRET` | Required | Keeps sign-ins secure. Make one with `openssl rand -base64 32` |
| `GEMINI_API_KEY` | For AI | AI Auto Fill and the Invoice Reader |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional | "Continue with Google" |
| `ADMIN_EMAILS` | Optional | Who sees the Admin pages |
| `RESEND_API_KEY`, `RESEND_FROM` | Optional | Invoice emails of Free accounts (and Pro ones without their own email), and password reset emails |
| `EMAIL_ENCRYPTION_KEY` | For Pro emails | Locks the email passwords Pro users save to send from their own email |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Optional | Admins' invoice emails when they haven't saved their own email in the app, and password resets until Resend has a verified domain |
| `GSTIN_API_KEY` | Optional | Fills in a business's name and address from its GSTIN |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Optional | Buying Pro passes |
| `NODE_ENV` | Required | `development` on your computer, `production` when deployed |

## 3. Run it
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) and register an account.

### Try it with sample data
```bash
npm run db:seed-demo
```
This creates a demo account with a business profile, 10 customers, 10 products and six months of invoices. Log in with the email and password printed at the top of [scripts/seed-demo.mjs](scripts/seed-demo.mjs). It only runs against a local database, and running it again rebuilds the demo account from scratch.

---

## Setting up the optional features

### Google sign-in
1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials), create an **OAuth client ID** of type *Web application*.
2. Add the redirect URI `http://localhost:3000/api/auth/callback/google` (and your live site's equivalent).
3. Put the client ID and secret in `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. The Google button appears once both are set.

### Admins
Put your email in `ADMIN_EMAILS` (separate several with commas), then **sign in with Google** using that email. Admins must use Google, because it proves the email is theirs. Password sign-up and password reset are turned off for admin emails.

### Emails
How each email goes out:

| Who sends | Through | From |
|---|---|---|
| Admins who saved their own email | **Their own mailbox** (saved on the Email Template page) | Their own address |
| Other admins' invoices | **SMTP** in `.env` (your own mailbox), else Resend | Your mailbox, as "Business name via Smart Invoice AI" |
| Pro accounts that set up their own email | **Their own mailbox** (SMTP details they save) | Their own address |
| Free accounts, and Pro ones without their own email | **Resend** | `RESEND_FROM`, as "Business name via Smart Invoice AI" |
| Password reset emails | **Resend**, or SMTP until Resend is set up or while it uses `onboarding@resend.dev` | The app |

When an email goes out from the app's address, replies go to the business's own email: the seller's email on the invoice, else the business profile's, else the account's.

Every invoice email counts toward the plan's monthly limit (Free 20, Pro 300), however it's sent. Admins have no limit.

**Pro accounts' own email:**
1. Set `EMAIL_ENCRYPTION_KEY` to a random string (`openssl rand -base64 32`). Keep it secret and don't change it later, or users will have to enter their passwords again.
2. On the Admin → Plans page, the "Send from own email" switch says which plans get it. New installs start with it on for Pro only. On a database made before this feature, run `npm run db:update-email-plans` once: it sets Free to 20 emails and Pro to 300 with the switch on.
3. Users set it up on the **Email Template** page. A test email must go through before their details are saved. Only mail ports (465, 587, 25, 2525) and public mail servers are accepted.
4. When a Pro pass ends, the saved details are kept but not used, and emails go through Resend again until they renew.

**SMTP with Gmail:**
1. Turn on 2-Step Verification for the Google account.
2. Create an App Password at [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords).
3. Set `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_SECURE=true`, `SMTP_USER=<the Gmail address>` and `SMTP_PASS=<the App Password>`.

Gmail sends at most about 500 emails a day.

**Resend:**
1. Resend needs a domain you own: it can't send from a Gmail address. Add your domain at [resend.com/domains](https://resend.com/domains) and add the DNS records it shows you.
2. Create an API key at [resend.com/api-keys](https://resend.com/api-keys) and put it in `RESEND_API_KEY`.
3. Set `RESEND_FROM` to an address on that domain, e.g. `invoices@yourdomain.com`.

Resend's test address, `onboarding@resend.dev`, only delivers to the email your Resend account was made with. While you use it, invoice emails from Free accounts reach only that inbox, and password resets go through SMTP instead if it's set.

Until Resend is set up, Free accounts (and Pro ones without their own email) can't email invoices: the app asks them to download the PDF and send it themselves. Admins and Pro accounts sending from their own email are not affected.

### GSTIN lookup
Get a key at [gstinapi.in](https://www.gstinapi.in/register) and put it in `GSTIN_API_KEY`. Without it, typing a GSTIN fills in only the state.

### Payments (Razorpay)
1. In the [Razorpay dashboard](https://dashboard.razorpay.com), go to **Account & Settings → API keys** and create a key. Use **test mode** keys (`rzp_test_...`) while trying it out.
2. Put them in `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. The Buy buttons on the Billing page switch on.
3. Under **Webhooks**, add `https://<your site>/api/billing/webhook` with the events `order.paid`, `payment.captured`, `payment.failed` and `refund.processed`. Choose a secret and put it in `RAZORPAY_WEBHOOK_SECRET`. The webhook confirms a payment even if the buyer closes the tab. It needs a public address, so it won't reach `localhost`.

The plans themselves (prices, limits) are created on first use and can be changed on the Admin → Plans page.

---

## Commands
| Command | What it does |
|---|---|
| `npm run dev` | Runs the app for development |
| `npm run build` | Builds the app for production |
| `npm start` | Runs the production build |
| `npm run lint` | Checks the code |
| `npm run db:seed-demo` | Creates the demo account with sample data (local database only) |
| `npm run db:update-email-plans` | One-off update for databases made before "send from own email": Free 20 emails, Pro 300 with its own email |
| `npm run db:update-invoice-index` | One-off database update for older installs, so each seller has its own invoice numbers |

## Project structure
```
app/            Pages and API routes (Next.js App Router)
  api/          The server: invoices, customers, products, AI, billing, admin, auth
  admin/        Admin pages
  invoice/      Invoice Generator, Invoice Tracker and Invoice Reader
  settings/     Business profiles, invoice design and email template
components/     Interface pieces, grouped by page
constants/      Text for the About page and others
hooks/          Shared React hooks
lib/            Shared logic: GST, invoice numbers, PDFs, emails, plans, payments
models/         Database models (Mongoose)
scripts/        Database scripts
store/          App state (zustand)
types/          TypeScript types
docs/           Screenshots for the README
```

## Troubleshooting

**Can't connect to MongoDB:** make sure MongoDB is running and `MONGODB_URI` is right. On Windows, use `127.0.0.1` in place of `localhost` if the connection hangs.

**AI Auto Fill fails:** check `GEMINI_API_KEY` and that the key still has quota.

**Invoice emails fail:** for Gmail, `SMTP_PASS` must be an App Password, not your normal password. For Resend, `RESEND_FROM` must be on a domain verified in Resend.

**Password reset emails don't arrive:** they need Resend or SMTP set up. Check the spam folder, and check that `NEXTAUTH_URL` is the address people open the app at, because the link is built from it.

**The Google button is missing:** both `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` must be set. Restart `npm run dev` after editing `.env`.

**Buy buttons are off on the Billing page:** set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
