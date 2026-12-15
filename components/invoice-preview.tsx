"use client";

import { formatCurrency, formatDate } from "@/lib/utils";
import { Download, Printer } from "lucide-react";
import { useReactToPrint } from "react-to-print";
import { useRef } from "react";
import { GST_STATES, TaxType, localTaxName } from "@/lib/gst";
import { formatDuration, formatPeriod, toIncludedItem } from "@/lib/service-period";
import type { Duration, IncludedEntry } from "@/types";
import { IconAction } from "@/components/ui/icon-action";
import { FitSheet } from "@/components/invoice/fit-sheet";
import { PreviewDesk } from "@/components/invoice/preview-desk";

interface InvoiceItem {
  name: string;
  quantity: number;
  unit?: string;
  price: number;
  gst: number;
  total: number;
  hsnCode?: string;
  description?: string;
  duration?: Duration;
  startDate?: string;
  endDate?: string;
  includes?: IncludedEntry[];
}

export interface InvoiceCustomizationData {
  logoUrl?: string;
  signatureUrl?: string;
  businessName?: string;
  tagline?: string;
  primaryColor?: string;
  headerLayout?: string;
  footerLayout?: string;
  showLogo?: boolean;
  showBusinessName?: boolean;
  showTagline?: boolean;
  showPhone?: boolean;
  showEmail?: boolean;
  showWebsite?: boolean;
  showAddress?: boolean;
  showThankYou?: boolean;
  showNotes?: boolean;
  showWebsiteFooter?: boolean;
  showSocialLinks?: boolean;
  showPoweredBy?: boolean;
  thankYouMessage?: string;
  notes?: string;
  website?: string;
  socialLinks?: string;
}

interface InvoicePreviewProps {
  invoiceNumber?: string;
  invoiceDate?: string | Date;
  dueDate?: string | Date;
  seller?: {
    businessName?: string;
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    gstin?: string;
    phone?: string;
    email?: string;
    pan?: string;
    accountHolder?: string;
    bankName?: string;
    accountNumber?: string;
    ifscCode?: string;
    upiId?: string;
  };
  buyer?: {
    name?: string;
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    gstin?: string;
    phone?: string;
    email?: string;
    shippingAddress?: string;
  };
  items?: InvoiceItem[];
  subtotal?: number;
  totalGst?: number;
  grandTotal?: number;
  notes?: string;
  customField?: string;
  discountName?: string;
  discountDescription?: string;
  discountType?: "flat" | "percentage";
  discountValue?: number;
  taxType?: TaxType;
  placeOfSupply?: string;
  reverseCharge?: boolean;
  customization?: InvoiceCustomizationData;
  /** Off: only the bare sheet, for PDFs and for showing it inside a FitSheet */
  showActions?: boolean;
}

const getInitials = (name: string) => {
  if (!name) return "AI";
  const words = name.trim().split(/\s+/);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return words[0].slice(0, 2).toUpperCase();
};

export function InvoicePreview({
  invoiceNumber = "INV-001",
  invoiceDate,
  dueDate,
  seller,
  buyer,
  items = [],
  subtotal = 0,
  totalGst = 0,
  grandTotal = 0,
  notes,
  customField,
  discountName,
  discountDescription,
  discountType,
  discountValue = 0,
  taxType,
  placeOfSupply,
  reverseCharge,
  customization,
  showActions = true,
}: InvoicePreviewProps) {
  const invoiceRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    contentRef: invoiceRef,
    pageStyle: `
      @page {
        margin: 10mm;
      }
      @media print {
        body {
          background: #fff !important;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
      }
    `
  });

  const handleDownloadPDF = async () => {
    if (!invoiceRef.current) return;

    try {
      // Loaded on demand: the PDF libraries are large
      const { createInvoicePdf } = await import("@/lib/invoice-pdf");
      const pdf = await createInvoicePdf(invoiceRef.current);
      pdf.save(`invoice-${invoiceNumber.replace(/\//g, "-")}.pdf`);
    } catch (error) {
      console.error("Error generating PDF:", error);
    }
  };

  let discountAmount = 0;
  if (discountType && discountValue > 0) {
    if (discountType === "flat") {
      discountAmount = discountValue;
    } else if (discountType === "percentage") {
      discountAmount = (subtotal * discountValue) / 100;
    }
    discountAmount = Math.min(discountAmount, subtotal);
  }

  // Invoices made before the tax split was added have no taxType
  const isTaxInvoice = taxType === "intra" || taxType === "inter";
  const showGst = taxType !== "none";
  const rates = Array.from(new Set(items.map((item) => item.gst).filter((rate) => rate > 0)));
  // Name the rate in the totals only when the whole invoice uses one rate
  const rateLabel = (share: number) => (rates.length === 1 ? ` (${rates[0] / share}%)` : "");
  let taxLines: [string, number][] = [];
  if (showGst && !reverseCharge) {
    if (taxType === "intra") {
      taxLines = [
        [`CGST${rateLabel(2)}`, totalGst / 2],
        [`${localTaxName(placeOfSupply)}${rateLabel(2)}`, totalGst / 2],
      ];
    } else {
      taxLines = [[taxType === "inter" ? `IGST${rateLabel(1)}` : "GST Total", totalGst]];
    }
  }

  const paymentDetails = [
    ["Account name", seller?.accountHolder],
    ["Bank", seller?.bankName],
    ["Account no.", seller?.accountNumber],
    ["IFSC", seller?.ifscCode],
    ["UPI", seller?.upiId],
  ].filter(([, value]) => value);

  // Apply default branding settings if no customization object is present
  const defaultCustomization = {
    businessName: seller?.businessName || "Smart Invoice AI",
    primaryColor: "#3b82f6",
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
    thankYouMessage: "Thank you for your business!",
    notes: "Create professional invoices effortlessly with Smart Invoice AI.",
    website: "www.smartinvoice.ai",
    socialLinks: "@smartinvoiceai",
    logoUrl: "",
    signatureUrl: "",
    tagline: "",
  };

  const c = {
    ...defaultCustomization,
    ...customization,
    // Without a name of its own, the header uses the seller's
    businessName: customization?.businessName?.trim() || defaultCustomization.businessName,
  };

  const renderHeader = () => {
    const logoNode = c.showLogo && (
      <div className="shrink-0">
        {c.logoUrl ? (
          <img
            src={c.logoUrl}
            alt="Logo"
            className="max-h-10 max-w-[100px] object-contain rounded"
          />
        ) : (
          <div
            className="flex items-center justify-center rounded text-white font-bold text-xs"
            style={{
              backgroundColor: c.primaryColor,
              width: "36px",
              height: "36px",
            }}
          >
            {getInitials(c.businessName)}
          </div>
        )}
      </div>
    );

    const titleNode = (
      <div className="shrink-0 whitespace-nowrap text-right">
        <h1
          className="text-base font-extrabold tracking-wider uppercase"
          style={{ color: c.primaryColor }}
        >
          {isTaxInvoice ? "Tax Invoice" : "Invoice"}
        </h1>
        <p className="text-[11px] font-bold text-gray-500">#{invoiceNumber}</p>
        {invoiceDate && (
          <p className="text-gray-600 text-[9px] mt-0.5">
            <span className="font-semibold">Date:</span> {formatDate(invoiceDate)}
          </p>
        )}
        {dueDate && (
          <p className="text-gray-600 text-[9px]">
            <span className="font-semibold">Due:</span> {formatDate(dueDate)}
          </p>
        )}
      </div>
    );

    if (c.headerLayout === "layout2") {
      // Layout 2: Business Name, INVOICE (No logo)
      return (
        <div className="flex justify-between items-start gap-4 border-b border-gray-200 pb-1">
          <div>
            {c.showBusinessName && (
              <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wide">
                {c.businessName}
              </h2>
            )}
            {c.showTagline && c.tagline && (
              <p className="text-[10px] text-gray-500 italic mt-0.5">{c.tagline}</p>
            )}
          </div>
          {titleNode}
        </div>
      );
    }

    if (c.headerLayout === "layout3") {
      // Layout 3: Logo, Business Name, Tagline, INVOICE
      return (
        <div className="flex flex-col border-b border-gray-200 pb-1.5 space-y-1">
          <div className="flex justify-between items-start gap-4">
            <div className="space-y-1">
              {logoNode}
              <div>
                {c.showBusinessName && (
                  <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wide">
                    {c.businessName}
                  </h2>
                )}
                {c.showTagline && c.tagline && (
                  <p className="text-[10px] text-gray-500 italic mt-0.5">{c.tagline}</p>
                )}
              </div>
            </div>
            {titleNode}
          </div>
        </div>
      );
    }

    // Default Layout 1: Logo on Left, Business Name & INVOICE on Right
    return (
      <div className="flex justify-between items-start gap-4 border-b border-gray-200 pb-1">
        <div className="flex items-center gap-3">
          {logoNode}
          {c.showBusinessName && (
            <div>
              <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wide">
                {c.businessName}
              </h2>
              {c.showTagline && c.tagline && (
                <p className="text-[10px] text-gray-500 italic mt-0.5">{c.tagline}</p>
              )}
            </div>
          )}
        </div>
        {titleNode}
      </div>
    );
  };

  const renderFooter = () => {
    const thankYouNode = c.showThankYou && c.thankYouMessage && (
      <p className="text-[10px] font-semibold text-gray-800">{c.thankYouMessage}</p>
    );

    const notesNode = c.showNotes && c.notes && (
      <p className="text-[9px] text-gray-500 italic leading-snug">
        <span className="font-bold not-italic mr-1 text-gray-600">Note:</span>
        {c.notes}
      </p>
    );

    const websiteNode = c.showWebsiteFooter && c.website && (
      <p className="text-[10px] font-bold" style={{ color: c.primaryColor }}>
        {c.website}
      </p>
    );

    const socialNode = c.showSocialLinks && c.socialLinks && (
      <p className="text-[9px] text-gray-500">{c.socialLinks}</p>
    );

    const poweredByNode = c.showPoweredBy && (
      <div className="text-center text-[8px] text-gray-400 pt-1 border-t border-gray-100 w-full">
        Powered by <span className="font-bold text-gray-500">Smart Invoice AI</span>
      </div>
    );

    let footerContent;

    if (c.footerLayout === "layout2") {
      footerContent = (
        <div className="flex flex-col space-y-0.5">
          {notesNode}
          {websiteNode}
        </div>
      );
    } else if (c.footerLayout === "layout3") {
      footerContent = (
        <div className="flex flex-col space-y-0.5">
          <div className="flex justify-between items-center">
            {thankYouNode}
            {websiteNode}
          </div>
          {socialNode}
        </div>
      );
    } else {
      footerContent = (
        <div className="flex justify-between items-center">
          {thankYouNode}
          {websiteNode}
        </div>
      );
    }

    return (
      <div data-pdf-keep className="pt-3 pb-3 w-full flex flex-col gap-1.5">
        <div className="h-[2px] w-full mb-1" style={{ backgroundColor: c.primaryColor }} />
        {footerContent}
        {poweredByNode}
      </div>
    );
  };

  // Helper check for seller details rendering based on toggles
  const hasSellerDetails =
    (seller?.businessName && c.showBusinessName) ||
    (seller?.address && c.showAddress) ||
    (seller?.city && c.showAddress) ||
    (seller?.phone && c.showPhone) ||
    (seller?.email && c.showEmail) ||
    (c.website && c.showWebsite);

  const sheet = (
    <>
        {/* Header Section */}
        {renderHeader()}

        {/* Customer & Seller Details */}
        <div className="grid grid-cols-2 gap-4 pt-1">
          {/* Left: Customer (Bill To) */}
          <div className="text-left space-y-0.5">
            <h3 className="text-[8px] font-extrabold uppercase tracking-wider text-gray-400">
              Bill To
            </h3>
            {buyer?.name && (
              <p className="font-bold text-[10px] capitalize text-gray-900">
                {buyer.name}
              </p>
            )}
            {buyer?.address && (
              <p className="text-gray-700 leading-tight">{buyer.address}</p>
            )}
            {(buyer?.city || buyer?.state || buyer?.pincode) && (
              <p className="text-gray-700 leading-tight">
                {[
                  buyer.city,
                  buyer.state
                    ? buyer.city
                      ? `, ${buyer.state}`
                      : buyer.state
                    : "",
                  buyer.pincode ? ` - ${buyer.pincode}` : "",
                ]
                  .filter(Boolean)
                  .join("")}
              </p>
            )}
            {buyer?.gstin && (
              <p className="text-gray-600 font-medium">GSTIN: {buyer.gstin}</p>
            )}
            {buyer?.phone && <p className="text-gray-600">Ph: {buyer.phone}</p>}
            {buyer?.email && <p className="text-gray-600">{buyer.email}</p>}
            {buyer?.shippingAddress && (
              <p className="whitespace-pre-line text-gray-700 leading-tight">
                <span className="font-semibold">Deliver to:</span> {buyer.shippingAddress}
              </p>
            )}
            {isTaxInvoice && placeOfSupply && (
              <p className="text-gray-600">
                Place of Supply: {GST_STATES[placeOfSupply]} ({placeOfSupply})
              </p>
            )}
            {isTaxInvoice && (
              <p className="text-gray-600">Reverse Charge: {reverseCharge ? "Yes" : "No"}</p>
            )}
          </div>

          {/* Right: Seller (From) */}
          <div className="text-right space-y-0.5">
            {hasSellerDetails && (
              <>
                <h3 className="text-[8px] font-extrabold uppercase tracking-wider text-gray-400">
                  From
                </h3>
                {c.showBusinessName && seller?.businessName && (
                  <p className="font-bold text-[10px] capitalize text-gray-900">
                    {seller.businessName}
                  </p>
                )}
                {c.showAddress && seller?.address && (
                  <p className="text-gray-700 leading-tight">{seller.address}</p>
                )}
                {c.showAddress && (seller?.city || seller?.state || seller?.pincode) && (
                  <p className="text-gray-700 leading-tight">
                    {[
                      seller.city,
                      seller.state
                        ? seller.city
                          ? `, ${seller.state}`
                          : seller.state
                        : "",
                      seller.pincode ? ` - ${seller.pincode}` : "",
                    ]
                      .filter(Boolean)
                      .join("")}
                  </p>
                )}
                {seller?.gstin && (
                  <p className="text-gray-600 font-medium">
                    GSTIN: {seller.gstin}
                  </p>
                )}
                {!seller?.gstin && seller?.pan && (
                  <p className="text-gray-600">PAN: {seller.pan}</p>
                )}
                {c.showPhone && seller?.phone && (
                  <p className="text-gray-600">Ph: {seller.phone}</p>
                )}
                {c.showEmail && seller?.email && (
                  <p className="text-gray-600">{seller.email}</p>
                )}
                {c.showWebsite && c.website && (
                  <p className="text-gray-600">{c.website}</p>
                )}
              </>
            )}
          </div>
        </div>

        {/* Items Table */}
        <div className="pt-1">
          <table className="w-full border-collapse">
            <thead>
              <tr
                className="text-left font-bold text-[9px] uppercase tracking-wider"
                style={{ backgroundColor: c.primaryColor, color: "#ffffff" }}
              >
                <th className="py-1 px-2 rounded-l">Description</th>
                <th className="text-center py-1 w-14">Qty</th>
                <th className="text-right py-1 w-20">Price</th>
                {showGst && <th className="text-right py-1 w-12">GST</th>}
                <th className="text-right py-1 w-20 pr-2 rounded-r">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {items.map((item, index) => (
                <tr key={index}>
                  <td className="py-1 px-2">
                    <p className="font-semibold text-gray-900 text-[10px]">
                      {item.name}
                    </p>
                    {item.description && (
                      <p className="text-[8px] text-gray-500 whitespace-pre-line mt-0.5">
                        {item.description}
                      </p>
                    )}
                    {item.duration && item.startDate && item.endDate && (
                      <p className="mt-0.5 text-[8px] text-gray-600">
                        Service period: {formatPeriod(item.startDate, item.endDate)} (
                        {formatDuration(item.duration)})
                      </p>
                    )}
                    {item.includes && item.includes.length > 0 && (
                      <ul className="mt-0.5 text-[8px] text-gray-600 leading-snug">
                        {item.includes.map(toIncludedItem).map((entry, i) => (
                          <li key={i}>
                            • {entry.name}
                            {entry.startDate && entry.endDate &&
                              `: ${formatPeriod(entry.startDate, entry.endDate)}`}
                          </li>
                        ))}
                      </ul>
                    )}
                    {item.hsnCode && (
                      <p className="text-[8px] text-gray-400 mt-0.5">
                        HSN/SAC: {item.hsnCode}
                      </p>
                    )}
                  </td>
                  <td className="text-center py-1 align-top text-gray-800 text-[10px]">
                    {item.quantity}
                    {item.unit && <span className="text-[8px] text-gray-500"> {item.unit}</span>}
                  </td>
                  <td className="text-right py-1 align-top text-gray-800 text-[10px]">
                    {formatCurrency(item.price)}
                  </td>
                  {showGst && (
                    <td className="text-right py-1 align-top text-gray-800 text-[10px]">
                      {item.gst}%
                    </td>
                  )}
                  <td className="text-right py-1 pr-2 align-top font-semibold text-gray-900 text-[10px]">
                    {formatCurrency(item.total)}
                  </td>
                </tr>
              ))}

              {/* Discount line item */}
              {discountAmount > 0 && (
                <tr className="bg-red-50/30">
                  <td className="py-1 px-2">
                    <p className="font-semibold text-red-600 text-[10px]">
                      Discount: {discountName || "Discount"}
                    </p>
                    {discountDescription && (
                      <p className="text-[8px] text-red-500/80 whitespace-pre-line mt-0.5">
                        {discountDescription}
                      </p>
                    )}
                  </td>
                  <td className="text-center py-1 align-top text-[10px] text-red-600">
                    -
                  </td>
                  <td className="text-right py-1 align-top text-[10px] text-red-600">
                    {discountType === "percentage" ? `${discountValue}%` : "Flat"}
                  </td>
                  {showGst && (
                    <td className="text-right py-1 align-top text-[10px] text-red-600">-</td>
                  )}
                  <td className="text-right py-1 pr-2 align-top font-semibold text-[10px] text-red-600">
                    -{formatCurrency(discountAmount)}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Bottom Section: Custom Field & Totals */}
        <div
          data-pdf-keep
          className="flex justify-between items-start border-t border-gray-200 pt-1.5"
        >
          {/* Left: Custom Field & Notes */}
          <div className="w-1/2 pr-6 space-y-1">
            {paymentDetails.length > 0 && (
              <div className="p-1.5">
                <h4 className="font-bold text-[8px] uppercase tracking-wider text-gray-500 mb-0.5">
                  Payment Details
                </h4>
                {paymentDetails.map(([label, value]) => (
                  <p key={label} className="text-[8px] text-gray-700 leading-snug">
                    {label}: <span className="font-semibold">{value}</span>
                  </p>
                ))}
              </div>
            )}
            {customField && (
              <div className="bg-gray-50/80 p-1.5 rounded border border-gray-100">
                <h4 className="font-bold text-[8px] uppercase tracking-wider text-gray-500 mb-0.5">
                  Additional Details
                </h4>
                <p className="whitespace-pre-wrap text-[8px] text-gray-700 leading-tight">
                  {customField}
                </p>
              </div>
            )}
            {notes && (
              <div className="p-1.5">
                <h4 className="font-bold text-[8px] uppercase tracking-wider text-gray-500 mb-0.5">
                  Notes
                </h4>
                <p className="whitespace-pre-wrap text-[8px] text-gray-700 leading-tight">
                  {notes}
                </p>
              </div>
            )}
          </div>

          {/* Right: Totals */}
          <div className="w-2/5 text-[9px] space-y-0.5">
            <div className="flex justify-between text-gray-500">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-red-600">
                <span>Discount</span>
                <span>-{formatCurrency(discountAmount)}</span>
              </div>
            )}
            {discountAmount > 0 && showGst && (
              <div className="flex justify-between text-gray-500">
                <span>Taxable Value</span>
                <span>{formatCurrency(subtotal - discountAmount)}</span>
              </div>
            )}
            {taxLines.map(([label, amount]) => (
              <div key={label} className="flex justify-between text-gray-500">
                <span>{label}</span>
                <span>{formatCurrency(amount)}</span>
              </div>
            ))}
            <div className="border-t border-gray-300 pt-0.5 flex justify-between font-bold text-[10px] text-gray-900">
              <span>Grand Total</span>
              <span>{formatCurrency(grandTotal)}</span>
            </div>
            {reverseCharge && (
              <p className="pt-0.5 text-[8px] text-gray-600">
                GST is payable by the customer under reverse charge.
              </p>
            )}
          </div>
        </div>

        {/* Signature and footer sit at the bottom of the page */}
        <div className="!mt-auto">
          {/* Signature: needed on tax invoices, optional otherwise */}
          {(isTaxInvoice || c.signatureUrl) && (
            <div data-pdf-keep className="flex justify-end pt-2">
              <div className="w-2/5 text-center text-[8px] text-gray-600">
                <p>For {seller?.businessName || c.businessName}</p>
                <div className="flex h-9 items-center justify-center">
                  {c.signatureUrl && (
                    <img src={c.signatureUrl} alt="Signature" className="max-h-9 max-w-full object-contain" />
                  )}
                </div>
                <p className="border-t border-gray-300 pt-0.5">Authorised Signatory</p>
              </div>
            </div>
          )}

          {/* Footer Section */}
          {renderFooter()}
        </div>
    </>
  );

  // A5 page. On screen, FitSheet shrinks it to the space available.
  const page = (
    <div
      ref={invoiceRef}
      className="box-border flex min-h-[210mm] w-[148mm] flex-col space-y-2 bg-white p-4 text-[11px] text-black shadow-md print:min-h-[98vh] print:w-full print:p-0 print:shadow-none"
    >
      {sheet}
    </div>
  );

  if (!showActions) return page;

  return (
    <PreviewDesk
      aside={
        <div className="flex gap-1 print:hidden">
          <IconAction icon={Printer} label="Print Invoice" onClick={handlePrint} />
          <IconAction icon={Download} label="Download PDF" onClick={handleDownloadPDF} />
        </div>
      }
    >
      <FitSheet>{page}</FitSheet>
    </PreviewDesk>
  );
}
