"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatDate, cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Download, Printer } from "lucide-react";
import { useReactToPrint } from "react-to-print";
import { useRef } from "react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface InvoiceItem {
  name: string;
  quantity: number;
  price: number;
  gst: number;
  total: number;
  hsnCode?: string;
  description?: string;
}

export interface InvoiceCustomizationData {
  logoUrl?: string;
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
  customization?: InvoiceCustomizationData;
  showActions?: boolean;
  className?: string;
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
  customization,
  showActions = true,
  className,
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
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
      }
    `
  });

  const handleDownloadPDF = async () => {
    if (!invoiceRef.current) return;

    try {
      const canvas = await html2canvas(invoiceRef.current, {
        scale: 2,
        useCORS: true,
        logging: false,
      });
      const imgData = canvas.toDataURL("image/png");

      // A5 dimensions in mm: 148 x 210
      const pdf = new jsPDF("p", "mm", "a5");
      const pdfWidth = pdf.internal.pageSize.getWidth();

      // Calculate dimensions to fit width while maintaining aspect ratio
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      const ratio = pdfWidth / imgWidth;
      const finalHeight = imgHeight * ratio;

      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, finalHeight);
      pdf.save(`invoice-${invoiceNumber}.pdf`);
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
  }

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
    notes: notes || "Create professional invoices effortlessly with Smart Invoice AI.",
    website: "www.smartinvoice.ai",
    socialLinks: "@smartinvoiceai",
    logoUrl: "",
    tagline: "",
  };

  const c = customization
    ? { ...defaultCustomization, ...customization }
    : defaultCustomization;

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
      <div className="text-right">
        <h1
          className="text-base font-extrabold tracking-wider uppercase"
          style={{ color: c.primaryColor }}
        >
          Invoice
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
        <div className="flex justify-between items-start border-b pb-1">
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
        <div className="flex flex-col border-b pb-1.5 space-y-1">
          <div className="flex justify-between items-start">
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
      <div className="flex justify-between items-start border-b pb-1">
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
      <div className="pt-3 pb-3 mt-auto w-full flex flex-col gap-1.5">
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

  if (!showActions) {
    return (
      <div
        ref={invoiceRef}
        className={cn(
          "bg-white text-black p-4 shadow-md flex flex-col h-full aspect-[148/210] space-y-2 text-[11px] select-none print:shadow-none print:p-0 print:w-full print:h-auto print:aspect-auto print:max-w-none print:min-h-0",
          className
        )}
        style={{
          boxSizing: "border-box",
        }}
      >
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

        {/* Items Table - Takes available space */}
        <div className="pt-1">
          <table className="w-full border-collapse">
            <thead>
              <tr
                className="text-left font-bold text-[9px] uppercase tracking-wider"
                style={{ backgroundColor: c.primaryColor, color: "#ffffff" }}
              >
                <th className="py-1 px-2 rounded-l">Description</th>
                <th className="text-center py-1 w-10">Qty</th>
                <th className="text-right py-1 w-20">Price</th>
                <th className="text-right py-1 w-12">GST</th>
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
                    {item.hsnCode && (
                      <p className="text-[8px] text-gray-400 mt-0.5">
                        HSN: {item.hsnCode}
                      </p>
                    )}
                  </td>
                  <td className="text-center py-1 align-top text-gray-800 text-[10px]">
                    {item.quantity}
                  </td>
                  <td className="text-right py-1 align-top text-gray-800 text-[10px]">
                    {formatCurrency(item.price)}
                  </td>
                  <td className="text-right py-1 align-top text-gray-800 text-[10px]">
                    {item.gst}%
                  </td>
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
                  <td className="text-right py-1 align-top text-[10px] text-red-600">
                    -
                  </td>
                  <td className="text-right py-1 pr-2 align-top font-semibold text-[10px] text-red-600">
                    -{formatCurrency(discountAmount)}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Bottom Section: Custom Field & Totals */}
        <div className="flex justify-between items-start border-t pt-1.5 mt-1">
          {/* Left: Custom Field */}
          <div className="w-1/2 pr-6">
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
          </div>

          {/* Right: Totals */}
          <div className="w-2/5 text-[9px] space-y-0.5">
            <div className="flex justify-between text-gray-500">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-gray-500">
              <span>GST Total</span>
              <span>{formatCurrency(totalGst)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-red-600">
                <span>Discount</span>
                <span>-{formatCurrency(discountAmount)}</span>
              </div>
            )}
            <div className="border-t border-gray-300 pt-0.5 flex justify-between font-bold text-[10px] text-gray-900">
              <span>Grand Total</span>
              <span>{formatCurrency(grandTotal)}</span>
            </div>
          </div>
        </div>

        {/* Footer Section */}
        {renderFooter()}
      </div>
    );
  }

  return (
    <Card className="w-full h-fit flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between py-2 px-4">
        <CardTitle className="text-sm font-semibold">Preview</CardTitle>
        <div className="flex gap-2 print:hidden">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-7 w-7"
                  onClick={handlePrint}
                >
                  <Printer className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">Print Invoice</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-7 w-7"
                  onClick={handleDownloadPDF}
                >
                  <Download className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">Download PDF</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </CardHeader>
      <CardContent className="flex-1 bg-muted/50 p-2 overflow-auto flex justify-center items-start">
        {/* A5 Container - Optimized spacing and reduced font sizes */}
        <div
          ref={invoiceRef}
          className="bg-white text-black p-4 shadow-md flex flex-col w-full max-w-[148mm] min-h-[210mm] space-y-2 text-[11px] print:shadow-none print:p-0 print:w-full print:h-auto print:max-w-none print:min-h-0"
          style={{
            boxSizing: "border-box",
          }}
        >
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
          <div className="min-h-[300px] pt-1">
            <table className="w-full border-collapse">
              <thead>
                <tr
                  className="text-left font-bold text-[9px] uppercase tracking-wider"
                  style={{ backgroundColor: c.primaryColor, color: "#ffffff" }}
                >
                  <th className="py-1 px-2 rounded-l">Description</th>
                  <th className="text-center py-1 w-10">Qty</th>
                  <th className="text-right py-1 w-20">Price</th>
                  <th className="text-right py-1 w-12">GST</th>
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
                      {item.hsnCode && (
                        <p className="text-[8px] text-gray-400 mt-0.5">
                          HSN: {item.hsnCode}
                        </p>
                      )}
                    </td>
                    <td className="text-center py-1 align-top text-gray-800 text-[10px]">
                      {item.quantity}
                    </td>
                    <td className="text-right py-1 align-top text-gray-800 text-[10px]">
                      {formatCurrency(item.price)}
                    </td>
                    <td className="text-right py-1 align-top text-gray-800 text-[10px]">
                      {item.gst}%
                    </td>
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
                    <td className="text-right py-1 align-top text-[10px] text-red-600">
                      -
                    </td>
                    <td className="text-right py-1 pr-2 align-top font-semibold text-[10px] text-red-600">
                      -{formatCurrency(discountAmount)}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Bottom Section: Custom Field & Totals */}
          <div className="flex justify-between items-start border-t pt-1.5 mt-10">
            {/* Left: Custom Field */}
            <div className="w-1/2 pr-6">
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
            </div>

            {/* Right: Totals */}
            <div className="w-2/5 text-[9px] space-y-0.5">
              <div className="flex justify-between text-gray-500">
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>GST Total</span>
                <span>{formatCurrency(totalGst)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-red-600">
                  <span>Discount</span>
                  <span>-{formatCurrency(discountAmount)}</span>
                </div>
              )}
              <div className="border-t border-gray-300 pt-0.5 flex justify-between font-bold text-[10px] text-gray-900">
                <span>Grand Total</span>
                <span>{formatCurrency(grandTotal)}</span>
              </div>
            </div>
          </div>

          {/* Footer Section */}
          {renderFooter()}
        </div>
      </CardContent>
    </Card>
  );
}
