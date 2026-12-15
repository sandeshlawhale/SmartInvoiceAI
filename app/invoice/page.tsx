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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatDate } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Eye, Edit, Trash2, Download, Mail } from "lucide-react";
import type { Invoice, Seller } from "@/types";
import { createInvoicePdf } from "@/lib/invoice-pdf";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { InvoicePreview, InvoiceCustomizationData } from "@/components/invoice-preview";
import { Textarea } from "@/components/ui/textarea";

export default function InvoiceTrackerPage() {
  const router = useRouter();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [invoiceToDelete, setInvoiceToDelete] = useState<string | null>(null);
  const [downloadingInvoice, setDownloadingInvoice] = useState<Invoice | null>(null);
  const [defaultSeller, setDefaultSeller] = useState<Seller | null>(null);
  const [customization, setCustomization] = useState<InvoiceCustomizationData | null>(null);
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
    fetchCustomization();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const fetchCustomization = async () => {
    try {
      const response = await fetch("/api/invoice-customization");
      if (response.ok) {
        const data = await response.json();
        setCustomization(data);
      }
    } catch (error) {
      console.error("Error fetching customization:", error);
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
      const url =
        statusFilter === "all"
          ? "/api/invoices"
          : `/api/invoices?status=${statusFilter}`;
      const response = await fetch(url);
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

  const handleDownload = (invoice: Invoice) => {
    setDownloadingInvoice(invoice);
  };

  const handleSendEmailClick = async (invoice: Invoice) => {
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
        const bizName = invoice.sellerDetails?.businessName || customization?.businessName || defaultSeller?.businessName || "Smart Invoice AI";
        
        const placeholders: Record<string, string> = {
          "{{customerName}}": invoice.customerName,
          "{{businessName}}": bizName,
          "{{invoiceNumber}}": invoice.invoiceNumber,
          "{{invoiceDate}}": formatDate(invoice.invoiceDate),
          "{{totalAmount}}": formatCurrency(invoice.grandTotal),
          "{{dueDate}}": invoice.dueDate ? formatDate(invoice.dueDate) : "",
        };

        let subjectTpl = settings.emailSubject || "Invoice {{invoiceNumber}} from {{businessName}}";
        let bodyTpl = settings.emailBody || "";

        // Process reviewLink placeholder
        if (settings.reviewLink) {
          bodyTpl = bodyTpl.replace(/\{\{reviewLink\}\}/g, settings.reviewLink);
        } else {
          // Remove entire line containing {{reviewLink}}
          bodyTpl = bodyTpl.replace(/^.*\{\{reviewLink\}\}.*$/gm, "");
        }

        // Replace other placeholders
        Object.entries(placeholders).forEach(([key, val]) => {
          subjectTpl = subjectTpl.replaceAll(key, val);
          bodyTpl = bodyTpl.replaceAll(key, val);
        });

        // Clean double lines
        bodyTpl = bodyTpl.replace(/\n{3,}/g, "\n\n").trim();

        // Append signature
        if (settings.emailSignature) {
          bodyTpl = bodyTpl + "\n\n" + settings.emailSignature;
        }

        setEmailSubject(subjectTpl);
        setEmailBody(bodyTpl);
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

  const handleStatusChange = async (id: string, newStatus: string) => {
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

  const handlePreview = (invoice: Invoice) => {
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
    },
    items: invoice.items,
    subtotal: invoice.subtotal,
    totalGst: invoice.totalGst,
    grandTotal: invoice.grandTotal,
    notes: invoice.notes,
    customField: invoice.customField,
    discountName: invoice.discountName,
    discountDescription: invoice.discountDescription,
    discountType: invoice.discountType,
    discountValue: invoice.discountValue,
    taxType: invoice.taxType,
    placeOfSupply: invoice.placeOfSupply,
    reverseCharge: invoice.reverseCharge,
    customization: customization || undefined,
  });

  const filteredInvoices = invoices.filter((invoice) => {
    const matchesSearch =
      invoice.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      invoice.customerName.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  if (loading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <Skeleton className="h-4 w-64" />
            </div>
          </div>
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-24" />
            </CardHeader>
            <CardContent>
              <div className="flex gap-4">
                <Skeleton className="h-10 flex-1" />
                <Skeleton className="h-10 w-48" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-24" />
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-muted-foreground">View and manage all your invoices</p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Filters</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4">
              <Input
                placeholder="Search by invoice number or customer..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1"
              />
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="sent">Sent</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="overdue">Overdue</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Invoices</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice #</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>GST</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredInvoices.length > 0 ? (
                  filteredInvoices.map((invoice) => (
                    <TableRow key={invoice._id}>
                      <TableCell className="font-medium">
                        {invoice.invoiceNumber}
                      </TableCell>
                      <TableCell>{invoice.customerName}</TableCell>
                      <TableCell>{formatDate(invoice.invoiceDate)}</TableCell>
                      <TableCell>{formatCurrency(invoice.grandTotal)}</TableCell>
                      <TableCell>{formatCurrency(invoice.totalGst)}</TableCell>
                      <TableCell>
                        {invoice.emailSent ? (
                          <div className="flex flex-col text-xs text-green-700 dark:text-green-400">
                            <span className="font-semibold flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-green-600"></span> Sent
                            </span>
                            <span className="text-[10px] text-muted-foreground mt-0.5 leading-none">
                              {invoice.emailSentAt ? new Date(invoice.emailSentAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : ''}
                            </span>
                            <span className="text-[10px] text-muted-foreground leading-none">
                              {invoice.emailSentAt ? new Date(invoice.emailSentAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }) : ''}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">Not Sent</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Select
                          value={invoice.status}
                          onValueChange={(val) => handleStatusChange(invoice._id!, val)}
                        >
                          <SelectTrigger className={`h-8 w-32 border-0 ${invoice.status === "paid"
                            ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                            : invoice.status === "sent"
                              ? "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400"
                              : invoice.status === "overdue"
                                ? "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"
                                : "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300"
                            }`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="draft">Draft</SelectItem>
                            <SelectItem value="sent">Sent</SelectItem>
                            <SelectItem value="paid">Paid</SelectItem>
                            <SelectItem value="overdue">Overdue</SelectItem>
                            <SelectItem value="cancelled">Cancelled</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handlePreview(invoice)}
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Preview Invoice</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>

                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleEdit(invoice._id!)}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Edit Invoice</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>

                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleDownload(invoice)}
                                >
                                  <Download className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Download PDF</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>

                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleSendEmailClick(invoice)}
                                >
                                  <Mail className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Send Email</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>

                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleDeleteClick(invoice._id!)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Delete Invoice</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground">
                      No invoices found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Preview Dialog */}
        <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
          <DialogContent className="max-w-4xl h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Invoice Preview</DialogTitle>
            </DialogHeader>
            {selectedInvoice && (
              <InvoicePreview {...getPreviewProps(selectedInvoice)} />
            )}
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Invoice</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete this invoice? This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={confirmDelete}>
                Delete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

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
              <DialogTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5 text-primary" /> Send Invoice via Email
              </DialogTitle>
              <DialogDescription>
                Confirm invoice details and recipient before sending.
              </DialogDescription>
            </DialogHeader>
            {emailInvoice && (
              <div className="space-y-4 my-2">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-muted-foreground block">Customer Name</span>
                    <span className="text-sm font-medium">{emailInvoice.customerName}</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-muted-foreground block">Customer Email</span>
                    <Input
                      type="email"
                      value={emailRecipient}
                      onChange={(e) => setEmailRecipient(e.target.value)}
                      placeholder="customer@email.com"
                      className="h-8 text-xs focus-visible:ring-primary/50"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-xs font-semibold text-muted-foreground block">Subject</span>
                  <Input
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    placeholder="Invoice Subject"
                    className="h-8 text-xs focus-visible:ring-primary/50"
                  />
                </div>

                <div className="space-y-1">
                  <span className="text-xs font-semibold text-muted-foreground block">Email Preview</span>
                  <Textarea
                    value={emailBody}
                    onChange={(e) => setEmailBody(e.target.value)}
                    rows={8}
                    className="text-xs font-sans resize-y focus-visible:ring-primary/50"
                  />
                </div>

                <div className="bg-blue-50 dark:bg-blue-950/20 p-2.5 rounded border border-blue-100 dark:border-blue-900/40 text-[10px] text-blue-700 dark:text-blue-400">
                  <strong>Attachment:</strong> Invoice-{emailInvoice.invoiceNumber.replace(/\//g, "-")}.pdf will be automatically generated and attached.
                </div>
              </div>
            )}
            <DialogFooter>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsSendEmailOpen(false)}
                disabled={isSendingEmail}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleSendEmail}
                disabled={isSendingEmail || !emailRecipient}
                className="flex items-center gap-1.5"
              >
                {isSendingEmail ? (
                  <>
                    {sendingEmailState === "generating_pdf" ? "Generating Attachment..." : "Sending Email..."}
                  </>
                ) : (
                  <>
                    <Mail className="h-3.5 w-3.5" /> Send Email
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
