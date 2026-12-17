"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { InvoicePreview } from "@/components/invoice-preview";
import type { InvoiceDesign } from "@/lib/invoice-design";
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
import { cn, formatCurrency, formatPhoneNumber } from "@/lib/utils";
import { ChevronRight, Plus, Trash2, Sparkles } from "lucide-react";
import type { Customer, Duration, IncludedEntry, Invoice, Payment, PaymentPart, Product, InvoiceItem, Seller } from "@/types";
import { CollapsibleCard } from "@/components/ui/collapsible-card";
import { IconAction } from "@/components/ui/icon-action";
import { PageHeader } from "@/components/layout/page-header";
import { AsyncCombobox } from "@/components/ui/async-combobox";
import { SellerDialog } from "@/components/sellers/seller-dialog";
import { CustomerDialog } from "@/components/customers/customer-dialog";
import { ProductFormDialog } from "@/components/products/product-form-dialog";
import { ProductNameInput } from "@/components/invoice/product-name-input";
import { IncludedItems } from "@/components/invoice/included-items";
import { PaymentPlanFields } from "@/components/invoice/payment-plan-fields";
import { PeriodFields } from "@/components/invoice/period-fields";
import { calculateInvoiceTotals, calculateLineTotal } from "@/lib/invoice-totals";
import {
  convertItems,
  loadExchangeRate,
  rateText,
  toCurrency,
  type Currency,
  type ExchangeRate,
} from "@/lib/currency";
import { CurrencySelect } from "@/components/forms/currency-select";
import { GST_STATE_LIST, GST_STATES, resolveGst } from "@/lib/gst";
import { paymentPlanError } from "@/lib/payments";
import { UNITS, normalizeName } from "@/lib/product-utils";
import { cleanIncludes, parseDuration, productIncludes, resolveItemPeriods, unlinkDefaultDates } from "@/lib/service-period";
import { useModalStore } from "@/store/useModalStore";
import { showIfLimitReached } from "@/store/useAccountStore";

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
    <Suspense fallback={null}>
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
  const [newSellerName, setNewSellerName] = useState("");
  const [newCustomerName, setNewCustomerName] = useState("");
  // Product form for a new item: as the item itself, or as something included in it
  const [newProduct, setNewProduct] = useState<{
    index: number;
    asIncluded: boolean;
    initial: Partial<Product>;
  } | null>(null);
  const [customField, setCustomField] = useState("");
  const [status, setStatus] = useState<Invoice["status"]>("draft");
  // Empty: everything is paid at once
  const [paymentPlan, setPaymentPlan] = useState<PaymentPart[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [currency, setCurrency] = useState<Currency>("INR");
  // Until the user picks one, a new invoice uses the seller's currency
  const [currencyChosen, setCurrencyChosen] = useState(false);
  const [converting, setConverting] = useState(false);
  const [rate, setRate] = useState<ExchangeRate | null>(null);
  const [latestDesign, setLatestDesign] = useState<InvoiceDesign | null>(null);
  // Invoices that were sent keep the design they were saved with
  const [keptDesign, setKeptDesign] = useState<InvoiceDesign | null>(null);
  const [useLatestDesign, setUseLatestDesign] = useState(false);

  // Discount form state
  const [discountName, setDiscountName] = useState("");
  const [discountDescription, setDiscountDescription] = useState("");
  const [discountType, setDiscountType] = useState<"flat" | "percentage">("flat");
  const [discountValue, setDiscountValue] = useState<number>(0);
  const discountBefore = useRef<InvoiceItem["priceBefore"]>();

  // Optional sections that can be folded away
  const [discountOpen, setDiscountOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(true);
  const [termsOpen, setTermsOpen] = useState(true);

  // Ready for products whose price is in the other currency
  useEffect(() => {
    loadExchangeRate()
      .then(setRate)
      .catch((error) => console.error(error));
  }, []);

  useEffect(() => {
    fetchData();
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

  // Each seller can have its own design
  useEffect(() => {
    if (loading) return;
    let outdated = false;
    fetch(`/api/invoice-customization?${new URLSearchParams({ sellerId: selectedSellerId })}`)
      .then((res) => {
        if (!res.ok) throw new Error(`Status ${res.status}`);
        return res.json();
      })
      .then((design) => !outdated && setLatestDesign(design))
      .catch((error) => {
        console.error("Error loading the invoice design:", error);
        if (outdated) return;
        toast({
          title: "Invoice design not loaded",
          description: "The preview uses the default look. Reload the page to try again.",
          variant: "destructive",
        });
      });
    return () => {
      outdated = true;
    };
  }, [loading, selectedSellerId, toast]);

  const fetchInvoiceDetails = async (id: string) => {
    try {
      const res = await fetch(`/api/invoices/${id}`);
      if (res.ok) {
        const invoice = await res.json();
        setInvoiceNumber(invoice.invoiceNumber);
        const invoiceDay = new Date(invoice.invoiceDate).toISOString().split("T")[0];
        setInvoiceDate(invoiceDay);
        if (invoice.dueDate) setDueDate(new Date(invoice.dueDate).toISOString().split("T")[0]);
        setNotes(invoice.notes || "");
        setCustomField(invoice.customField || "");
        setStatus(invoice.status || "draft");
        setCurrency(toCurrency(invoice.currency));
        setPaymentPlan(invoice.paymentPlan || []);
        setPayments(invoice.payments || []);
        if (invoice.status !== "draft") {
          const designRes = await fetch(`/api/invoices/${id}/design`);
          if (designRes.ok) setKeptDesign(await designRes.json());
        }
        setItems(invoice.items.map((item: InvoiceItem) => unlinkDefaultDates(item, invoiceDay)));
        setDiscountName(invoice.discountName || "");
        setDiscountDescription(invoice.discountDescription || "");
        setDiscountType(invoice.discountType || "flat");
        setDiscountValue(invoice.discountValue || 0);
        setDiscountOpen(Boolean(invoice.discountValue));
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
          shippingAddress: invoice.customerShippingAddress,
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
            setCustomField(defaultSeller.customField || "");
            setCurrency(toCurrency(defaultSeller.currency));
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

  /** Switches the invoice to another currency and converts every amount at the live rate. */
  const changeCurrency = async (next: Currency) => {
    if (next === currency) return;
    setConverting(true);
    try {
      const live = await loadExchangeRate();
      setRate(live);
      setItems((prev) =>
        convertItems(prev, currency, next, live.usdToInr).map((item) => ({
          ...item,
          total: calculateLineTotal(item),
        }))
      );
      if (discountType === "flat" && discountValue > 0) {
        const [discount] = convertItems(
          [{ price: discountValue, priceBefore: discountBefore.current }],
          currency,
          next,
          live.usdToInr
        );
        setDiscountValue(discount.price);
        discountBefore.current = discount.priceBefore;
      }
      setCurrency(next);
    } catch (error) {
      toast({
        title: "Currency not changed",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setConverting(false);
    }
  };

  // Swap in the new seller's terms and currency, unless the user has set their own
  const applySellerDefaults = (seller: Seller) => {
    if (!invoiceId && !currencyChosen) changeCurrency(toCurrency(seller.currency));
    if (!customField || customField === selectedSeller?.customField) {
      setCustomField(seller.customField || "");
    }
  };

  const handleSellerSelect = async (sellerId: string) => {
    setSelectedSellerId(sellerId);
    setSellerChanged(true);
    if (sellerId) {
      const existing = sellers.find(s => s._id === sellerId);
      if (existing) {
        setSelectedSeller(existing);
        applySellerDefaults(existing);
      } else {
        const res = await fetch(`/api/sellers/${sellerId}`);
        if (res.ok) {
          const seller = await res.json();
          setSelectedSeller(seller);
          applySellerDefaults(seller);
        }
      }
    } else {
      setSelectedSeller(null);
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

  const patchItem = (index: number, changes: Partial<InvoiceItem>) =>
    setItems(items.map((item, i) => (i === index ? { ...item, ...changes } : item)));

  const updateItem = (index: number, field: keyof InvoiceItem, value: string | number) => {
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
    const from = toCurrency(product.currency);
    let priced: Pick<InvoiceItem, "price" | "priceBefore"> = { price: product.price };
    if (from !== currency) {
      if (rate) {
        [priced] = convertItems([priced], from, currency, rate.usdToInr);
      } else {
        priced = { price: 0 };
        toast({
          title: "Type the price",
          description: `${product.name} is priced in ${from}, and the live exchange rate could not be loaded.`,
          variant: "destructive",
        });
      }
    }
    const newItems = [...items];
    newItems[index] = {
      ...newItems[index],
      productId: product._id,
      name: product.name,
      price: priced.price,
      priceBefore: priced.priceBefore,
      gst: product.gst,
      hsnCode: product.hsnCode,
      unit: product.unit,
      description: product.description || "",
      duration: product.duration,
      startDate: undefined,
      includes: productIncludes(product.includes),
    };
    newItems[index].total = calculateLineTotal(newItems[index]);
    setItems(newItems);
  };

  const handleNewProduct = (product: Product) => {
    if (!newProduct) return;
    setProducts((prev) => [product, ...prev]);
    if (newProduct.asIncluded) {
      patchItem(newProduct.index, {
        includes: [
          ...(items[newProduct.index].includes || []),
          { name: product.name, duration: product.duration },
        ],
      });
    } else {
      handleProductSelect(newProduct.index, product);
    }
  };

  const saveIncludesToProduct = async (product: Product, includes: IncludedEntry[] | undefined) => {
    try {
      const res = await fetch(`/api/products/${product._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ includes }),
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
        body: JSON.stringify({ text: aiInput, currency }),
      });

      if (await showIfLimitReached(response)) return;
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
          data.products.map((product: { name: string; quantity?: number; price?: number; gst?: number; hsnCode?: string; unit?: string; description?: string; duration?: Duration; includes?: IncludedEntry[] }) => ({
            name: product.name,
            quantity: product.quantity || 1,
            price: product.price || 0,
            gst: product.gst || 0,
            hsnCode: product.hsnCode || "",
            unit: product.unit || "",
            description: product.description || "",
            duration: product.duration,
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

    const planError = paymentPlanError(paymentPlan);
    if (planError) {
      setPaymentOpen(true);
      toast({ title: "Error", description: planError, variant: "destructive" });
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
          customerShippingAddress: selectedCustomer.shippingAddress || "",
          useLatestDesign,
          items,
          invoiceDate,
          dueDate,
          status,
          currency,
          exchangeRate: rate?.usdToInr,
          paymentPlan,
          notes,
          customField,
          discountName,
          discountDescription,
          discountType,
          discountValue,
        }),
      });

      if (await showIfLimitReached(response)) return;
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
          setPaymentPlan([]);
          setCurrency(toCurrency(selectedSeller?.currency));
          setCurrencyChosen(false);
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

  const keepsDesign = keptDesign !== null && !sellerChanged && !useLatestDesign;
  const canUpdateDesign =
    keepsDesign && latestDesign && JSON.stringify(keptDesign) !== JSON.stringify(latestDesign);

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
      ...resolveItemPeriods(item, invoiceDate),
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
      <DashboardLayout ownHeader>
        <div role="status" aria-label="Loading">
          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="space-y-5">
              <PageHeader />
              <Card className="space-y-4 p-5">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-20 w-full" />
              </Card>
              <Card className="space-y-4 p-5">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-9 w-full" />
              </Card>
            </div>
            <Skeleton className="h-[calc(100vh-40px)] w-full rounded-xl max-xl:hidden" />
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout ownHeader>
      <div>
        {/* The invoice takes the height of the window; the form gets the width that is left */}
        <div data-sheet-space className="flex gap-5 max-xl:flex-col xl:items-start">
          <div className="min-w-0 flex-1 space-y-5">
            <PageHeader />
            {canUpdateDesign && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3">
                <p className="text-[13px] text-muted-foreground">
                  This invoice keeps the design it was saved with.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setUseLatestDesign(true)}
                >
                  Use latest design
                </Button>
              </div>
            )}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  AI Auto Fill
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="ai-input">Enter invoice details in natural language</Label>
                  <Textarea
                    id="ai-input"
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    placeholder="Example: Add 2 jeans worth 1500 each for Rohan Gupta GSTIN 27XXXXX"
                    rows={3}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-muted-foreground">
                    Check the filled details before you save.
                  </p>
                  <Button onClick={handleAiFill} disabled={aiLoading}>
                    <Sparkles className="h-4 w-4" />
                    {aiLoading ? "Processing..." : "AI Auto Fill"}
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Invoice Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="invoice-number">Invoice Number</Label>
                    <Input
                      id="invoice-number"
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
                    <Label htmlFor="invoice-status">Status</Label>
                    <Select value={status} onValueChange={(value: Invoice["status"]) => setStatus(value)}>
                      <SelectTrigger id="invoice-status">
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="sent">Sent</SelectItem>
                        {/* Comes from recorded payments, so it can't be picked here */}
                        {status === "partial" && (
                          <SelectItem value="partial">Partially paid</SelectItem>
                        )}
                        <SelectItem value="paid">Paid</SelectItem>
                        <SelectItem value="overdue">Overdue</SelectItem>
                        <SelectItem value="cancelled">Cancelled</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="min-w-0 space-y-2">
                    <Label>Seller</Label>
                    <AsyncCombobox
                      label="Seller"
                      fetcher={searchSellers}
                      value={selectedSellerId}
                      onSelect={handleSellerSelect}
                      selectedLabel={selectedSeller?.businessName}
                      onCreate={(query) => {
                        setNewSellerName(query);
                        onOpenSellerModal();
                      }}
                      placeholder="Select or add seller..."
                    />
                  </div>
                  <div className="min-w-0 space-y-2">
                    <Label>Customer</Label>
                    <AsyncCombobox
                      label="Customer"
                      fetcher={searchCustomers}
                      value={selectedCustomerId}
                      selectedLabel={selectedCustomer?.name}
                      onSelect={handleCustomerSelect}
                      onCreate={(query) => {
                        setNewCustomerName(query);
                        onOpenCustomerModal();
                      }}
                      placeholder="Select or add customer..."
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="invoice-date">Invoice Date</Label>
                    <Input
                      id="invoice-date"
                      type="date"
                      value={invoiceDate}
                      onChange={(e) => setInvoiceDate(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="due-date">Due Date (Optional)</Label>
                    <Input
                      id="due-date"
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      aria-describedby="due-date-hint"
                    />
                    <p id="due-date-hint" className="text-xs text-muted-foreground">
                      The last day for the customer to pay.
                    </p>
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="invoice-currency">Currency</Label>
                    <CurrencySelect
                      id="invoice-currency"
                      value={currency}
                      onChange={(next) => {
                        setCurrencyChosen(true);
                        changeCurrency(next);
                      }}
                      disabled={converting || payments.length > 0}
                      describedBy="currency-hint"
                    />
                    <p id="currency-hint" role="status" className="text-xs text-muted-foreground">
                      {payments.length > 0
                        ? "Payments are recorded in this currency. Remove them to change it."
                        : converting
                          ? "Converting..."
                          : `Changing it converts all prices. ${rate ? rateText(rate) : ""}`}
                    </p>
                  </div>
                </div>

                {isRegistered ? (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="place-of-supply">Place of Supply</Label>
                      <Select value={gst.placeOfSupply || ""} onValueChange={setChosenPlaceOfSupply}>
                        <SelectTrigger id="place-of-supply">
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
                    </div>
                    <div className="space-y-2">
                      <p className="text-[13px] font-medium leading-none">Reverse Charge</p>
                      <label className="flex min-h-9 cursor-pointer items-center gap-2 text-sm max-lg:min-h-11">
                        <input
                          type="checkbox"
                          checked={reverseCharge}
                          onChange={(e) => setReverseCharge(e.target.checked)}
                          className="h-4 w-4 accent-primary"
                        />
                        The customer pays the GST
                      </label>
                    </div>
                  </div>
                ) : (
                  <p className="text-[13px] text-muted-foreground">
                    {selectedSeller
                      ? "This seller has no GSTIN, so no GST is charged. If the business is registered, add its GSTIN in Profiles."
                      : "Select a seller. GST is only charged when the seller has a GSTIN."}
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Items</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {items.length === 0 && (
                  <div className="rounded-lg border border-dashed px-5 py-8 text-center text-sm">
                    <p className="font-semibold">No items yet</p>
                    <p className="mt-1 text-muted-foreground">
                      Add one below, or describe the invoice in AI Auto Fill.
                    </p>
                  </div>
                )}
                {items.map((item, index) => {
                  const product = findProduct(item.name);
                  const openProductForm = (name: string) =>
                    setNewProduct({
                      index,
                      asIncluded: false,
                      initial: { ...item, currency, name, duration: item.duration || parseDuration(name) },
                    });
                  const includedCount = cleanIncludes(item.includes).length;
                  return (
                    <div key={index} className="space-y-3 rounded-lg border p-4">
                      <div className="flex flex-wrap items-end gap-x-3 gap-y-2">
                        <div className="min-w-[180px] flex-1 space-y-2">
                          <p className="text-[13px] font-medium leading-none">Product or service</p>
                          <ProductNameInput
                            value={item.name}
                            products={products}
                            onChange={(name) => updateItem(index, "name", name)}
                            onSelect={(product) => handleProductSelect(index, product)}
                            onCreate={openProductForm}
                          />
                        </div>
                        <p className="ml-auto flex h-9 items-center text-sm font-semibold tabular-nums max-lg:h-11">
                          <span className="sr-only">Amount before tax: </span>
                          {formatCurrency(item.price * item.quantity, currency)}
                        </p>
                        <IconAction
                          icon={Trash2}
                          label="Remove item"
                          danger
                          onClick={() => removeItem(index)}
                        />
                      </div>
                      {!product && item.name.trim() && (
                        <p className="text-xs text-muted-foreground">
                          New item.{" "}
                          <button
                            type="button"
                            onClick={() => openProductForm(item.name.trim())}
                            className="font-medium text-link underline-offset-2 hover:underline"
                          >
                            Add full details
                          </button>
                          , or just save the invoice and it goes to Products.
                        </p>
                      )}

                      <div
                        className={cn(
                          "grid grid-cols-2 gap-3",
                          isRegistered ? "sm:grid-cols-5" : "sm:grid-cols-4"
                        )}
                      >
                        <div className="space-y-2">
                          <Label htmlFor={`item-${index}-quantity`}>Quantity</Label>
                          <Input
                            id={`item-${index}-quantity`}
                            type="number"
                            value={item.quantity}
                            onChange={(e) => updateItem(index, "quantity", Number(e.target.value))}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor={`item-${index}-unit`}>Unit</Label>
                          <Input
                            id={`item-${index}-unit`}
                            list="invoice-units"
                            placeholder="e.g. pcs"
                            value={item.unit || ""}
                            onChange={(e) => updateItem(index, "unit", e.target.value)}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor={`item-${index}-price`}>Price</Label>
                          <Input
                            id={`item-${index}-price`}
                            type="number"
                            value={item.price}
                            onChange={(e) => updateItem(index, "price", Number(e.target.value))}
                          />
                        </div>
                        {isRegistered && (
                          <div className="space-y-2">
                            <Label htmlFor={`item-${index}-gst`}>GST %</Label>
                            <Input
                              id={`item-${index}-gst`}
                              type="number"
                              value={item.gst}
                              onChange={(e) => updateItem(index, "gst", Number(e.target.value))}
                            />
                          </div>
                        )}
                        <div className="space-y-2">
                          <Label htmlFor={`item-${index}-hsn`}>HSN/SAC</Label>
                          <Input
                            id={`item-${index}-hsn`}
                            value={item.hsnCode || ""}
                            onChange={(e) => updateItem(index, "hsnCode", e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor={`item-${index}-description`}>Description</Label>
                        <Input
                          id={`item-${index}-description`}
                          placeholder="Shows below the product name"
                          value={item.description || ""}
                          onChange={(e) => updateItem(index, "description", e.target.value)}
                        />
                      </div>

                      <PeriodFields
                        name={item.name}
                        duration={item.duration}
                        startDate={item.startDate}
                        defaultStart={invoiceDate}
                        onChange={(period) => patchItem(index, period)}
                      />

                      <details className="group">
                        <summary className="inline-flex min-h-8 cursor-pointer list-none items-center gap-1.5 rounded text-[13px] font-medium max-lg:min-h-11 [&::-webkit-details-marker]:hidden">
                          <ChevronRight className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-90" />
                          What&apos;s included{includedCount > 0 && ` (${includedCount})`}
                        </summary>
                        <div className="mt-2">
                          <IncludedItems
                            itemName={item.name}
                            value={item.includes || []}
                            products={products}
                            packageItems={product && (product.includes || [])}
                            defaultStart={(item.duration && item.startDate) || invoiceDate}
                            onCreateProduct={(name) =>
                              setNewProduct({
                                index,
                                asIncluded: true,
                                initial: { name, currency, gst: item.gst, duration: parseDuration(name) },
                              })
                            }
                            onChange={(includes) => patchItem(index, { includes })}
                            onSaveToProduct={() =>
                              product && saveIncludesToProduct(product, item.includes)
                            }
                          />
                        </div>
                      </details>
                    </div>
                  );
                })}
                <datalist id="invoice-units">
                  {UNITS.map((unit) => (
                    <option key={unit} value={unit} />
                  ))}
                </datalist>
                <Button variant="outline" onClick={addItem}>
                  <Plus className="h-4 w-4" />
                  Add Item
                </Button>
              </CardContent>
            </Card>

            <CollapsibleCard
              title="Discount"
              hint="Optional"
              open={discountOpen}
              onOpenChange={setDiscountOpen}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="discount-name">Discount Name</Label>
                  <Input
                    id="discount-name"
                    value={discountName}
                    onChange={(e) => setDiscountName(e.target.value)}
                    placeholder="Festival Discount"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="discount-value">Discount Value</Label>
                  <Input
                    id="discount-value"
                    type="number"
                    value={discountValue || ""}
                    onChange={(e) => setDiscountValue(Number(e.target.value))}
                    placeholder="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="discount-type">Discount Type</Label>
                  <Select
                    value={discountType}
                    onValueChange={(val: "flat" | "percentage") => setDiscountType(val)}
                  >
                    <SelectTrigger id="discount-type">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="flat">Flat ({currency})</SelectItem>
                      <SelectItem value="percentage">Percentage (%)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="discount-description">Description</Label>
                  <Input
                    id="discount-description"
                    value={discountDescription}
                    onChange={(e) => setDiscountDescription(e.target.value)}
                    placeholder="Apply discount description"
                  />
                </div>
              </div>
            </CollapsibleCard>

            <CollapsibleCard title="Payment" open={paymentOpen} onOpenChange={setPaymentOpen}>
              <PaymentPlanFields
                value={paymentPlan}
                onChange={setPaymentPlan}
                grandTotal={grandTotal}
                currency={currency}
                isRegistered={isRegistered}
              />
            </CollapsibleCard>

            <CollapsibleCard title="Terms and notes" open={termsOpen} onOpenChange={setTermsOpen}>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="custom-field">Terms &amp; Conditions</Label>
                  <Textarea
                    id="custom-field"
                    value={customField}
                    onChange={(e) => setCustomField(e.target.value)}
                    placeholder="e.g. 50% advance. Late payments are charged 2% per month."
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Additional notes..."
                  />
                </div>
              </div>
            </CollapsibleCard>

            {/* Totals and Save stay in reach while the form scrolls */}
            <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-xl sm:flex-nowrap border bg-card px-5 py-3 shadow-lg">
              <dl className="flex flex-wrap items-end gap-x-5 gap-y-1 text-[13px] tabular-nums">
                <div>
                  <dt className="text-muted-foreground">Subtotal</dt>
                  <dd className="font-medium">{formatCurrency(subtotal, currency)}</dd>
                </div>
                {discountAmount > 0 && (
                  <div>
                    <dt className="text-muted-foreground">Discount</dt>
                    <dd className="font-medium">-{formatCurrency(discountAmount, currency)}</dd>
                  </div>
                )}
                {isRegistered && (
                  <div>
                    <dt className="text-muted-foreground">GST</dt>
                    <dd className="font-medium">{formatCurrency(totalGst, currency)}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-muted-foreground">Grand Total</dt>
                  <dd className="text-lg font-semibold leading-6">{formatCurrency(grandTotal, currency)}</dd>
                </div>
              </dl>
              <Button onClick={handleSave} disabled={saving || converting} size="lg" className="shrink-0 max-sm:w-full">
                {saving ? "Saving..." : "Save Invoice"}
              </Button>
            </div>
          </div>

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
            currency={currency}
            status={status}
            paymentPlan={paymentPlan}
            payments={payments}
            notes={notes}
            customField={customField}
            discountName={discountName}
            discountDescription={discountDescription}
            discountType={discountType}
            discountValue={discountValue}
            customization={(keepsDesign ? keptDesign : latestDesign) || undefined}
            fullHeight
          />
        </div>

        <ProductFormDialog
          open={newProduct !== null}
          onClose={() => setNewProduct(null)}
          initial={newProduct?.initial}
          products={products}
          onSaved={handleNewProduct}
          onExtraCreated={(product) => setProducts((prev) => [product, ...prev])}
        />

        <SellerDialog
          initialName={newSellerName}
          onSuccess={(seller) => {
            setSellers((prev) => [...prev, seller]);
            setSelectedSellerId(seller._id!);
            setSelectedSeller(seller);
            setSellerChanged(true);
            applySellerDefaults(seller);
          }}
        />

        <CustomerDialog
          initialName={newCustomerName}
          onSuccess={(customer) => {
            setChosenPlaceOfSupply("");
            setSelectedCustomerId(customer._id!);
            setSelectedCustomer(customer);
          }}
        />
      </div>
    </DashboardLayout>
  );
}
