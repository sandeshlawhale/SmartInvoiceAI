"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/utils";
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
}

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
}: InvoicePreviewProps) {
  const invoiceRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    contentRef: invoiceRef,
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

  return (
    <Card className="w-full h-fit flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between py-2 px-4">
        <CardTitle className="text-sm font-semibold">Preview</CardTitle>
        <div className="flex gap-2 print:hidden">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" size="icon" className="h-7 w-7" onClick={handlePrint}>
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
                <Button variant="outline" size="icon" className="h-7 w-7" onClick={handleDownloadPDF}>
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
          className="bg-white text-black p-4 shadow-md flex flex-col w-full max-w-[148mm] min-h-[210mm] space-y-1.5 text-[10px]"
          style={{
            boxSizing: 'border-box',
          }}
        >
          {/* Header Section: Invoice Name & ID */}
          <div className="flex justify-between items-start border-b pb-1">
            <div>
              <h1 className="text-lg font-bold tracking-wider uppercase text-gray-800">Invoice</h1>
              <p className="text-xs font-semibold text-gray-500">#{invoiceNumber}</p>
            </div>
            <div className="text-right">
              {invoiceDate && (
                <p className="text-gray-600">
                  <span className="font-semibold">Date:</span> {formatDate(invoiceDate)}
                </p>
              )}
              {dueDate && (
                <p className="text-gray-600">
                  <span className="font-semibold">Due:</span> {formatDate(dueDate)}
                </p>
              )}
            </div>
          </div>

          {/* Customer & Seller Details */}
          <div className="grid grid-cols-2 gap-4 pt-1">
            {/* Left: Customer (Bill To) */}
            <div className="text-left space-y-0.5">
              <h3 className="text-[9px] font-bold uppercase tracking-wider text-gray-400">Bill To</h3>
              {buyer?.name && <p className="font-bold text-xs capitalize text-gray-900">{buyer.name}</p>}
              {buyer?.address && <p className="text-gray-700 leading-tight">{buyer.address}</p>}
              {(buyer?.city || buyer?.state || buyer?.pincode) && (
                <p className="text-gray-700 leading-tight">
                  {[
                    buyer.city,
                    buyer.state ? (buyer.city ? `, ${buyer.state}` : buyer.state) : "",
                    buyer.pincode ? ` - ${buyer.pincode}` : ""
                  ].filter(Boolean).join("")}
                </p>
              )}
              {buyer?.gstin && <p className="text-gray-600 font-medium">GSTIN: {buyer.gstin}</p>}
              {buyer?.phone && <p className="text-gray-600">Ph: {buyer.phone}</p>}
              {buyer?.email && <p className="text-gray-600">{buyer.email}</p>}
            </div>

            {/* Right: Seller (From) */}
            <div className="text-right space-y-0.5">
              <h3 className="text-[9px] font-bold uppercase tracking-wider text-gray-400">From</h3>
              {seller?.businessName && <p className="font-bold text-xs capitalize text-gray-900">{seller.businessName}</p>}
              {seller?.address && <p className="text-gray-700 leading-tight">{seller.address}</p>}
              {(seller?.city || seller?.state || seller?.pincode) && (
                <p className="text-gray-700 leading-tight">
                  {[
                    seller.city,
                    seller.state ? (seller.city ? `, ${seller.state}` : seller.state) : "",
                    seller.pincode ? ` - ${seller.pincode}` : ""
                  ].filter(Boolean).join("")}
                </p>
              )}
              {seller?.gstin && <p className="text-gray-600 font-medium">GSTIN: {seller.gstin}</p>}
              {seller?.phone && <p className="text-gray-600">Ph: {seller.phone}</p>}
              {seller?.email && <p className="text-gray-600">{seller.email}</p>}
            </div>
          </div>

          {/* Items Table - Takes available space */}
          <div className="flex-grow pt-2">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-gray-400 text-left font-bold text-[9px] uppercase tracking-wider text-gray-600">
                  <th className="py-1">Description</th>
                  <th className="text-center py-1 w-10">Qty</th>
                  <th className="text-right py-1 w-20">Price</th>
                  <th className="text-right py-1 w-12">GST</th>
                  <th className="text-right py-1 w-20">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map((item, index) => (
                  <tr key={index}>
                    <td className="py-1.5 pr-2">
                      <p className="font-semibold text-gray-900 text-[11px]">{item.name}</p>
                      {item.description && (
                        <p className="text-[9px] text-gray-500 whitespace-pre-line mt-0.5">
                          {item.description}
                        </p>
                      )}
                      {item.hsnCode && <p className="text-[8px] text-gray-400 mt-0.5">HSN: {item.hsnCode}</p>}
                    </td>
                    <td className="text-center py-1.5 align-top text-gray-800 text-[11px]">{item.quantity}</td>
                    <td className="text-right py-1.5 align-top text-gray-800 text-[11px]">{formatCurrency(item.price)}</td>
                    <td className="text-right py-1.5 align-top text-gray-800 text-[11px]">{item.gst}%</td>
                    <td className="text-right py-1.5 align-top font-semibold text-gray-900 text-[11px]">{formatCurrency(item.total)}</td>
                  </tr>
                ))}
                
                {/* Discount line item added at the end of items list */}
                {discountAmount > 0 && (
                  <tr className="bg-red-50/50">
                    <td className="py-1.5 pr-2">
                      <p className="font-semibold text-red-600 text-[11px]">
                        Discount: {discountName || "Discount"}
                      </p>
                      {discountDescription && (
                        <p className="text-[9px] text-red-500/80 whitespace-pre-line mt-0.5">
                          {discountDescription}
                        </p>
                      )}
                    </td>
                    <td className="text-center py-1.5 align-top text-[11px] text-red-600">-</td>
                    <td className="text-right py-1.5 align-top text-[11px] text-red-600">
                      {discountType === "percentage" ? `${discountValue}%` : "Flat"}
                    </td>
                    <td className="text-right py-1.5 align-top text-[11px] text-red-600">-</td>
                    <td className="text-right py-1.5 align-top font-semibold text-[11px] text-red-600">
                      -{formatCurrency(discountAmount)}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Bottom Section: Custom Field & Totals */}
          <div className="flex justify-between items-start border-t pt-2 mt-2">
            {/* Left: Custom Field */}
            <div className="w-1/2 pr-6">
              {customField && (
                <div className="bg-gray-50/80 p-2 rounded border border-gray-100">
                  <h4 className="font-bold text-[8px] uppercase tracking-wider text-gray-500 mb-0.5">Additional Details</h4>
                  <p className="whitespace-pre-wrap text-[9px] text-gray-700 leading-tight">{customField}</p>
                </div>
              )}
            </div>

            {/* Right: Totals */}
            <div className="w-2/5 text-[10px]">
              <div className="space-y-1">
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
                <div className="border-t border-gray-300 pt-1 flex justify-between font-bold text-xs text-gray-900">
                  <span>Grand Total</span>
                  <span>{formatCurrency(grandTotal)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer: Notes */}
          {notes && (
            <div className="border-t pt-1.5 mt-auto">
              <p className="text-[9px] text-gray-500 italic">
                <span className="font-bold not-italic mr-1 text-gray-600">Note:</span>
                {notes}
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
