"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { IconAction } from "@/components/ui/icon-action";
import { Label } from "@/components/ui/label";
import { EmptyRow, ListSkeleton } from "@/components/layout/list-page";
import { CreateInvoiceButton } from "@/components/invoice/create-invoice-button";
import { CurrencyDialog } from "@/components/invoice/currency-dialog";
import { PaymentDialog } from "@/components/invoice/payment-dialog";
import { INVOICE_STATUSES, StatusSelect, statusName } from "@/components/invoice/status-badge";
import { fillEmailTemplate } from "@/lib/email-template";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Eye, Edit, Trash2, Download, ArrowRightLeft, Banknote, Mail, Paperclip, Search } from "lucide-react";
import type { Invoice, Seller } from "@/types";
import { getPaymentState } from "@/lib/payments";
import { createInvoicePdf } from "@/lib/invoice-pdf";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { InvoicePreview } from "@/components/invoice-preview";
import type { InvoiceDesign } from "@/lib/invoice-design";
import { Textarea } from "@/components/ui/textarea";
import { showIfLimitReached } from "@/store/useAccountStore";

export default function InvoiceTrackerPage() {
  const router = useRouter();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [paymentInvoice, setPaymentInvoice] = useState<Invoice | null>(null);
  const [currencyInvoice, setCurrencyInvoice] = useState<Invoice | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [invoiceToDelete, setInvoiceToDelete] = useState<string | null>(null);
  const [downloadingInvoice, setDownloadingInvoice] = useState<Invoice | null>(null);
  const [defaultSeller, setDefaultSeller] = useState<Seller | null>(null);
  const [designs, setDesigns] = useState<Record<string, InvoiceDesign>>({});
  const downloadRef = useRef<HTMLDivElement>(null);
  
  // Email states
  const [isSendEmailOpen, setIsSendEmailOpen] = useState(false);
  const [emailInvoice, setEmailInvoice] = useState<Invoice | null>(null);
  const [emailRecipient, setEmailRecipient] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [sendingEmailState, setSendingEmailState] = useState<"idle" | "generating_pdf" | "sending">("idle");
  const emailRenderRef = useRef<HTMLDivElement>(null);

  const { toast } = useToast();

  useEffect(() => {
    fetchInvoices();
    fetchDefaultSeller();
  }, []);

  /** Gets the design an invoice was saved with. Without it, nothing is shown or sent. */
  const loadDesign = async (invoice: Invoice): Promise<InvoiceDesign | null> => {
    try {
      const response = await fetch(`/api/invoices/${invoice._id}/design`);
      if (!response.ok) throw new Error(`Status ${response.status}`);
      const design: InvoiceDesign = await response.json();
      setDesigns((prev) => ({ ...prev, [invoice._id!]: design }));
      return design;
    } catch (error) {
      console.error("Error loading the invoice design:", error);
      toast({
        title: "Invoice not opened",
        description: "Its design could not be loaded. Please try again.",
        variant: "destructive",
      });
      return null;
    }
  };

  useEffect(() => {
    if (downloadingInvoice && downloadRef.current) {
      generatePDF();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [downloadingInvoice]);

  const fetchDefaultSeller = async () => {
    try {
      const response = await fetch("/api/sellers");
      if (response.ok) {
        const sellers = await response.json();
        const defaultS = sellers.find((s: Seller) => s.isDefault) || sellers[0];
        setDefaultSeller(defaultS);
      }
    } catch (error) {
      console.error("Error fetching sellers:", error);
    }
  };

  const fetchInvoices = async () => {
    try {
      const response = await fetch("/api/invoices");
      if (response.ok) {
        const data = await response.json();
        setInvoices(data);
      }
    } catch (error) {
      console.error("Error fetching invoices:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (id: string) => {
    setInvoiceToDelete(id);
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!invoiceToDelete) return;

    try {
      const response = await fetch(`/api/invoices/${invoiceToDelete}`, {
        method: "DELETE",
      });

      if (response.ok) {
        toast({
          title: "Success",
          description: "Invoice deleted successfully",
        });
        fetchInvoices();
      } else {
        throw new Error("Failed to delete invoice");
      }
    } catch {
      toast({
        title: "Error",
        description: "Failed to delete invoice",
        variant: "destructive",
      });
    } finally {
      setIsDeleteDialogOpen(false);
      setInvoiceToDelete(null);
    }
  };

  const handleEdit = (id: string) => {
    router.push(`/invoice/generator?invoiceId=${id}`);
  };

  const handleDownload = async (invoice: Invoice) => {
    if (await loadDesign(invoice)) setDownloadingInvoice(invoice);
  };

  const handleSendEmailClick = async (invoice: Invoice) => {
    const design = await loadDesign(invoice);
    if (!design) return;
    setEmailInvoice(invoice);
    setEmailRecipient(invoice.customerEmail || "");
    setIsSendEmailOpen(true);
    
    // Set temporary loading placeholders
    setEmailSubject(`Invoice ${invoice.invoiceNumber}`);
    setEmailBody("Loading template...");

    try {
      const response = await fetch("/api/settings/email");
      if (response.ok) {
        const settings = await response.json();
        const bizName = invoice.sellerDetails?.businessName || design.businessName || defaultSeller?.businessName || "Smart Invoice AI";
        
        const placeholders: Record<string, string> = {
          "{{customerName}}": invoice.customerName,
          "{{businessName}}": bizName,
          "{{invoiceNumber}}": invoice.invoiceNumber,
          "{{invoiceDate}}": formatDate(invoice.invoiceDate),
          "{{totalAmount}}": formatCurrency(invoice.grandTotal, invoice.currency),
          "{{amountDue}}": formatCurrency(getPaymentState(invoice).dueNow, invoice.currency),
          "{{dueDate}}": invoice.dueDate ? formatDate(invoice.dueDate) : "",
        };

        const { subject, body } = fillEmailTemplate(
          {
            subject: settings.emailSubject || "Invoice {{invoiceNumber}} from {{businessName}}",
            body: settings.emailBody || "",
            reviewLink: settings.reviewLink,
            signature: settings.emailSignature,
          },
          placeholders
        );
        setEmailSubject(subject);
        setEmailBody(body);
      }
    } catch (error) {
      console.error("Error loading templates for email preview:", error);
    }
  };

  const generatePDFForEmail = async (): Promise<string | null> => {
    if (!emailRenderRef.current || !emailInvoice) return null;

    try {
      const pdf = await createInvoicePdf(emailRenderRef.current.firstElementChild as HTMLElement);
      const dataUri = pdf.output("datauristring");
      const base64 = dataUri.split(",")[1];
      return base64;
    } catch (error) {
      console.error("Error generating PDF for email:", error);
      return null;
    }
  };

  const handleSendEmail = async () => {
    if (!emailInvoice) return;
    
    setIsSendingEmail(true);
    setSendingEmailState("generating_pdf");

    // Wait a brief moment for the hidden preview container to render
    await new Promise((resolve) => setTimeout(resolve, 300));

    try {
      const pdfBase64 = await generatePDFForEmail();
      if (!pdfBase64) {
        throw new Error("PDF generation failed");
      }

      setSendingEmailState("sending");

      const response = await fetch("/api/invoices/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId: emailInvoice._id,
          emailSubject,
          emailBody,
          emailRecipient,
          pdfBase64,
        }),
      });

      if (await showIfLimitReached(response)) return;
      if (response.ok) {
        toast({
          title: "Email Sent Successfully",
          description: `Invoice has been emailed to ${emailRecipient}`,
        });
        setIsSendEmailOpen(false);
        fetchInvoices();
      } else {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to send email");
      }
    } catch (error: unknown) {
      console.error("Error in sending email flow:", error);
      const errorMessage = error instanceof Error ? error.message : "Please try again.";
      toast({
        title: "Unable to send email.",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsSendingEmail(false);
      setSendingEmailState("idle");
    }
  };

  const generatePDF = async () => {
    if (!downloadRef.current || !downloadingInvoice) return;

    try {
      const pdf = await createInvoicePdf(downloadRef.current.firstElementChild as HTMLElement);
      pdf.save(`invoice-${downloadingInvoice.invoiceNumber.replace(/\//g, "-")}.pdf`);

      toast({
        title: "Success",
        description: "Invoice downloaded successfully",
      });
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast({
        title: "Error",
        description: "Failed to generate PDF",
        variant: "destructive",
      });
    } finally {
      setDownloadingInvoice(null);
    }
  };

  const replaceInvoice = (updated: Invoice) =>
    setInvoices((prev) => prev.map((inv) => (inv._id === updated._id ? updated : inv)));

  const handleStatusChange = async (id: string, newStatus: string) => {
    // "Partially paid" needs to know how much was paid
    if (newStatus === "partial") {
      setPaymentInvoice(invoices.find((inv) => inv._id === id) || null);
      return;
    }
    try {
      // Optimistic update
      setInvoices(invoices.map(inv => inv._id === id ? { ...inv, status: newStatus as Invoice['status'] } : inv));

      const response = await fetch(`/api/invoices/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!response.ok) {
        throw new Error("Failed to update status");
      }
      // Recorded payments can lead to another status than the one chosen
      replaceInvoice(await response.json());

      toast({
        title: "Success",
        description: "Status updated successfully",
      });
    } catch (error) {
      console.error("Error updating status:", error);
      toast({
        title: "Error",
        description: "Failed to update status",
        variant: "destructive",
      });
      fetchInvoices(); // Revert on error
    }
  };

  const handlePreview = async (invoice: Invoice) => {
    if (!(await loadDesign(invoice))) return;
    setSelectedInvoice(invoice);
    setIsPreviewOpen(true);
  };

  const getPreviewProps = (invoice: Invoice) => ({
    invoiceNumber: invoice.invoiceNumber,
    invoiceDate: invoice.invoiceDate,
    dueDate: invoice.dueDate,
    seller: invoice.sellerDetails || defaultSeller || {},
    buyer: {
      name: invoice.customerName,
      email: invoice.customerEmail,
      phone: invoice.customerPhone,
      address: invoice.customerAddress,
      city: invoice.customerCity,
      state: invoice.customerState,
      pincode: invoice.customerPincode,
      gstin: invoice.customerGstin,
      shippingAddress: invoice.customerShippingAddress,
    },
    items: invoice.items,
    subtotal: invoice.subtotal,
    totalGst: invoice.totalGst,
    grandTotal: invoice.grandTotal,
    currency: invoice.currency,
    status: invoice.status,
    paymentPlan: invoice.paymentPlan,
    payments: invoice.payments,
    notes: invoice.notes,
    customField: invoice.customField,
    discountName: invoice.discountName,
    discountDescription: invoice.discountDescription,
    discountType: invoice.discountType,
    discountValue: invoice.discountValue,
    taxType: invoice.taxType,
    placeOfSupply: invoice.placeOfSupply,
    reverseCharge: invoice.reverseCharge,
    customization: designs[invoice._id!],
  });

  const query = searchQuery.toLowerCase();
  const filteredInvoices = invoices.filter(
    (invoice) =>
      (statusFilter === "all" || invoice.status === statusFilter) &&
      (invoice.invoiceNumber.toLowerCase().includes(query) ||
        invoice.customerName.toLowerCase().includes(query))
  );
  const countFor = (status: string) =>
    status === "all"
      ? invoices.length
      : invoices.filter((invoice) => invoice.status === status).length;

  if (loading) {
    return (
      <DashboardLayout actions={<CreateInvoiceButton />}>
        <ListSkeleton />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout actions={<CreateInvoiceButton />}>
      <div>
        <Card className="overflow-hidden">
          <h2 className="sr-only">Invoices</h2>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3">
            <div
              role="group"
              aria-label="Filter by status"
              className="-mx-1 flex max-w-full gap-1 overflow-x-auto p-1"
            >
              {["all", ...INVOICE_STATUSES].map((status) => (
                <button
                  key={status}
                  type="button"
                  aria-pressed={statusFilter === status}
                  onClick={() => setStatusFilter(status)}
                  className={cn(
                    "h-8 whitespace-nowrap rounded-lg px-3 text-[13px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring max-lg:h-11",
                    statusFilter === status
                      ? "bg-info-bg text-info"
                      : "text-muted-foreground hover:bg-muted"
                  )}
                >
                  {statusName(status)}
                  <span className="ml-1.5 tabular-nums">{countFor(status)}</span>
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-80">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                aria-label="Search invoices"
                placeholder="Search by number or customer"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Invoice #</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">GST</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredInvoices.length > 0 ? (
                filteredInvoices.map((invoice) => (
                  <TableRow key={invoice._id}>
                    <TableCell className="whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handlePreview(invoice)}
                        className="rounded font-semibold text-link hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {invoice.invoiceNumber}
                      </button>
                    </TableCell>
                    <TableCell className="min-w-[160px]">{invoice.customerName}</TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatDate(invoice.invoiceDate)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right font-semibold tabular-nums">
                      {formatCurrency(invoice.grandTotal, invoice.currency)}
                      {invoice.status === "partial" && (
                        <span className="block text-xs font-normal text-muted-foreground">
                          {formatCurrency(getPaymentState(invoice).balance, invoice.currency)} left
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right tabular-nums text-muted-foreground">
                      {formatCurrency(invoice.totalGst, invoice.currency)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs">
                      {invoice.emailSent ? (
                        <>
                          <span className="block font-semibold">Sent</span>
                          {invoice.emailSentAt && (
                            <span className="text-muted-foreground">
                              {new Date(invoice.emailSentAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                              {", "}
                              {new Date(invoice.emailSentAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-muted-foreground">Not sent</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusSelect
                        status={invoice.status}
                        label={`Status of ${invoice.invoiceNumber}`}
                        onChange={(status) => handleStatusChange(invoice._id!, status)}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-0.5">
                        <IconAction icon={Eye} label="Preview Invoice" onClick={() => handlePreview(invoice)} />
                        <IconAction icon={Edit} label="Edit Invoice" onClick={() => handleEdit(invoice._id!)} />
                        {invoice.status !== "cancelled" && (
                          <IconAction icon={Banknote} label="Record payment" onClick={() => setPaymentInvoice(invoice)} />
                        )}
                        {invoice.status !== "cancelled" && (
                          <IconAction
                            icon={ArrowRightLeft}
                            label={invoice.currency === "USD" ? "Change to rupees (₹)" : "Change to dollars ($)"}
                            onClick={() => setCurrencyInvoice(invoice)}
                          />
                        )}
                        <IconAction icon={Download} label="Download PDF" onClick={() => handleDownload(invoice)} />
                        <IconAction icon={Mail} label="Send Email" onClick={() => handleSendEmailClick(invoice)} />
                        <IconAction icon={Trash2} label="Delete Invoice" danger onClick={() => handleDeleteClick(invoice._id!)} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <EmptyRow colSpan={8} title="No invoices found">
                  {invoices.length > 0
                    ? "Try another status or search."
                    : "Create your first invoice and it will show up here."}
                </EmptyRow>
              )}
            </TableBody>
          </Table>
        </Card>

        {/* Preview Dialog */}
        <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>Invoice Preview</DialogTitle>
            </DialogHeader>
            {selectedInvoice && <InvoicePreview {...getPreviewProps(selectedInvoice)} />}
          </DialogContent>
        </Dialog>

        <PaymentDialog
          invoice={paymentInvoice}
          onClose={() => setPaymentInvoice(null)}
          onSaved={(updated) => {
            replaceInvoice(updated);
            setPaymentInvoice(updated);
          }}
        />

        <CurrencyDialog
          invoice={currencyInvoice}
          onClose={() => setCurrencyInvoice(null)}
          onSaved={replaceInvoice}
        />

        <ConfirmDialog
          open={isDeleteDialogOpen}
          onClose={() => setIsDeleteDialogOpen(false)}
          onConfirm={confirmDelete}
          title="Delete Invoice"
          description="Are you sure you want to delete this invoice? This action cannot be undone."
        />

        {/* Hidden Invoice for Download */}
        <div className="fixed left-[-9999px] top-0">
          {downloadingInvoice && (
            <div ref={downloadRef}>
              <InvoicePreview {...getPreviewProps(downloadingInvoice)} showActions={false} />
            </div>
          )}
        </div>

        {/* Hidden Invoice for Email PDF Generation */}
        <div className="fixed left-[-9999px] top-0">
          {emailInvoice && (
            <div ref={emailRenderRef}>
              <InvoicePreview {...getPreviewProps(emailInvoice)} showActions={false} />
            </div>
          )}
        </div>

        {/* Send Email Confirmation Dialog */}
        <Dialog open={isSendEmailOpen} onOpenChange={setIsSendEmailOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Send Invoice via Email</DialogTitle>
              <DialogDescription>
                Confirm invoice details and recipient before sending.
              </DialogDescription>
            </DialogHeader>
            {emailInvoice && (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <p className="text-[13px] font-medium leading-none">Customer Name</p>
                    <p className="py-2 text-sm">{emailInvoice.customerName}</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email-recipient">Customer Email *</Label>
                    <Input
                      id="email-recipient"
                      type="email"
                      value={emailRecipient}
                      onChange={(e) => setEmailRecipient(e.target.value)}
                      placeholder="customer@email.com"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email-subject">Subject</Label>
                  <Input
                    id="email-subject"
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    placeholder="Invoice Subject"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email-body">Email Preview</Label>
                  <Textarea
                    id="email-body"
                    value={emailBody}
                    onChange={(e) => setEmailBody(e.target.value)}
                    rows={9}
                    className="resize-y"
                  />
                </div>

                <p className="flex gap-2.5 rounded-lg bg-info-bg px-3.5 py-3 text-[13px] text-info">
                  <Paperclip className="mt-0.5 h-4 w-4 shrink-0" />
                  <span className="min-w-0 break-words">
                    <strong>Attachment:</strong>{" "}
                    {`Invoice-${emailInvoice.invoiceNumber.replace(/\//g, "-")}.pdf`} will be
                    automatically generated and attached.
                  </span>
                </p>
              </div>
            )}
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setIsSendEmailOpen(false)}
                disabled={isSendingEmail}
              >
                Cancel
              </Button>
              <Button onClick={handleSendEmail} disabled={isSendingEmail || !emailRecipient}>
                {isSendingEmail ? (
                  sendingEmailState === "generating_pdf" ? "Generating Attachment..." : "Sending Email..."
                ) : (
                  <>
                    <Mail className="h-4 w-4" /> Send Email
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
