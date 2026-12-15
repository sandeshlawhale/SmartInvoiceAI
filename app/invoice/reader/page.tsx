"use client";

import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { InvoicePreview, InvoiceCustomizationData } from "@/components/invoice-preview";
import { FileUploader } from "@/components/file-uploader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { PageIntro } from "@/components/layout/list-page";
import { PreviewDesk } from "@/components/invoice/preview-desk";
import { Clock, ScanLine, FileText } from "lucide-react";
import type { Seller, InvoiceItem } from "@/types";

interface InvoiceData {
  invoice?: {
    invoiceNumber?: string;
    date?: string;
    dueDate?: string;
    notes?: string;
  };
  buyer?: {
    name?: string;
    email?: string;
    phone?: string;
    address?: string;
    gstin?: string;
  };
  seller?: Seller;
  products?: InvoiceItem[];
  totals?: {
    subtotal?: number;
    totalGst?: number;
    grandTotal?: number;
  };
}

export default function InvoiceReaderPage() {
  const [file, setFile] = useState<File | null>(null);
  const [ocrText, setOcrText] = useState("");
  const [processing, setProcessing] = useState(false);
  const [invoiceData, setInvoiceData] = useState<InvoiceData | null>(null);
  const [customization, setCustomization] = useState<InvoiceCustomizationData | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    async function loadCustomization() {
      try {
        const res = await fetch("/api/invoice-customization");
        if (res.ok) {
          const data = await res.json();
          setCustomization(data);
        }
      } catch (error) {
        console.error("Error loading invoice customization:", error);
      }
    }
    loadCustomization();
  }, []);

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
    setOcrText("");
    setInvoiceData(null);
  };

  const handleOCR = async () => {
    if (!file) {
      toast({
        title: "Error",
        description: "Please select a file first",
        variant: "destructive",
      });
      return;
    }

    setProcessing(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const ocrResponse = await fetch("/api/ocr", {
        method: "POST",
        body: formData,
      });

      if (!ocrResponse.ok) {
        throw new Error("OCR failed");
      }

      const ocrResult = await ocrResponse.json();
      setOcrText(ocrResult.text);

      // Now process with AI
      const aiResponse = await fetch("/api/ai/read-invoice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ocrText: ocrResult.text }),
      });

      if (!aiResponse.ok) {
        throw new Error("AI processing failed");
      }

      const aiResult = await aiResponse.json();
      setInvoiceData(aiResult);

      toast({
        title: "Success",
        description: "Invoice processed successfully!",
      });
    } catch {
      toast({
        title: "Error",
        description: "Failed to process invoice",
        variant: "destructive",
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleCreateInvoice = async () => {
    if (!invoiceData) return;

    try {
      const response = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceNumber: invoiceData.invoice?.invoiceNumber,
          customerName: invoiceData.buyer?.name || "",
          customerEmail: invoiceData.buyer?.email,
          customerPhone: invoiceData.buyer?.phone,
          customerAddress: invoiceData.buyer?.address,
          customerGstin: invoiceData.buyer?.gstin,
          items: invoiceData.products || [],
          invoiceDate: invoiceData.invoice?.date || new Date().toISOString(),
          dueDate: invoiceData.invoice?.dueDate,
          status: "draft",
          notes: invoiceData.invoice?.notes,
        }),
      });

      if (response.ok) {
        toast({
          title: "Success",
          description: "Invoice created successfully!",
        });
      } else {
        throw new Error("Failed to create invoice");
      }
    } catch {
      toast({
        title: "Error",
        description: "Failed to create invoice",
        variant: "destructive",
      });
    }
  };

  return (
    <DashboardLayout>
      <PageIntro>Upload and extract invoice data using OCR + AI</PageIntro>

      <div className="mb-5 flex gap-3 rounded-xl bg-info-bg px-4 py-3.5 text-sm text-info">
        <Clock className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <p className="font-semibold">Coming Soon</p>
          <p>We are working hard to bring you this feature. This is how it will work.</p>
        </div>
      </div>

      {/* Remove `disabled` here to switch the reader on */}
      <fieldset disabled className="grid min-w-0 items-start gap-5 xl:grid-cols-2">
        <div className="min-w-0 space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ScanLine className="h-4 w-4 text-primary" />
                Upload Invoice
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FileUploader onFileSelect={handleFileSelect} accept="image/*,.pdf" />
              {file && <p className="text-sm text-muted-foreground">File: {file.name}</p>}
              <Button onClick={handleOCR} disabled={processing || !file} className="w-full">
                {processing ? "Processing..." : "Extract Invoice Data"}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Extracted Text</CardTitle>
            </CardHeader>
            <CardContent>
              {ocrText ? (
                <pre className="max-h-64 overflow-y-auto whitespace-pre-wrap text-xs">{ocrText}</pre>
              ) : (
                <p className="text-sm text-muted-foreground">
                  The text read from your file appears here, so you can check it.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {invoiceData ? (
          <div className="min-w-0 space-y-4">
            <InvoicePreview
              invoiceNumber={invoiceData.invoice?.invoiceNumber || "INV-001"}
              invoiceDate={invoiceData.invoice?.date}
              dueDate={invoiceData.invoice?.dueDate}
              seller={invoiceData.seller}
              buyer={invoiceData.buyer}
              items={invoiceData.products || []}
              subtotal={invoiceData.totals?.subtotal || 0}
              totalGst={invoiceData.totals?.totalGst || 0}
              grandTotal={invoiceData.totals?.grandTotal || 0}
              notes={invoiceData.invoice?.notes}
              customization={customization || undefined}
            />
            <Button onClick={handleCreateInvoice} className="w-full">
              <FileText className="h-4 w-4" />
              Create Invoice
            </Button>
          </div>
        ) : (
          <PreviewDesk>
            <p className="grid aspect-[148/210] w-full max-w-[148mm] place-items-center bg-card p-6 text-center text-sm text-muted-foreground">
              The invoice read from your file appears here.
            </p>
          </PreviewDesk>
        )}
      </fieldset>
    </DashboardLayout>
  );
}
