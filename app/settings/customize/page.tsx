"use client";

import React, { useState, useEffect, useRef } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { useSaveStatusStore } from "@/store/useSaveStatusStore";
import { CollapsibleCard } from "@/components/ui/collapsible-card";
import { PreviewDesk } from "@/components/invoice/preview-desk";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { InvoicePreview } from "@/components/invoice-preview";
import { FitSheet } from "@/components/invoice/fit-sheet";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { PanelBottom, PanelTop, Palette as PaletteIcon, Upload } from "lucide-react";
import { cn } from "@/lib/utils";

interface Customization {
  logoUrl: string;
  signatureUrl: string;
  businessName: string;
  tagline: string;
  primaryColor: string;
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
  thankYouMessage: string;
  notes: string;
  website: string;
  socialLinks: string;
}

type BooleanKey = {
  [K in keyof Customization]: Customization[K] extends boolean ? K : never;
}[keyof Customization];

const Switch = ({
  checked,
  onChange,
  id,
}: {
  checked: boolean;
  onChange: (val: boolean) => void;
  id?: string;
}) => {
  return (
    <button
      type="button"
      id={id}
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        "inline-flex h-[22px] w-9 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card",
        checked ? "bg-primary" : "bg-muted-foreground/60"
      )}
    >
      <span
        className={cn(
          "h-[18px] w-[18px] rounded-full bg-white transition-transform",
          checked && "translate-x-[14px]"
        )}
      />
    </button>
  );
};

type LayoutName = Customization["headerLayout"];

const LogoMark = () => (
  <span className="inline-block rounded-sm border border-dashed border-current px-1">Logo</span>
);

/** Three small sketches to choose a layout from. */
const LayoutPicker = ({
  title,
  value,
  onChange,
  options,
}: {
  title: string;
  value: LayoutName;
  onChange: (value: LayoutName) => void;
  options: { value: LayoutName; label: string; sketch: React.ReactNode }[];
}) => (
  <div role="group" aria-label={title} className="space-y-2">
    <p className="text-[13px] font-medium leading-none">{title}</p>
    <div className="grid gap-2.5 sm:grid-cols-3">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "space-y-2 rounded-lg border p-2.5 text-left text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            value === option.value
              ? "border-primary ring-1 ring-primary"
              : "border-input hover:bg-muted/50"
          )}
        >
          <span className="block">{option.label}</span>
          <span
            aria-hidden="true"
            className="flex h-12 items-center justify-between gap-2 rounded bg-muted px-2 text-[10px] font-normal leading-tight text-muted-foreground"
          >
            {option.sketch}
          </span>
        </button>
      ))}
    </div>
  </div>
);

export default function CustomizeInvoicePage() {
  const [loading, setLoading] = useState(true);
  const { setSaveStatus } = useSaveStatusStore();
  const [customization, setCustomization] = useState<Customization>({
    logoUrl: "",
    signatureUrl: "",
    businessName: "",
    tagline: "",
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
  });

  const [openSections, setOpenSections] = useState({
    branding: true,
    header: true,
    footer: true,
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const isInitialMount = useRef(true);

  // Fetch initial customization configuration
  useEffect(() => {
    async function loadCustomization() {
      try {
        const response = await fetch("/api/invoice-customization");
        if (response.ok) {
          const data = await response.json();
          if (data) {
            setCustomization({
              logoUrl: data.logoUrl || "",
              signatureUrl: data.signatureUrl || "",
              businessName: data.businessName || "",
              tagline: data.tagline || "",
              primaryColor: data.primaryColor || "#3b82f6",
              headerLayout: data.headerLayout || "layout1",
              footerLayout: data.footerLayout || "layout1",
              showLogo: data.showLogo !== false,
              showBusinessName: data.showBusinessName !== false,
              showTagline: data.showTagline !== false,
              showPhone: data.showPhone !== false,
              showEmail: data.showEmail !== false,
              showWebsite: data.showWebsite !== false,
              showAddress: data.showAddress !== false,
              showThankYou: data.showThankYou !== false,
              showNotes: data.showNotes !== false,
              showWebsiteFooter: data.showWebsiteFooter !== false,
              showSocialLinks: data.showSocialLinks !== false,
              showPoweredBy: data.showPoweredBy !== false,
              thankYouMessage: data.thankYouMessage || "Thank you for your business!",
              notes: data.notes || "Create professional invoices effortlessly with Smart Invoice AI.",
              website: data.website || "www.smartinvoice.ai",
              socialLinks: data.socialLinks || "@smartinvoiceai",
            });
          }
        }
      } catch (error) {
        console.error("Error loading customization:", error);
      } finally {
        setLoading(false);
      }
    }
    loadCustomization();
  }, []);

  // Debounced auto-saving effect
  useEffect(() => {
    if (isInitialMount.current) {
      if (!loading) {
        isInitialMount.current = false;
      }
      return;
    }

    setSaveStatus("saving");
    const timer = setTimeout(async () => {
      try {
        const response = await fetch("/api/invoice-customization", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(customization),
        });

        if (response.ok) {
          setSaveStatus("saved");
        } else {
          setSaveStatus("error");
        }
      } catch (error) {
        console.error("Error auto-saving customization:", error);
        setSaveStatus("error");
      }
    }, 600); // 600ms debounce delay

    return () => clearTimeout(timer);
  }, [customization, loading, setSaveStatus]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please select an image smaller than 2MB.",
          variant: "destructive",
        });
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        setCustomization((prev) => ({
          ...prev,
          logoUrl: reader.result as string,
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // lets the same file be picked again after removing it
    if (!file) return;
    if (file.size > 500 * 1024) {
      toast({
        title: "File too large",
        description: "Please select a signature image smaller than 500KB.",
        variant: "destructive",
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setCustomization((prev) => ({ ...prev, signatureUrl: reader.result as string }));
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveLogo = () => {
    setCustomization((prev) => ({
      ...prev,
      logoUrl: "",
    }));
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const setSection = (section: keyof typeof openSections, open: boolean) =>
    setOpenSections((prev) => ({ ...prev, [section]: open }));

  // Mock data for Sticky Invoice Preview
  const mockInvoiceData = {
    invoiceNumber: "INV/26-27/001",
    invoiceDate: new Date(),
    dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
    seller: {
      businessName: "Your Business Name",
      address: "12 MG Road",
      city: "Pune",
      state: "Maharashtra",
      pincode: "411001",
      gstin: "27ABCDE1234F1Z5",
      phone: "+91 98765 43210",
      email: "hello@yourbusiness.com",
    },
    buyer: {
      name: "Acme Corporation",
      address: "45 Business Park, Andheri East",
      city: "Mumbai",
      state: "Maharashtra",
      pincode: "400069",
      phone: "+91 91234 56780",
      email: "billing@acme.com",
    },
    items: [
      {
        name: "Premium Software Subscription",
        quantity: 1,
        price: 99.0,
        gst: 18,
        total: 116.82,
      },
      {
        name: "Priority Technical Support",
        quantity: 2,
        price: 25.0,
        gst: 18,
        total: 59.0,
      },
    ],
    subtotal: 149.0,
    totalGst: 26.82,
    grandTotal: 175.82,
    customField: "Payment Term: Net 15 days. Thank you for partnering with us!",
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div
          role="status"
          aria-label="Loading"
          className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"
        >
          <div className="space-y-5">
            <Skeleton className="h-72 w-full rounded-xl" />
            <Skeleton className="h-72 w-full rounded-xl" />
          </div>
          <Skeleton className="h-[600px] w-full rounded-xl" />
        </div>
      </DashboardLayout>
    );
  }

  const set = <K extends keyof Customization>(key: K, value: Customization[K]) =>
    setCustomization((prev) => ({ ...prev, [key]: value }));

  const toggles = (title: string, options: [BooleanKey, string][]) => (
    <div>
      <p className="mb-1 text-[13px] font-medium">{title}</p>
      <div className="divide-y">
        {options.map(([key, label]) => (
          <div key={key} className="flex min-h-10 items-center justify-between gap-4 max-lg:min-h-11">
            <Label htmlFor={key} className="flex-1 cursor-pointer py-3 font-normal">
              {label}
            </Label>
            <Switch id={key} checked={customization[key]} onChange={(value) => set(key, value)} />
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <DashboardLayout>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
          <CollapsibleCard
            title="Branding"
            icon={PaletteIcon}
            open={openSections.branding}
            onOpenChange={(open) => setSection("branding", open)}
          >
            <div className="space-y-5">
              <div className="flex flex-wrap gap-5">
                <div className="space-y-2">
                  <p className="text-[13px] font-medium leading-none">Logo</p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                    id="logo-file-input"
                  />
                  {customization.logoUrl ? (
                    <div className="space-y-2">
                      <img
                        src={customization.logoUrl}
                        alt="Uploaded Business Logo"
                        className="h-24 w-24 rounded-lg border bg-white object-cover"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-24"
                        onClick={handleRemoveLogo}
                      >
                        Remove
                      </Button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex h-24 w-24 flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-input text-[13px] font-medium text-muted-foreground transition-colors hover:border-primary hover:text-link focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Upload className="h-4 w-4" />
                      Upload
                    </button>
                  )}
                </div>

                <div className="min-w-[220px] flex-1 space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="businessName">Business Name (Optional)</Label>
                    <Input
                      id="businessName"
                      value={customization.businessName}
                      onChange={(e) => set("businessName", e.target.value)}
                      placeholder="Same as the seller"
                      aria-describedby="businessName-hint"
                    />
                    <p id="businessName-hint" className="text-xs text-muted-foreground">
                      Shown at the top of the invoice. Leave empty to use the seller&apos;s name from Profiles.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="tagline">Business Tagline (Optional)</Label>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {(customization.tagline || "").length}/40
                      </span>
                    </div>
                    <Input
                      id="tagline"
                      value={customization.tagline}
                      maxLength={40}
                      onChange={(e) => set("tagline", e.target.value)}
                      placeholder="Empowering businesses with AI"
                    />
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="custom-color">Brand Color</Label>
                  <div className="flex items-center gap-3">
                    <input
                      id="custom-color"
                      type="color"
                      value={customization.primaryColor}
                      onChange={(e) => set("primaryColor", e.target.value)}
                      className="h-9 w-12 cursor-pointer rounded-lg border border-input bg-card p-1 max-lg:h-11"
                    />
                    <span className="select-all text-sm uppercase tabular-nums text-muted-foreground">
                      {customization.primaryColor}
                    </span>
                  </div>
                </div>

                <div className="min-w-0 space-y-2">
                  <Label htmlFor="signature-file-input">Signature (Optional)</Label>
                  {customization.signatureUrl ? (
                    <div className="flex items-center gap-3">
                      <img
                        src={customization.signatureUrl}
                        alt="Your signature"
                        className="h-11 max-w-[140px] rounded-lg border bg-white object-contain p-1"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => set("signatureUrl", "")}
                      >
                        Remove
                      </Button>
                    </div>
                  ) : (
                    <Input
                      id="signature-file-input"
                      type="file"
                      accept="image/png,image/jpeg"
                      onChange={handleSignatureUpload}
                    />
                  )}
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                The signature is shown above &quot;Authorised Signatory&quot;. Without it, tax
                invoices leave space to sign by hand.
              </p>
            </div>
          </CollapsibleCard>

          <CollapsibleCard
            title="Header"
            icon={PanelTop}
            open={openSections.header}
            onOpenChange={(open) => setSection("header", open)}
          >
            <div className="space-y-5">
              <LayoutPicker
                title="Header Layouts"
                value={customization.headerLayout}
                onChange={(value) => set("headerLayout", value)}
                options={[
                  {
                    value: "layout1",
                    label: "Layout 1 (Default)",
                    sketch: (
                      <>
                        <LogoMark />
                        <span className="text-right">
                          <b className="block">Name</b>INVOICE
                        </span>
                      </>
                    ),
                  },
                  {
                    value: "layout2",
                    label: "Layout 2",
                    sketch: (
                      <>
                        <b>Name</b>
                        <b>INVOICE</b>
                      </>
                    ),
                  },
                  {
                    value: "layout3",
                    label: "Layout 3",
                    sketch: (
                      <>
                        <span>
                          <LogoMark />
                          <b className="mt-0.5 block">Name</b>
                        </span>
                        <b>INVOICE</b>
                      </>
                    ),
                  },
                ]}
              />
              {toggles("Visibility Settings", [
                ["showLogo", "Show Business Logo"],
                ["showBusinessName", "Show Business Name"],
                ["showTagline", "Show Tagline"],
                ["showPhone", "Show Phone Number"],
                ["showEmail", "Show Email Address"],
                ["showWebsite", "Show Website"],
                ["showAddress", "Show Address Details"],
              ])}
            </div>
          </CollapsibleCard>

          <CollapsibleCard
            title="Footer"
            icon={PanelBottom}
            open={openSections.footer}
            onOpenChange={(open) => setSection("footer", open)}
          >
            <div className="space-y-5">
              <LayoutPicker
                title="Footer Layouts"
                value={customization.footerLayout}
                onChange={(value) => set("footerLayout", value)}
                options={[
                  {
                    value: "layout1",
                    label: "Layout 1",
                    sketch: (
                      <>
                        <span>Thank you</span>
                        <span>website</span>
                      </>
                    ),
                  },
                  {
                    value: "layout2",
                    label: "Layout 2",
                    sketch: (
                      <span>
                        <span className="block">Note: Terms...</span>website
                      </span>
                    ),
                  },
                  {
                    value: "layout3",
                    label: "Layout 3",
                    sketch: (
                      <>
                        <span>
                          <span className="block">Thank you</span>@social
                        </span>
                        <span>website</span>
                      </>
                    ),
                  },
                ]}
              />

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="thankYouMessage">Thank You Message</Label>
                  <Input
                    id="thankYouMessage"
                    value={customization.thankYouMessage}
                    onChange={(e) => set("thankYouMessage", e.target.value)}
                    placeholder="Thank you for your business!"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="notes">Notes / Term Details</Label>
                  <Textarea
                    id="notes"
                    value={customization.notes}
                    onChange={(e) => set("notes", e.target.value)}
                    placeholder="Invoice terms, payment methods..."
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="website">Website Address</Label>
                    <Input
                      id="website"
                      value={customization.website}
                      onChange={(e) => set("website", e.target.value)}
                      placeholder="www.yourcompany.com"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="socialLinks">Social Handles</Label>
                    <Input
                      id="socialLinks"
                      value={customization.socialLinks}
                      onChange={(e) => set("socialLinks", e.target.value)}
                      placeholder="twitter.com/handle or @handle"
                    />
                  </div>
                </div>
              </div>

              {toggles("Footer Visibility", [
                ["showThankYou", "Show Thank You Message"],
                ["showNotes", "Show Notes / Terms"],
                ["showWebsiteFooter", "Show Website in Footer"],
                ["showSocialLinks", "Show Social Media Links"],
                ["showPoweredBy", 'Show "Powered by Smart Invoice AI"'],
              ])}
            </div>
          </CollapsibleCard>
        </div>

        {/* Stays in view next to the settings on wide screens */}
        <PreviewDesk
          className="xl:sticky xl:top-[84px] xl:max-h-[calc(100vh-100px)] xl:overflow-y-auto"
          aside={<span className="text-[13px] text-muted-foreground">Sample invoice</span>}
        >
          <FitSheet>
            <InvoicePreview
              invoiceNumber={mockInvoiceData.invoiceNumber}
              invoiceDate={mockInvoiceData.invoiceDate}
              dueDate={mockInvoiceData.dueDate}
              seller={mockInvoiceData.seller}
              buyer={mockInvoiceData.buyer}
              items={mockInvoiceData.items}
              subtotal={mockInvoiceData.subtotal}
              totalGst={mockInvoiceData.totalGst}
              grandTotal={mockInvoiceData.grandTotal}
              taxType="intra"
              placeOfSupply="27"
              customField={mockInvoiceData.customField}
              customization={customization}
              showActions={false}
            />
          </FitSheet>
        </PreviewDesk>
      </div>
    </DashboardLayout>
  );
}
