/** How invoices look: set on the Customize Invoice page. */
export interface InvoiceDesign {
  logoUrl: string;
  signatureUrl: string;
  /** Empty: the header shows the seller's name */
  businessName: string;
  tagline: string;
  primaryColor: string;
  template: "classic" | "modern" | "minimal";
  paperSize: "a4" | "a5";
  headerLayout: "layout1" | "layout2" | "layout3";
  footerLayout: "layout1" | "layout2" | "layout3";
  showLogo: boolean;
  showBusinessName: boolean;
  showTagline: boolean;
  showPhone: boolean;
  showEmail: boolean;
  showWebsite: boolean;
  showAddress: boolean;
  showThankYou: boolean;
  showNotes: boolean;
  showWebsiteFooter: boolean;
  showSocialLinks: boolean;
  showPoweredBy: boolean;
  showHsn: boolean;
  showServiceDates: boolean;
  showPaymentDetails: boolean;
  showTerms: boolean;
  showSignature: boolean;
  showUpiQr: boolean;
  showAmountInWords: boolean;
  thankYouMessage: string;
  notes: string;
  website: string;
  socialLinks: string;
}

/**
 * The size sheets are laid out at. A5 is laid out at its real size. A4 is laid
 * out a little smaller than the paper and enlarged by 1.2 in PDFs and prints,
 * which gives larger text and still more room than A5.
 */
export const SHEET_WIDTH_MM = { a4: 175, a5: 148 };
export const SHEET_HEIGHT_MM = { a4: 247.5, a5: 210 };

export const DEFAULT_DESIGN: InvoiceDesign = {
  logoUrl: "",
  signatureUrl: "",
  businessName: "",
  tagline: "",
  primaryColor: "#3b82f6",
  template: "classic",
  paperSize: "a4",
  headerLayout: "layout1",
  footerLayout: "layout1",
  showLogo: true,
  showBusinessName: true,
  showTagline: true,
  showPhone: true,
  showEmail: true,
  showWebsite: true,
  showAddress: true,
  showThankYou: true,
  showNotes: true,
  showWebsiteFooter: true,
  showSocialLinks: true,
  showPoweredBy: true,
  showHsn: true,
  showServiceDates: true,
  showPaymentDetails: true,
  showTerms: true,
  showSignature: true,
  showUpiQr: true,
  showAmountInWords: true,
  thankYouMessage: "Thank you for your business!",
  notes: "",
  website: "",
  socialLinks: "",
};

const CHOICES: Partial<Record<keyof InvoiceDesign, string[]>> = {
  template: ["classic", "modern", "minimal"],
  paperSize: ["a4", "a5"],
  headerLayout: ["layout1", "layout2", "layout3"],
  footerLayout: ["layout1", "layout2", "layout3"],
};

const MAX_TEXT = 1000;
const MAX_IMAGE = 3 * 1024 * 1024; // characters of a data URL

function isValid(key: keyof InvoiceDesign, value: unknown): boolean {
  if (typeof value !== typeof DEFAULT_DESIGN[key]) return false;
  if (typeof value !== "string") return true;
  if (CHOICES[key]) return CHOICES[key]!.includes(value);
  if (key === "primaryColor") return /^#[0-9a-f]{6}$/i.test(value);
  if (key === "logoUrl" || key === "signatureUrl") {
    return value === "" || (value.length <= MAX_IMAGE && /^(data:image\/|https?:\/\/)/.test(value));
  }
  return value.length <= MAX_TEXT;
}

const KEYS = Object.keys(DEFAULT_DESIGN) as (keyof InvoiceDesign)[];

/** The settings in a request or database record, and the names of unusable ones. */
export function readDesign(source: unknown) {
  const values = (source || {}) as Record<string, unknown>;
  const given = KEYS.filter((key) => values[key] !== undefined && values[key] !== null);
  const valid = given.filter((key) => isValid(key, values[key]));
  return {
    design: Object.fromEntries(valid.map((key) => [key, values[key]])) as Partial<InvoiceDesign>,
    invalid: given.filter((key) => !valid.includes(key)),
  };
}

// Earlier versions filled these in, so they ended up on customers' invoices
const OLD_STOCK_TEXT: Partial<InvoiceDesign> = {
  notes: "Create professional invoices effortlessly with Smart Invoice AI.",
  website: "www.smartinvoice.ai",
  socialLinks: "@smartinvoiceai",
};

/** A saved design with the gaps filled in. */
export function completeDesign(saved: unknown): InvoiceDesign {
  const design = { ...DEFAULT_DESIGN, ...readDesign(saved).design };
  for (const key of ["notes", "website", "socialLinks"] as const) {
    if (design[key] === OLD_STOCK_TEXT[key]) design[key] = "";
  }
  return design;
}

const WHITE = "#ffffff";
export const INK = "#111827";
const READABLE = 4.5; // WCAG AA for small text

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((value) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const contrastWithWhite = (hex: string) => 1.05 / (luminance(hex) + 0.05);

/** Darkens a color until it can be read on white, and white can be read on it. */
function darkenToReadable(hex: string): string {
  let color = hex;
  while (contrastWithWhite(color) < READABLE) {
    color = `#${channels(color)
      .map((value) => Math.floor(value * 0.96).toString(16).padStart(2, "0"))
      .join("")}`;
  }
  return color;
}

/** A very light version of a color. */
const tintOf = (hex: string) =>
  `#${channels(hex)
    .map((value) => Math.round(255 - (255 - value) * 0.12).toString(16).padStart(2, "0"))
    .join("")}`;

/**
 * The brand color as it can be used on an invoice: `text` on white paper,
 * `fill` as a background with `onFill` on it, and `tint` behind dark text.
 */
export function brandColors(color: string) {
  const brand = /^#[0-9a-f]{6}$/i.test(color) ? color : DEFAULT_DESIGN.primaryColor;
  const text = darkenToReadable(brand);
  // Light colors such as yellow stay as they are and get dark text instead
  return contrastWithWhite(brand) < 3
    ? { text, fill: brand, onFill: INK, tint: tintOf(brand) }
    : { text, fill: text, onFill: WHITE, tint: tintOf(brand) };
}
