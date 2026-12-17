// The free plan is shown as a tax invoice: each line is something included in it.
// A line with `limit` shows that limit of the free plan, as set by the admins, as its quantity.
export const FREE_PLAN = {
    invoiceNumber: "FREE/26-27/001",
    lines: [
        { name: "Tax invoices", detail: "GST-ready, numbered by financial year", qty: "30 / month", limit: "invoicesPerMonth" },
        { name: "AI Auto Fill", detail: "An invoice from one plain sentence", qty: "Included", limit: "aiFillsPerMonth" },
        { name: "GST worked out", detail: "CGST, SGST or IGST, HSN codes, amount in words", qty: "Included" },
        { name: "Your design", detail: "Classic, Modern or Minimal, with logo and signature", qty: "Included" },
        { name: "Getting paid", detail: "UPI QR, payment schedules and payments received", qty: "Included" },
        { name: "Sending", detail: "PDF, print, and email from your own template", qty: "Included", limit: "emailsPerMonth", unit: "emails" },
        { name: "Records", detail: "Customers, products and several seller profiles", qty: "Included" },
        { name: "Dashboard", detail: "Sales, money received and a GST summary", qty: "Included" },
    ],
};
