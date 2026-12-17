// The free plan is shown as a tax invoice: each line is something included in it
export const FREE_PLAN = {
    invoiceNumber: "FREE/26-27/001",
    limit: "30 invoices a month",
    lines: [
        { name: "Tax invoices", detail: "GST-ready, numbered by financial year", qty: "30 / month" },
        { name: "AI Auto Fill", detail: "An invoice from one plain sentence", qty: "Included" },
        { name: "GST worked out", detail: "CGST, SGST or IGST, HSN codes, amount in words", qty: "Included" },
        { name: "Your design", detail: "Classic, Modern or Minimal, with logo and signature", qty: "Included" },
        { name: "Getting paid", detail: "UPI QR, payment schedules and payments received", qty: "Included" },
        { name: "Sending", detail: "PDF, print, and email from your own template", qty: "Included" },
        { name: "Records", detail: "Customers, products and several seller profiles", qty: "Included" },
        { name: "Dashboard", detail: "Sales, money received and a GST summary", qty: "Included" },
    ],
};

export const PRO_PLAN = {
    price: "₹299",
    period: "/ month",
    features: ["Unlimited invoices", "Advanced templates", "Export to Excel", "Priority support"],
};
