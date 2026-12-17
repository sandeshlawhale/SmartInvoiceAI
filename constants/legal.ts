/**
 * Who runs the service, for the policy pages. Razorpay checks these against
 * the KYC of the account, so they must match it exactly. Fill in `legalName`
 * and `address` before going live; empty values are left off the pages.
 */
export const BUSINESS = {
  brand: "Smart Invoice AI",
  /** The person or company named in the Razorpay account */
  legalName: "Sandesh Lawhale",
  /** Full postal address, one line */
  address: "",
  city: "Nagpur, Maharashtra, India",
  courts: "Nagpur, Maharashtra",
  replyWithin: "2 working days",
};

/** Change it whenever the terms or refund policy change; each payment records it. */
export const TERMS_VERSION = "2026-12-18";
export const TERMS_UPDATED = "18 December 2026";

/** How long after a payment a refund for a mistake can be asked for */
export const REFUND_WINDOW_DAYS = 7;

export const LEGAL_LINKS = [
  { name: "Terms", href: "/terms" },
  { name: "Refund policy", href: "/refund-policy" },
  { name: "Privacy", href: "/privacy" },
  { name: "Contact", href: "/contact" },
];
