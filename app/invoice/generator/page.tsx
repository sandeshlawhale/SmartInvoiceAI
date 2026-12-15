"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { InvoicePreview, InvoiceCustomizationData } from "@/components/invoice-preview";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency, formatPhoneNumber } from "@/lib/utils";
import { Plus, Trash2, Sparkles } from "lucide-react";
import type { Customer, Product, InvoiceItem, Seller } from "@/types";
import { AsyncCombobox } from "@/components/ui/async-combobox";
import { SellerDialog } from "@/components/sellers/seller-dialog";
import { CustomerDialog } from "@/components/customers/customer-dialog";
import { ProductNameInput } from "@/components/invoice/product-name-input";
import { IncludedItems } from "@/components/invoice/included-items";
import { calculateInvoiceTotals, calculateLineTotal } from "@/lib/invoice-totals";
import { GST_STATE_LIST, GST_STATES, resolveGst } from "@/lib/gst";
import { cleanIncludes, normalizeName } from "@/lib/product-utils";
import { useModalStore } from "@/store/useModalStore";

// Defined outside the component so the comboboxes don't refetch on every render
const searchSellers = async (query: string) => {
  const res = await fetch(`/api/sellers?search=${encodeURIComponent(query)}`);
  const data = await res.json();
  return data.map((s: Seller) => ({
    value: s._id,
    label: s.businessName,
  }));
};

const searchCustomers = async (query: string) => {
  const res = await fetch(`/api/customers?search=${encodeURIComponent(query)}`);
  const data = await res.json();
  return data.map((c: Customer) => ({
    value: c._id,
    label: c.name,
    phone: c.phone
  }));
};

export default function InvoiceGeneratorPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <InvoiceGeneratorContent />
    </Suspense>
  );
}

function InvoiceGeneratorContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const invoiceId = searchParams.get("invoiceId");
  const [products, setProducts] = useState<Product[]>([]);
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [selectedSellerId, setSelectedSellerId] = useState<string>("");
  const [selectedSeller, setSelectedSeller] = useState<Seller | null>(null);
  // On edit, the seller saved on the invoice is kept unless the user picks another
  const [sellerChanged, setSellerChanged] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const { onOpenSellerModal, onOpenCustomerModal } = useModalStore();
  const { toast } = useToast();

  // Invoice form state
  const [invoiceNumber, setInvoiceNumber] = useState("");
  // Until the user types their own number, the next one in the series is used
  const [numberEdited, setNumberEdited] = useState(false);
  const [savedCount, setSavedCount] = useState(0);
  // Empty means: use the customer's state
  const [chosenPlaceOfSupply, setChosenPlaceOfSupply] = useState("");
  const [reverseCharge, setReverseCharge] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split("T")[0]);
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [aiInput, setAiInput] = useState("");
  const [newCustomerName, setNewCustomerName] = useState("");
  const [customField, setCustomField] = useState("");
  const [status, setStatus] = useState<string>("draft");
  const [customization, setCustomization] = useState<InvoiceCustomizationData | null>(null);

  // Discount form state
  const [discountName, setDiscountName] = useState("");
  const [discountDescription, setDiscountDescription] = useState("");
  const [discountType, setDiscountType] = useState<"flat" | "percentage">("flat");
  const [discountValue, setDiscountValue] = useState<number>(0);

  useEffect(() => {
    fetchData();
    fetchCustomization();
    if (invoiceId) {
      fetchInvoiceDetails(invoiceId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoiceId]);

  // Show the number this invoice will get. Each seller has its own series.
  useEffect(() => {
    if (invoiceId || numberEdited || loading) return;
    let outdated = false;
    const params = new URLSearchParams({ sellerId: selectedSellerId, date: invoiceDate });
    fetch(`/api/invoices/next-number?${params}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!outdated && data) setInvoiceNumber(data.invoiceNumber);
      })
      .catch((error) => console.error("Error getting the next invoice number:", error));
    return () => {
      outdated = true;
    };
  }, [invoiceId, numberEdited, loading, selectedSellerId, invoiceDate, savedCount]);

  const fetchCustomization = async () => {
    try {
      const res = await fetch("/api/invoice-customization");
      if (res.ok) {
        const data = await res.json();
        setCustomization(data);
      }
    } catch (error) {
      console.error("Error loading invoice customization:", error);
    }
  };

  const fetchInvoiceDetails = async (id: string) => {
    try {
      const res = await fetch(`/api/invoices/${id}`);
      if (res.ok) {
        const invoice = await res.json();
        setInvoiceNumber(invoice.invoiceNumber);
        setInvoiceDate(new Date(invoice.invoiceDate).toISOString().split("T")[0]);
        if (invoice.dueDate) setDueDate(new Date(invoice.dueDate).toISOString().split("T")[0]);
        setNotes(invoice.notes || "");
        setCustomField(invoice.customField || "");
        setStatus(invoice.status || "draft");
        setItems(invoice.items);
        setDiscountName(invoice.discountName || "");
        setDiscountDescription(invoice.discountDescription || "");
        setDiscountType(invoice.discountType || "flat");
        setDiscountValue(invoice.discountValue || 0);
        setChosenPlaceOfSupply(invoice.placeOfSupply || "");
        setReverseCharge(Boolean(invoice.reverseCharge));

        // Show the seller saved on the invoice, not the default one
        if (invoice.sellerDetails) setSelectedSeller(invoice.sellerDetails);
        setSelectedSellerId(invoice.sellerId || invoice.sellerDetails?.businessName || "");

        // Set customer: saved details first, then the current customer record
        setSelectedCustomer({
          userId: invoice.userId,
          name: invoice.customerName,
          email: invoice.customerEmail,
          phone: invoice.customerPhone,
          address: invoice.customerAddress,
          city: invoice.customerCity,
          state: invoice.customerState,
          pincode: invoice.customerPincode,
          gstin: invoice.customerGstin,
        });
        if (invoice.customerId) {
          setSelectedCustomerId(invoice.customerId);
          const customerRes = await fetch(`/api/customers/${invoice.customerId}`);
          if (customerRes.ok) {
            const customer = await customerRes.json();
            setSelectedCustomer(customer);
          }
        }
      }
    } catch (error) {
      console.error("Error fetching invoice:", error);
      toast({
        title: "Error",
        description: "Failed to load invoice details",
        variant: "destructive",
      });
    }
  };

  const fetchData = async () => {
    try {
      const [productsRes] = await Promise.all([
        fetch("/api/products"),
      ]);

      if (productsRes.ok) {
        const productsData = await productsRes.json();
        setProducts(productsData);
      }

      // Initial fetch for default seller
      const sellersRes = await fetch("/api/sellers");
      if (sellersRes.ok) {
        const sellersData = await sellersRes.json();
        setSellers(sellersData);
        if (!invoiceId && sellersData.length > 0) {
          const defaultSeller = sellersData.find((s: Seller) => s.isDefault) || sellersData[0];
          if (defaultSeller._id) {
            setSelectedSellerId(defaultSeller._id);
            setSelectedSeller(defaultSeller);
          }
        }
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCustomerSelect = async (customerId: string) => {
    setChosenPlaceOfSupply("");
    setSelectedCustomerId(customerId);
    if (customerId) {
      const res = await fetch(`/api/customers/${customerId}`);
      if (res.ok) {
        const customer = await res.json();
        setSelectedCustomer(customer);
      }
    } else {
      setSelectedCustomer(null);
    }
  };

  const handleSellerSelect = async (sellerId: string) => {
    setSelectedSellerId(sellerId);
    setSellerChanged(true);
    if (sellerId) {
      const existing = sellers.find(s => s._id === sellerId);
      if (existing) {
        setSelectedSeller(existing);
      } else {
        const res = await fetch(`/api/sellers/${sellerId}`);
        if (res.ok) {
          const seller = await res.json();
          setSelectedSeller(seller);
          if (seller.customField) {
            setCustomField(seller.customField);
          }
        }
      }
    } else {
      setSelectedSeller(null);
      setCustomField("");
    }
  };

  const addItem = () => {
    setItems([
      ...items,
      {
        name: "",
        quantity: 1,
        price: 0,
        gst: 0,
        total: 0,
        description: "",
      },
    ]);
  };

  const updateItem = (index: number, field: keyof InvoiceItem, value: string | number | string[]) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };

    // A renamed item is no longer the product that was picked
    if (field === "name") newItems[index].productId = undefined;

    // Recalculate total
    if (field === "quantity" || field === "price" || field === "gst") {
      newItems[index].total = calculateLineTotal(newItems[index]);
    }

    setItems(newItems);
  };

  const findProduct = (name: string) =>
    products.find((p) => normalizeName(p.name) === normalizeName(name));

  const handleProductSelect = (index: number, product: Product) => {
    const newItems = [...items];
    newItems[index] = {
      ...newItems[index],
      productId: product._id,
      name: product.name,
      price: product.price,
      gst: product.gst,
      hsnCode: product.hsnCode,
      description: "",
      includes: [...(product.includes || [])],
    };
    newItems[index].total = calculateLineTotal(newItems[index]);
    setItems(newItems);
  };

  const saveIncludesToProduct = async (product: Product, includes: string[] | undefined) => {
    try {
      const res = await fetch(`/api/products/${product._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ includes: cleanIncludes(includes) }),
      });
      if (!res.ok) throw new Error("Failed to update product");
      const updated: Product = await res.json();
      setProducts((prev) => prev.map((p) => (p._id === updated._id ? updated : p)));
      toast({ title: "Success", description: `Included items saved to ${updated.name}` });
    } catch {
      toast({
        title: "Error",
        description: "Failed to save included items to the product",
        variant: "destructive",
      });
    }
  };

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleAiFill = async () => {
    if (!aiInput.trim()) {
      toast({
        title: "Error",
        description: "Please enter some text for AI to process",
        variant: "destructive",
      });
      return;
    }

    setAiLoading(true);
    try {
      const response = await fetch("/api/ai/fill-invoice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: aiInput }),
      });

      if (!response.ok) {
        throw new Error("AI processing failed");
      }

      const data = await response.json();

      // Fill buyer information
      if (data.buyer?.customerId) {
        await handleCustomerSelect(data.buyer.customerId);
      } else if (data.buyer?.name) {
        const customerRes = await fetch("/api/customers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data.buyer),
        });
        if (!customerRes.ok) throw new Error("Failed to create customer");
        const newCustomer = await customerRes.json();
        setChosenPlaceOfSupply("");
        setSelectedCustomerId(newCustomer._id);
        setSelectedCustomer(newCustomer);
      }

      // Fill products
      if (data.products && data.products.length > 0) {
        setItems(
          data.products.map((product: { name: string; quantity?: number; price?: number; gst?: number; hsnCode?: string; includes?: string[] }) => ({
            name: product.name,
            quantity: product.quantity || 1,
            price: product.price || 0,
            gst: product.gst || 0,
            hsnCode: product.hsnCode || "",
            includes: product.includes || [],
            total: calculateLineTotal({
              quantity: product.quantity || 1,
              price: product.price || 0,
              gst: product.gst || 0,
            }),
          }))
        );
      }

      // Fill invoice date if provided
      if (data.invoice?.date) {
        setInvoiceDate(data.invoice.date);
      }

      if (data.invoice?.notes) {
        setNotes(data.invoice.notes);
      }

      toast({
        title: "Success",
        description: "Invoice form filled successfully!",
      });
    } catch {
      toast({
        title: "Error",
        description: "Failed to process AI input",
        variant: "destructive",
      });
    } finally {
      setAiLoading(false);
    }
  };

  const handleSave = async () => {
    if (!selectedCustomer) {
      toast({
        title: "Error",
        description: "Please select a customer",
        variant: "destructive",
      });
      return;
    }

    if (items.length === 0) {
      toast({
        title: "Error",
        description: "Please add at least one item",
        variant: "destructive",
      });
      return;
    }

    if (items.some((item) => !item.name.trim() || item.quantity < 1)) {
      toast({
        title: "Error",
        description: "Every item needs a name and a quantity of at least 1",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      const url = invoiceId ? `/api/invoices/${invoiceId}` : "/api/invoices";
      const method = invoiceId ? "PUT" : "POST";

      const response = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          // Left out for automatic numbers: the server gives the next free one
          invoiceNumber: invoiceId || numberEdited ? invoiceNumber : undefined,
          placeOfSupply: gst.placeOfSupply,
          reverseCharge,
          customerId: selectedCustomerId || undefined,
          sellerId: !invoiceId || sellerChanged ? selectedSellerId || undefined : undefined,
          customerName: selectedCustomer.name,
          customerEmail: selectedCustomer.email,
          customerPhone: formatPhoneNumber(selectedCustomer.phone),
          customerAddress: selectedCustomer.address,
          customerCity: selectedCustomer.city,
          customerState: selectedCustomer.state,
          customerPincode: selectedCustomer.pincode,
          customerGstin: selectedCustomer.gstin,
          items,
          invoiceDate,
          dueDate,
          status,
          notes,
          customField,
          discountName,
          discountDescription,
          discountType,
          discountValue,
        }),
      });

      if (response.ok) {
        const { newProducts = [] }: { newProducts?: string[] } = await response.json();
        toast({
          title: "Success",
          description:
            newProducts.length > 0
              ? `Invoice saved. Added to Products: ${newProducts.join(", ")}`
              : "Invoice saved successfully!",
        });

        if (!invoiceId) {
          // Reset form only if creating new
          setItems([]);
          setSelectedCustomerId("");
          setSelectedCustomer(null);
          setNumberEdited(false);
          setSavedCount((count) => count + 1);
          setChosenPlaceOfSupply("");
          setReverseCharge(false);
          setStatus("draft");
          setDueDate("");
          setNotes("");
          setAiInput("");
          setDiscountName("");
          setDiscountDescription("");
          setDiscountType("flat");
          setDiscountValue(0);
          if (newProducts.length > 0) {
            const productsRes = await fetch("/api/products");
            if (productsRes.ok) setProducts(await productsRes.json());
          }
        } else {
          router.push("/invoice"); // Redirect to tracker after edit
        }
      } else {
        const { error } = await response.json().catch(() => ({ error: "" }));
        throw new Error(error || "Failed to save invoice");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save invoice",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const gst = resolveGst(selectedSeller, selectedCustomer, {
    placeOfSupply: chosenPlaceOfSupply,
    reverseCharge,
  });
  const isRegistered = gst.taxType !== "none";
  // What the invoice will contain; typed GST rates stay in the form if the seller has no GSTIN
  const invoiceItems = items.map((item) => {
    const taxed = { ...item, gst: isRegistered ? item.gst : 0 };
    return {
      ...taxed,
      includes: cleanIncludes(item.includes),
      total: calculateLineTotal(taxed, gst),
    };
  });
  const { subtotal, discountAmount, totalGst, grandTotal } = calculateInvoiceTotals(
    invoiceItems,
    discountType,
    discountValue,
    gst
  );

  if (loading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div className="space-y-2">
            <Skeleton className="h-4 w-64" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="lg:col-span-1 space-y-4">
              <Card>
                <CardHeader>
                  <Skeleton className="h-6 w-32" />
                </CardHeader>
                <CardContent className="space-y-4">
                  <Skeleton className="h-24 w-full" />
                  <Skeleton className="h-10 w-full" />
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <Skeleton className="h-6 w-32" />
                </CardHeader>
                <CardContent className="space-y-4">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </CardContent>
              </Card>
            </div>
            <div className="lg:col-span-1">
              <Card>
                <CardHeader>
                  <Skeleton className="h-6 w-24" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-[600px] w-full" />
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <p className="text-muted-foreground">Create and manage invoices</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="lg:col-span-1 space-y-4">
            {/* TOP: AI Input */}
            <div className="lg:col-span-1">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5" />
                    AI Auto Fill
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Enter invoice details in natural language</Label>
                    <Textarea
                      value={aiInput}
                      onChange={(e) => setAiInput(e.target.value)}
                      placeholder="Example: Add 2 jeans worth 1500 each for Rohan Gupta GSTIN 27XXXXX"
                      rows={8}
                    />
                  </div>
                  <Button
                    onClick={handleAiFill}
                    disabled={aiLoading}
                    className="w-full"
                  >
                    {aiLoading ? "Processing..." : "AI Auto Fill"}
                  </Button>
                </CardContent>
              </Card>
            </div>

            {/* BOTTOM: Form */}
            <div className="lg:col-span-1 space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Invoice Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Invoice Number</Label>
                    <Input
                      value={invoiceNumber}
                      onChange={(e) => {
                        setInvoiceNumber(e.target.value);
                        setNumberEdited(e.target.value !== "");
                      }}
                    />
                    {!invoiceId && (
                      <p className="text-xs text-muted-foreground">
                        {numberEdited
                          ? "Clear this box to go back to automatic numbering."
                          : "Next number in this seller's series. You can type your own."}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label>Status</Label>
                    <Select value={status} onValueChange={setStatus}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="sent">Sent</SelectItem>
                        <SelectItem value="paid">Paid</SelectItem>
                        <SelectItem value="overdue">Overdue</SelectItem>
                        <SelectItem value="cancelled">Cancelled</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Seller</Label>

                    <AsyncCombobox
                      label="Seller"
                      fetcher={searchSellers}
                      value={selectedSellerId}
                      onSelect={handleSellerSelect}
                      onCreate={() => onOpenSellerModal()}
                      placeholder="Select or add seller..."
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Customer</Label>

                    <AsyncCombobox
                      label="Customer"
                      fetcher={searchCustomers}
                      value={selectedCustomerId}
                      onSelect={handleCustomerSelect}
                      onCreate={(query) => {
                        setNewCustomerName(query);
                        onOpenCustomerModal();
                      }}
                      placeholder="Select or add customer..."
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Invoice Date</Label>
                      <Input
                        type="date"
                        value={invoiceDate}
                        onChange={(e) => setInvoiceDate(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Due Date</Label>
                      <Input
                        type="date"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                      />
                    </div>
                  </div>

                  {isRegistered ? (
                    <div className="space-y-2">
                      <Label>Place of Supply</Label>
                      <Select value={gst.placeOfSupply || ""} onValueChange={setChosenPlaceOfSupply}>
                        <SelectTrigger aria-label="Place of supply">
                          <SelectValue placeholder="Select state" />
                        </SelectTrigger>
                        <SelectContent>
                          {GST_STATE_LIST.map(({ code, name }) => (
                            <SelectItem key={code} value={code}>
                              {name} ({code})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground">
                        {!gst.taxType
                          ? "Add a valid GSTIN or state to the seller, so GST can be worked out."
                          : gst.taxType === "intra"
                            ? "Same state as the seller: CGST + SGST."
                            : `${GST_STATES[gst.placeOfSupply || ""]} is a different state from the seller: IGST.`}
                      </p>
                      <label className="flex cursor-pointer items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={reverseCharge}
                          onChange={(e) => setReverseCharge(e.target.checked)}
                          className="h-4 w-4 accent-primary"
                        />
                        Reverse charge (the customer pays the GST)
                      </label>
                    </div>
                  ) : (
                    <p className="rounded border bg-muted/30 p-2 text-xs text-muted-foreground">
                      {selectedSeller
                        ? "This seller has no GSTIN, so no GST is charged. If the business is registered, add its GSTIN in Profiles."
                        : "Select a seller. GST is only charged when the seller has a GSTIN."}
                    </p>
                  )}

                  <div className="space-y-2">
                    <Label>Items</Label>
                    <div className="space-y-2">
                      {items.map((item, index) => {
                        const product = findProduct(item.name);
                        return (
                        <div key={index} className="flex gap-2 items-end border p-2 rounded">
                          <div className="flex-1 space-y-1">
                            <ProductNameInput
                              value={item.name}
                              products={products}
                              onChange={(name) => updateItem(index, "name", name)}
                              onSelect={(product) => handleProductSelect(index, product)}
                            />

                            <div className="grid grid-cols-2 gap-2 mt-2">
                              <Input
                                type="number"
                                placeholder="Qty"
                                value={item.quantity}
                                onChange={(e) =>
                                  updateItem(index, "quantity", Number(e.target.value))
                                }
                              />
                              <Input
                                type="number"
                                placeholder="Price"
                                value={item.price}
                                onChange={(e) =>
                                  updateItem(index, "price", Number(e.target.value))
                                }
                              />
                              {isRegistered && (
                                <Input
                                  type="number"
                                  placeholder="GST %"
                                  aria-label="GST %"
                                  value={item.gst}
                                  onChange={(e) =>
                                    updateItem(index, "gst", Number(e.target.value))
                                  }
                                />
                              )}
                              <Input
                                placeholder="HSN/SAC"
                                value={item.hsnCode || ""}
                                onChange={(e) => updateItem(index, "hsnCode", e.target.value)}
                              />
                            </div>
                            <Input
                              placeholder="Item description (shows below product name)"
                              value={item.description || ""}
                              onChange={(e) =>
                                updateItem(index, "description", e.target.value)
                              }
                              className="mt-1 text-xs"
                            />
                            <IncludedItems
                              value={item.includes || []}
                              packageItems={product && (product.includes || [])}
                              onChange={(includes) => updateItem(index, "includes", includes)}
                              onSaveToProduct={() =>
                                product && saveIncludesToProduct(product, item.includes)
                              }
                            />
                          </div>
                          <Button
                            variant="destructive"
                            size="icon"
                            onClick={() => removeItem(index)}
                            className="mb-2"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        );
                      })}
                      <Button variant="outline" onClick={addItem} className="w-full">
                        <Plus className="mr-2 h-4 w-4" />
                        Add Item
                      </Button>
                    </div>
                  </div>

                  {/* Discount options just above custom fields */}
                  <div className="border p-3 rounded space-y-3 bg-muted/30">
                    <h4 className="font-semibold text-sm">Discount Settings</h4>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Discount Name</Label>
                        <Input
                          value={discountName}
                          onChange={(e) => setDiscountName(e.target.value)}
                          placeholder="Festival Discount"
                          className="h-8 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Discount Value</Label>
                        <Input
                          type="number"
                          value={discountValue || ""}
                          onChange={(e) => setDiscountValue(Number(e.target.value))}
                          placeholder="0"
                          className="h-8 text-xs"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Discount Type</Label>
                        <Select
                          value={discountType}
                          onValueChange={(val: "flat" | "percentage") => setDiscountType(val)}
                        >
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="flat">Flat (INR)</SelectItem>
                            <SelectItem value="percentage">Percentage (%)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Description</Label>
                        <Input
                          value={discountDescription}
                          onChange={(e) => setDiscountDescription(e.target.value)}
                          placeholder="Apply discount description"
                          className="h-8 text-xs"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Custom Field</Label>
                    <Textarea
                      value={customField}
                      onChange={(e) => setCustomField(e.target.value)}
                      placeholder="Bank Details, Terms, etc."
                    />
                  </div>

                  <div className="space-y-0">
                    <Label>Notes</Label>
                    <Textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Additional notes..."
                    />
                  </div>

                  <div className="space-y-2 pt-4 border-t">
                    <div className="flex justify-between">
                      <span>Subtotal:</span>
                      <span>{formatCurrency(subtotal)}</span>
                    </div>
                    {discountAmount > 0 && (
                      <div className="flex justify-between">
                        <span>Discount:</span>
                        <span>-{formatCurrency(discountAmount)}</span>
                      </div>
                    )}
                    {isRegistered && (
                      <div className="flex justify-between">
                        <span>GST:</span>
                        <span>{formatCurrency(totalGst)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold text-lg">
                      <span>Grand Total:</span>
                      <span>{formatCurrency(grandTotal)}</span>
                    </div>
                  </div>

                  <Button onClick={handleSave} disabled={saving} className="w-full">
                    {saving ? "Saving..." : "Save Invoice"}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* RIght: Invoice Preview */}
          <div className="lg:col-span-1">
            <InvoicePreview
              invoiceNumber={invoiceNumber}
              invoiceDate={invoiceDate}
              dueDate={dueDate}
              seller={selectedSeller || undefined}
              buyer={selectedCustomer || undefined}
              items={invoiceItems}
              taxType={gst.taxType}
              placeOfSupply={gst.placeOfSupply}
              reverseCharge={gst.reverseCharge}
              subtotal={subtotal}
              totalGst={totalGst}
              grandTotal={grandTotal}
              notes={notes}
              customField={customField}
              discountName={discountName}
              discountDescription={discountDescription}
              discountType={discountType}
              discountValue={discountValue}
              customization={customization || undefined}
            />
          </div>
        </div>

        <SellerDialog
          onSuccess={(seller) => {
            setSellers([...sellers, seller]);
            handleSellerSelect(seller._id!);
          }}
        />

        <CustomerDialog
          initialName={newCustomerName}
          onSuccess={(customer) => {
            handleCustomerSelect(customer._id!);
          }}
        />
      </div>
    </DashboardLayout>
  );
}
