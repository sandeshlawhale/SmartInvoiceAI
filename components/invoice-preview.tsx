"use client";

import { formatCurrency, formatDate, formatPrice } from "@/lib/utils";
import type { Currency } from "@/lib/currency";
import { Download, Printer } from "lucide-react";
import { useReactToPrint } from "react-to-print";
import { useMemo, useRef } from "react";
import { GST_STATES, TaxType, localTaxName } from "@/lib/gst";
import { formatDuration, formatPeriod, toIncludedItem } from "@/lib/service-period";
import { amountInWords } from "@/lib/amount-in-words";
import { qrImage, upiLink } from "@/lib/upi-qr";
import {
  DEFAULT_DESIGN,
  INK,
  InvoiceDesign,
  SHEET_HEIGHT_MM,
  SHEET_WIDTH_MM,
  brandColors,
} from "@/lib/invoice-design";
import { getPaymentState } from "@/lib/payments";
import type { Duration, IncludedEntry, Invoice } from "@/types";
import { IconAction } from "@/components/ui/icon-action";
import { FitSheet } from "@/components/invoice/fit-sheet";
import { PreviewDesk } from "@/components/invoice/preview-desk";
import { WholeSheet } from "@/components/invoice/whole-sheet";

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

export type InvoiceCustomizationData = Partial<InvoiceDesign>;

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
  currency?: Currency;
  /** A paid invoice asks for nothing more */
  status?: Invoice["status"];
  paymentPlan?: Invoice["paymentPlan"];
  payments?: Invoice["payments"];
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
  /** As tall as the window allows, next to a form. Goes in a flex row with data-sheet-space. */
  fullHeight?: boolean;
}

// Type on the sheet. At A5 these are printed as they are: 11px is 8.25pt, the
// smallest size that stays easy to read on paper.
const SMALL = "text-[11px] leading-[1.4]";
const LABEL = `${SMALL} font-medium text-gray-600`;
const SHEET_PADDING_MM = 7.5;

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
  currency = "INR",
  status,
  paymentPlan,
  payments = [],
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
  fullHeight = false,
}: InvoicePreviewProps) {
  const money = (amount: number) => formatCurrency(amount, currency);
  const invoiceRef = useRef<HTMLDivElement>(null);

  const paper = customization?.paperSize || DEFAULT_DESIGN.paperSize;
  const printZoom = (paper === "a4" ? 210 : 148) / SHEET_WIDTH_MM[paper];

  const handlePrint = useReactToPrint({
    contentRef: invoiceRef,
    // The page margins take the place of the sheet's own padding
    pageStyle: `
      @page {
        size: ${paper === "a4" ? "A4" : "A5"};
        margin: ${SHEET_PADDING_MM * printZoom}mm;
      }
      @media print {
        body {
          background: #fff !important;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
        [data-paper] {
          width: ${SHEET_WIDTH_MM[paper] - 2 * SHEET_PADDING_MM}mm !important;
          min-height: ${SHEET_HEIGHT_MM[paper] - 2 * SHEET_PADDING_MM - 1}mm !important;
          padding: 0 !important;
          zoom: ${printZoom};
        }
        [data-band] {
          margin: 0 !important;
          padding: 14px 16px !important;
          border-radius: 6px;
        }
      }
    `,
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
    ["", seller?.accountHolder],
    ["", seller?.bankName],
    ["A/c no.", seller?.accountNumber],
    ["IFSC", seller?.ifscCode],
    // UPI only takes rupees
    ["UPI", currency === "INR" ? seller?.upiId : undefined],
  ].filter(([, value]) => value);

  const c: InvoiceDesign = {
    ...DEFAULT_DESIGN,
    ...customization,
    // Without a name of its own, the header uses the seller's
    businessName: customization?.businessName?.trim() || seller?.businessName || "Smart Invoice AI",
  };
  const brand = brandColors(c.primaryColor);
  const isModern = c.template === "modern";
  const isMinimal = c.template === "minimal";
  // Modern puts the header on a band of the brand color, Classic uses the color
  // for the title, total and main line, Minimal is black and white
  const accent = isMinimal ? INK : brand.text;
  const headerColors = isModern
    ? { name: brand.onFill, title: brand.onFill, small: brand.onFill }
    : { name: INK, title: accent, small: "#4b5563" };
  const initialsStyle = isModern
    ? { backgroundColor: brand.onFill, color: brand.fill }
    : isMinimal
      ? { border: `1px solid ${INK}`, color: INK }
      : { backgroundColor: brand.fill, color: brand.onFill };
  const headCellStyle = isModern
    ? { backgroundColor: brand.tint, color: INK }
    : { borderBottom: `1.5px solid ${isMinimal ? INK : brand.fill}`, color: INK };
  // Cells line up with the page edges, except on Modern's tinted table head
  const firstCell = isModern ? "pl-2.5" : "";
  const lastCell = isModern ? "pr-2.5" : "";

  const payment = getPaymentState({ grandTotal, status, paymentPlan, payments });
  // Once everything is paid, the schedule with its dates says it all
  const showsAmountDue = !payment.isPaid && (payment.parts.length > 0 || payment.received > 0);

  const payLink = c.showUpiQr && currency === "INR"
    ? upiLink({
        upiId: seller?.upiId,
        name: seller?.accountHolder || seller?.businessName,
        amount: payment.dueNow,
        note: `Invoice ${invoiceNumber}${payment.current >= 0 ? ` part ${payment.current + 1}` : ""}`,
      })
    : null;
  const payQr = useMemo(() => payLink && qrImage(payLink), [payLink]);
  const shownPaymentDetails = c.showPaymentDetails ? paymentDetails : [];

  const renderHeader = () => {
    const hasLogo = c.headerLayout !== "layout2" && c.showLogo;
    return (
      <div className="flex items-start justify-between gap-6">
        <div
          className={`min-w-0 ${
            c.headerLayout === "layout3" ? "space-y-2" : "flex items-center gap-3"
          }`}
        >
          {hasLogo &&
            (c.logoUrl ? (
              <img
                src={c.logoUrl}
                alt="Logo"
                className={`max-h-12 max-w-[120px] shrink-0 rounded object-contain ${isModern ? "bg-white p-1" : ""}`}
              />
            ) : (
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-sm font-semibold"
                style={initialsStyle}
              >
                {getInitials(c.businessName)}
              </div>
            ))}
          <div className="min-w-0">
            {c.showBusinessName && (
              <h2
                className="break-words text-base font-semibold leading-tight"
                style={{ color: headerColors.name }}
              >
                {c.businessName}
              </h2>
            )}
            {c.showTagline && c.tagline && (
              <p className={`mt-0.5 ${SMALL}`} style={{ color: headerColors.small }}>
                {c.tagline}
              </p>
            )}
          </div>
        </div>
        <div className="shrink-0 whitespace-nowrap text-right">
          <h1
            className="text-[22px] font-semibold leading-tight"
            style={{ color: headerColors.title }}
          >
            {isTaxInvoice ? "Tax Invoice" : "Invoice"}
          </h1>
          <p className="mt-0.5 font-medium leading-snug" style={{ color: headerColors.name }}>
            {invoiceNumber}
          </p>
        </div>
      </div>
    );
  };

  const renderFooter = () => {
    const thankYou = c.footerLayout !== "layout2" && c.showThankYou && c.thankYouMessage;
    const footerNote = c.footerLayout === "layout2" && c.showNotes && c.notes;
    const social = c.footerLayout === "layout3" && c.showSocialLinks && c.socialLinks;
    const website = c.showWebsiteFooter && c.website;
    if (!thankYou && !footerNote && !social && !website && !c.showPoweredBy) return null;

    return (
      <div data-pdf-keep className={`border-t border-gray-300 pt-2.5 ${SMALL} text-gray-600`}>
        <div className="flex items-start justify-between gap-6">
          <div className="min-w-0">
            {thankYou && <p className="font-medium text-gray-900">{thankYou}</p>}
            {footerNote && <p className="whitespace-pre-line">{footerNote}</p>}
            {social && <p>{social}</p>}
          </div>
          <div className="shrink-0 text-right">
            {website && (
              <p className="font-medium" style={{ color: accent }}>
                {website}
              </p>
            )}
            {c.showPoweredBy && <p className="text-[10px]">Powered by Smart Invoice AI</p>}
          </div>
        </div>
      </div>
    );
  };

  // Invoices with GST have to show the seller's name, address and GSTIN
  const showSellerAddress = c.showAddress || Boolean(seller?.gstin);

  const cityLine = (party?: { city?: string; state?: string; pincode?: string }) =>
    [[party?.city, party?.state].filter(Boolean).join(", "), party?.pincode]
      .filter(Boolean)
      .join(" - ");

  const renderParty = (label: string, name?: string, lines: (string | false | undefined)[] = []) => (
    <div className="min-w-0 break-words">
      <h3 className={LABEL}>{label}</h3>
      {name && <p className="mt-0.5 text-[13px] font-semibold capitalize leading-snug">{name}</p>}
      {lines.filter(Boolean).map((line, i) => (
        <p key={i} className={`whitespace-pre-line ${SMALL} text-gray-700`}>
          {line}
        </p>
      ))}
    </div>
  );

  const dates: [string, string][] = [];
  if (invoiceDate) dates.push(["Invoice date", formatDate(invoiceDate)]);
  if (dueDate) dates.push(["Due date", formatDate(dueDate)]);

  // "1 6 months" reads like 16 months, so such units get a line of their own.
  // One of them moves all units, which keeps the column even.
  const unitsBelow = items.some(({ unit }) => unit && /\d|\s|.{6}/.test(unit));

  const discountLabel = [discountName, discountType === "percentage" && `${discountValue}%`]
    .filter(Boolean)
    .join(", ");
  const totalLines: [string, string][] = [["Subtotal", money(subtotal)]];
  if (discountAmount > 0) {
    totalLines.push([
      discountLabel ? `Discount (${discountLabel})` : "Discount",
      `-${money(discountAmount)}`,
    ]);
    if (showGst) totalLines.push(["Taxable value", money(subtotal - discountAmount)]);
  }
  taxLines.forEach(([label, amount]) => totalLines.push([label, money(amount)]));

  const terms = c.showTerms && customField?.trim();
  // Needed on tax invoices, optional otherwise
  const hasSignature = c.showSignature && (isTaxInvoice || Boolean(c.signatureUrl));

  const sheet = (
    <>
      <div
        data-band={isModern || undefined}
        className={isModern ? "-mx-[7.5mm] -mt-[7.5mm] px-[7.5mm] py-5" : ""}
        style={isModern ? { backgroundColor: brand.fill } : undefined}
      >
        {renderHeader()}
      </div>

      {/* One slim line, in the same two columns as the addresses below */}
      {(dates.length > 0 || !isModern) && (
        <div
          className={`mt-4 grid grid-cols-2 gap-x-4 ${
            isModern ? "" : `border-gray-300 ${dates.length > 0 ? "border-y py-2" : "border-t"}`
          }`}
        >
          {dates.map(([label, value]) => (
            <p key={label}>
              <span className={`mr-2 ${LABEL}`}>{label}</span>
              <span className="font-semibold">{value}</span>
            </p>
          ))}
        </div>
      )}

      <div className="mt-4 grid grid-cols-2 gap-x-4">
        {renderParty("Bill to", buyer?.name, [
          buyer?.address,
          cityLine(buyer),
          buyer?.gstin && `GSTIN: ${buyer.gstin}`,
          buyer?.phone,
          buyer?.email,
          buyer?.shippingAddress && `Deliver to: ${buyer.shippingAddress}`,
          isTaxInvoice &&
            placeOfSupply &&
            `Place of supply: ${GST_STATES[placeOfSupply]} (${placeOfSupply})`,
          isTaxInvoice && `Reverse charge: ${reverseCharge ? "Yes" : "No"}`,
        ])}
        {seller &&
          renderParty("From", seller.businessName, [
            showSellerAddress && seller.address,
            showSellerAddress && cityLine(seller),
            seller.gstin ? `GSTIN: ${seller.gstin}` : seller.pan && `PAN: ${seller.pan}`,
            c.showPhone && seller.phone,
            c.showEmail && seller.email,
            c.showWebsite && c.website,
          ])}
      </div>

      <table className="mt-4 w-full border-collapse">
        <thead>
          <tr className={`${SMALL} text-left`}>
            <th className={`py-1.5 pr-3 font-semibold ${firstCell}`} style={headCellStyle}>
              Description
            </th>
            <th className={`${unitsBelow ? "w-[60px]" : "w-[44px]"} py-1.5 text-right font-semibold`} style={headCellStyle}>
              Qty
            </th>
            <th className="w-[88px] py-1.5 pl-2 text-right font-semibold" style={headCellStyle}>
              Price
            </th>
            {showGst && (
              <th className="w-[40px] py-1.5 pl-2 text-right font-semibold" style={headCellStyle}>
                GST
              </th>
            )}
            <th
              className={`w-[96px] py-1.5 pl-2 text-right font-semibold ${lastCell}`}
              style={headCellStyle}
            >
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, index) => (
            <tr key={index} className="border-b border-gray-200 align-top">
              <td className={`break-words py-1.5 pr-3 ${firstCell}`}>
                <p>
                  <span className="font-semibold">{item.name}</span>
                  {c.showHsn && item.hsnCode && (
                    <span className={`${SMALL} text-gray-600`}> HSN/SAC {item.hsnCode}</span>
                  )}
                </p>
                <div className={`${SMALL} text-gray-600`}>
                  {item.description && <p className="whitespace-pre-line">{item.description}</p>}
                  {c.showServiceDates && item.duration && item.startDate && item.endDate && (
                    <p>
                      {formatPeriod(item.startDate, item.endDate)} ({formatDuration(item.duration)})
                    </p>
                  )}
                  {item.includes && item.includes.length > 0 && (
                    <ul>
                      {item.includes.map(toIncludedItem).map((entry, i) => (
                        <li key={i}>
                          • {entry.name}
                          {c.showServiceDates && entry.startDate && entry.endDate &&
                            `: ${formatPeriod(entry.startDate, entry.endDate)}`}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </td>
              <td className="py-1.5 text-right">
                {item.quantity}
                {item.unit && (
                  <span className={`${SMALL} text-gray-600 ${unitsBelow ? "block break-words" : ""}`}>
                    {" "}
                    {item.unit}
                  </span>
                )}
              </td>
              <td className="whitespace-nowrap py-1.5 pl-2 text-right">{formatPrice(item.price, currency)}</td>
              {showGst && <td className="py-1.5 pl-2 text-right">{item.gst}%</td>}
              <td className={`whitespace-nowrap py-1.5 pl-2 text-right font-semibold ${lastCell}`}>
                {money(item.total)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Everything after the items sits at the bottom of the page, with the
          free space above it */}
      <div className="mt-auto space-y-4 pt-4">
        <div data-pdf-keep className="grid grid-cols-2 gap-x-4">
          <div className="min-w-0">
            {(shownPaymentDetails.length > 0 || payQr) && (
              <>
                <h4 className={LABEL}>Payment details</h4>
                <div className="mt-1 flex items-start gap-3">
                  {payQr && (
                    <div className="shrink-0 text-center">
                      <img src={payQr} alt="QR code to pay with UPI" width={76} height={76} />
                      <p className={`mt-0.5 ${SMALL} text-gray-600`}>Scan to pay</p>
                    </div>
                  )}
                  <div className={`min-w-0 break-words ${SMALL}`}>
                    {shownPaymentDetails.map(([label, value]) => (
                      <p key={value}>
                        {label && <span className="text-gray-600">{label} </span>}
                        <span className="font-medium">{value}</span>
                      </p>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          <div className={`min-w-0 ${lastCell}`}>
            {totalLines.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3 py-0.5 leading-snug">
                <span className="min-w-0 break-words text-gray-600">{label}</span>
                <span className="whitespace-nowrap">{value}</span>
              </div>
            ))}
            {discountAmount > 0 && discountDescription && (
              <p className={`whitespace-pre-line ${SMALL} text-gray-600`}>{discountDescription}</p>
            )}
            <div
              className={`mt-1.5 flex items-baseline justify-between gap-3 font-semibold ${
                isModern ? "-mx-2.5 rounded px-2.5 py-2" : "pt-2"
              }`}
              style={
                isModern
                  ? { backgroundColor: brand.tint }
                  : { borderTop: `1.5px solid ${isMinimal ? INK : brand.fill}` }
              }
            >
              <span className="text-[13px]">Grand total</span>
              <span className="whitespace-nowrap text-lg leading-tight" style={{ color: isModern ? INK : accent }}>
                {money(grandTotal)}
              </span>
            </div>
            {c.showAmountInWords && grandTotal > 0 && (
              <p className={`mt-1 text-right [text-wrap:balance] ${SMALL} text-gray-600`}>
                {amountInWords(grandTotal, currency)}
              </p>
            )}
            {showsAmountDue && (
              <div className="mt-2">
                {payment.received > 0 && (
                  <div className="flex justify-between gap-3 py-0.5 leading-snug">
                    <span className="text-gray-600">
                      Received{payments.length === 1 && ` on ${formatDate(payments[0].date)}`}
                    </span>
                    <span className="whitespace-nowrap">-{money(payment.received)}</span>
                  </div>
                )}
                <div
                  className={`mt-1 flex items-baseline justify-between gap-3 rounded px-2.5 py-1.5 font-semibold ${isModern ? "-mx-2.5" : ""}`}
                  style={
                    isModern
                      ? { backgroundColor: brand.fill, color: brand.onFill }
                      : { backgroundColor: isMinimal ? "#f3f4f6" : brand.tint }
                  }
                >
                  <span className="text-[13px]">Amount due now</span>
                  <span className="whitespace-nowrap text-base leading-tight">
                    {money(payment.dueNow)}
                  </span>
                </div>
              </div>
            )}
            {reverseCharge && (
              <p className={`mt-1 text-right [text-wrap:balance] ${SMALL} text-gray-600`}>
                GST is payable by the customer under reverse charge.
              </p>
            )}
          </div>
        </div>

        {payment.parts.length > 0 && (
          <div data-pdf-keep className={`grid gap-x-4 gap-y-2 ${payment.parts.length % 3 === 0 || payment.parts.length === 5 ? "grid-cols-3" : "grid-cols-2"}`}>
            <h4 className={`col-span-full -mb-1 ${LABEL}`}>
              {payment.isPaid && !paymentPlan?.length ? "Payment" : "Payment schedule"}
            </h4>
            {payment.parts.map((part, index) => (
              <div
                key={index}
                className={`min-w-0 break-words border-t pt-1 ${SMALL} text-gray-600`}
                style={{ borderColor: part.state === "due" ? accent : "#d1d5db" }}
              >
                <p>
                  {part.label}
                  {part.percent < 100 && ` (${part.percent}%)`}
                </p>
                <p>
                  <span className="font-semibold text-gray-900">{money(part.amount)}</span>{" "}
                  {part.state === "paid" && (part.paidOn ? `Paid on ${formatDate(part.paidOn)}` : "Paid")}
                  {part.state === "due" && "Due now"}
                  {part.state === "later" && "Later"}
                </p>
              </div>
            ))}
          </div>
        )}

        {(notes || terms || hasSignature) && (
          <div data-pdf-keep className="flex items-end justify-between gap-6">
            <div className="min-w-0 flex-1 space-y-2 self-start break-words">
              {[
                ["Notes", notes],
                ["Terms & Conditions", terms],
              ].map(
                ([label, text]) =>
                  text && (
                    <div key={label as string}>
                      <h4 className={LABEL}>{label}</h4>
                      <p className={`mt-0.5 whitespace-pre-wrap ${SMALL} text-gray-700`}>{text}</p>
                    </div>
                  )
              )}
            </div>
            {hasSignature && (
              <div className={`w-[38%] shrink-0 text-center ${SMALL} text-gray-600`}>
                <p>For {seller?.businessName || c.businessName}</p>
                <div className="flex h-10 items-center justify-center">
                  {c.signatureUrl && (
                    <img src={c.signatureUrl} alt="Signature" className="max-h-10 max-w-full object-contain" />
                  )}
                </div>
                <p className="border-t border-gray-400 pt-1">Authorised Signatory</p>
              </div>
            )}
          </div>
        )}
        {renderFooter()}
      </div>
    </>
  );

  // Laid out at SHEET_WIDTH_MM: FitSheet shrinks it on screen, and the PDF and
  // print enlarge it for A4.
  const page = (
    <div
      ref={invoiceRef}
      data-paper={paper}
      className="box-border flex flex-col bg-white p-[7.5mm] text-xs leading-normal text-gray-900 shadow-md print:shadow-none"
      style={{ width: `${SHEET_WIDTH_MM[paper]}mm`, minHeight: `${SHEET_HEIGHT_MM[paper]}mm` }}
    >
      {sheet}
    </div>
  );

  if (!showActions) return page;

  const actions = (
    <>
      <IconAction icon={Printer} label="Print Invoice" onClick={handlePrint} />
      <IconAction icon={Download} label="Download PDF" onClick={handleDownloadPDF} />
    </>
  );

  if (fullHeight) {
    return (
      <section
        aria-label="Invoice preview"
        className="flex shrink-0 gap-2 max-xl:flex-col-reverse max-xl:items-center xl:sticky xl:top-[84px]"
      >
        <WholeSheet className="xl:h-[calc(100vh-100px)]" maxShare={0.45} stackBelow={1280}>
          {page}
        </WholeSheet>
        <div className="flex gap-1 max-xl:self-end xl:flex-col">{actions}</div>
      </section>
    );
  }

  return (
    <PreviewDesk aside={<div className="flex gap-1 print:hidden">{actions}</div>}>
      <FitSheet paper={paper}>{page}</FitSheet>
    </PreviewDesk>
  );
}
