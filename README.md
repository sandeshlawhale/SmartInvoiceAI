# Smart Invoice AI

**One sentence in, GST invoice out.** Smart Invoice AI is an invoice maker for Indian businesses. Describe a sale in plain words, and it builds a GST-ready invoice your customer can pay by UPI, then emails it, tracks the payment and adds it to your GST summary.

![Landing page](docs/screenshots/landing.webp)

> To run it on your own computer, see **[SETUP.md](SETUP.md)**.

---

## Who it's for

Freelancers, shops, studios and small businesses in India who need proper tax invoices (with CGST, SGST or IGST worked out correctly) without learning accounting software.

## What it does

### AI Auto Fill: an invoice from one sentence
Type something like *"2 jeans at 1500 each and 3 cotton shirts at 900 for Rohan Gupta, GSTIN 27XXXXX"* and AI (Google Gemini) fills in the customer, items, quantities, prices and GST. A live preview of the invoice sits next to the form and updates as you type.

![Invoice Generator](docs/screenshots/invoice-generator.webp)

### GST done for you
- CGST + SGST for sales within your state, IGST for sales to other states, worked out from the place of supply
- Reverse charge, GSTIN on both sides, and the amount in words
- **GSTIN lookup:** type a GSTIN and the business name and address fill themselves in
- A separate invoice number series for each seller, following the Indian financial year, starting with the business's own prefix (e.g. `ST/26-27/001` for Sharma Traders; editable, up to 5 letters or numbers)

### Invoices your customer can pay
- A **UPI QR code** on every invoice, already set to the amount
- Bank details, Terms & Conditions, signature and logo
- Print-ready **A4 and A5 PDFs**
- Invoices in **rupees or US dollars**, converted at the live exchange rate

### Your own invoice design
Pick a template, then change the colours, fonts, logo, header, footer and which sections show. Each business profile keeps its own design, and every invoice remembers the design it was made with.

![Customize Invoice](docs/screenshots/customize-invoice.webp)

### Invoice Tracker
Every invoice in one list, with its status: **Draft, Sent, Partially paid, Paid, Overdue or Cancelled**. Record payments as they come in, including split payments with the date each part was paid.

![Invoice Tracker](docs/screenshots/invoices.webp)

### Email invoices in one click
Send the invoice PDF straight to the customer from the app.
- **Free:** emails show **your business name** as the sender ("Sharma Traders via Smart Invoice AI"), and when the customer clicks Reply it goes to **your own email**.
- **Pro:** send from **your own email address** (Gmail, Outlook, Zoho, Hostinger, GoDaddy or any other). Enter your details once, the app sends a test email, and from then on invoices go out from you and show up in your own Sent folder. Your password is stored encrypted.

Write your email once as a template with variables such as `{{invoiceNumber}}` and `{{businessName}}`, and preview it before sending.

![Email Template](docs/screenshots/email-settings.webp)

### Dashboard
Totals for invoices, money received, this month's sales and GST collected this year, a six-month sales trend, a GST summary and your latest invoices. Export it all as a PDF.

![Dashboard](docs/screenshots/dashboard.webp)

### Customers and products
Save customers (with GSTIN, address and email) and products (with price, HSN/SAC code and GST rate) once, then pick them while making an invoice. Products can be **packages** of several items, and **services can have a duration**, so the end date fills itself in.

![Customers](docs/screenshots/customers.webp)
![Products](docs/screenshots/products.webp)

### Several businesses in one account
Add more than one business profile (each with its own GSTIN, bank details, invoice numbers and design) and choose which one an invoice is from.

### Plans and billing
| | Free | Pro |
|---|---|---|
| Invoices a month | 30 | Unlimited |
| Emails a month | 20 | 300 |
| Send from your own email | – | ✓ |
| AI Auto Fill a month | 20 | 300 |
| Price | ₹0 | ₹299 per month |

These are the starting plans; admins can change prices and limits, and add plans, on the Admin → Plans page.

Pro is bought as a one-time pass on the Billing page, paid with **Razorpay** (UPI, cards and netbanking). There's no auto-renewal. Usage is shown in the account menu, and the app tells you when a limit is reached.

![Billing](docs/screenshots/billing.webp)

### Accounts
- Sign up with email and password, or **Continue with Google**
- **Forgot password:** get a reset link by email that works once, for one hour
- Light and dark themes

![Login](docs/screenshots/login.webp)

### Admin pages
The app's owners (listed in `ADMIN_EMAILS`) get Admin pages to see all accounts and their usage, create and edit plans, and give a plan to an account, for example a paid plan agreed by email, which ends after 31 days.

---

## Coming soon
- **Invoice Reader:** make an invoice from a photo of a bill (the page is in the app, switched off for now)
- PDF bills in the Invoice Reader
- Team collaboration
- Mobile app

## Built with
- **Next.js 14** (App Router) and **TypeScript**
- **Tailwind CSS** with Radix UI components, and **next-themes** for dark mode
- **MongoDB** with Mongoose
- **NextAuth.js** for email/password and Google sign-in
- **Google Gemini** for AI Auto Fill and the Invoice Reader, with **Tesseract.js** for reading images
- **Resend** and **Nodemailer (SMTP)** for emails
- **Razorpay** for payments
- **Recharts** for charts, **jsPDF** and **html2canvas** for PDFs, **qrcode** for UPI QR codes
- **react-hook-form** and **zod** for forms, **zustand** for app state

## Pages
| Page | What it's for |
|---|---|
| `/` | Landing page, with pricing and FAQ |
| `/about`, `/contact` | About the app and its roadmap; contact |
| `/terms`, `/privacy`, `/refund-policy` | Policy pages |
| `/help/send-from-your-email` | Public guide: connecting Gmail, Zoho, Hostinger, GoDaddy, Yahoo, iCloud and other email accounts |
| `/login`, `/register`, `/forgot-password`, `/reset-password` | Accounts |
| `/dashboard` | Totals, sales trend and GST summary |
| `/invoice/generator` | Make an invoice (with AI Auto Fill) |
| `/invoice` | Invoice Tracker: all invoices, payments and emails |
| `/invoice/reader` | Invoice Reader (coming soon) |
| `/customers`, `/products` | Saved customers and products |
| `/settings` | Business profiles |
| `/settings/customize` | Invoice design |
| `/settings/email` | Email template |
| `/billing` | Plans and Pro passes |
| `/admin` | Admin: overview, accounts and plans |

## Author
Made by **Sandesh Lawhale**: [GitHub](https://github.com/sandeshlawhale) · [LinkedIn](https://linkedin.com/in/sandeshlawhale) · [Portfolio](https://sandeshlawhale.com)
