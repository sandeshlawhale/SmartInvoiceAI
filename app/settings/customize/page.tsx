"use client";

import React, { useState, useEffect, useRef } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { InvoicePreview } from "@/components/invoice-preview";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Upload,
  X,
  ChevronDown,
  ChevronUp,
  Palette as PaletteIcon,
  Layout,
  Sliders,
  Sparkles,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface Customization {
  logoUrl: string;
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

const colorPresets = [
  { name: "Deep Blue", value: "#2563eb" },
  { name: "Indigo", value: "#4f46e5" },
  { name: "Violet", value: "#7c3aed" },
  { name: "Emerald", value: "#059669" },
  { name: "Teal", value: "#0d9488" },
  { name: "Dark Slate", value: "#1e293b" },
  { name: "Crimson", value: "#dc2626" },
  { name: "Amber", value: "#d97706" },
];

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
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 ${
        checked ? "bg-primary" : "bg-muted"
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-background shadow-lg ring-0 transition duration-200 ease-in-out ${
          checked ? "translate-x-4" : "translate-x-0"
        }`}
      />
    </button>
  );
};

export default function CustomizeInvoicePage() {
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [customization, setCustomization] = useState<Customization>({
    logoUrl: "",
    businessName: "Smart Invoice AI",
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
              businessName: data.businessName || "Smart Invoice AI",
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
  }, [customization, loading]);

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

  const handleRemoveLogo = () => {
    setCustomization((prev) => ({
      ...prev,
      logoUrl: "",
    }));
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const toggleSection = (section: "branding" | "header" | "footer") => {
    setOpenSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  // Mock data for Sticky Invoice Preview
  const mockInvoiceData = {
    invoiceNumber: "INV-2026-001",
    invoiceDate: new Date(),
    dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
    seller: {
      businessName: customization.businessName || "Smart Invoice AI",
      address: "456 Enterprise Boulevard",
      city: "Boston",
      state: "MA",
      pincode: "02210",
      phone: "+1 (555) 012-3456",
      email: "hello@yourbusiness.com",
    },
    buyer: {
      name: "Acme Corporation",
      address: "123 Innovation Way, Tech Park",
      city: "San Francisco",
      state: "CA",
      pincode: "94107",
      phone: "+1 (555) 019-2834",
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
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <Skeleton className="h-9 w-48 mb-2" />
              <Skeleton className="h-5 w-64" />
            </div>
            <Skeleton className="h-10 w-28" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-6">
              <Skeleton className="h-40 w-full" />
              <Skeleton className="h-40 w-full" />
            </div>
            <div className="lg:col-span-5">
              <Skeleton className="h-[400px] w-full" />
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b pb-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">Customize Invoice</h1>
            <p className="text-muted-foreground mt-1">
              Configure logo, colors, layouts, and field visibility for your invoices.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start md:self-auto">
            {saveStatus === "saving" && (
              <span className="text-xs text-muted-foreground animate-pulse">
                Saving changes...
              </span>
            )}
            {saveStatus === "saved" && (
              <span className="text-xs text-emerald-600 flex items-center gap-1">
                <Check className="h-3 w-3" /> All changes saved
              </span>
            )}
            {saveStatus === "error" && (
              <span className="text-xs text-destructive">Error saving changes</span>
            )}
          </div>
        </div>

        {/* Workspace Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Panel (Scrollable Settings) */}
          <div className="lg:col-span-7 xl:col-span-6 space-y-6 max-h-[calc(100vh-140px)] overflow-y-auto pr-2 pb-12 scrollbar-thin">
            {/* BRANDING SECTION */}
            <Card className="overflow-hidden border shadow-sm">
              <button
                type="button"
                onClick={() => toggleSection("branding")}
                className="w-full flex items-center justify-between p-5 text-left font-semibold text-lg hover:bg-accent/40 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <PaletteIcon className="h-5 w-5 text-primary" />
                  <span>Branding</span>
                </div>
                {openSections.branding ? (
                  <ChevronUp className="h-5 w-5 text-muted-foreground" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-muted-foreground" />
                )}
              </button>

              {openSections.branding && (
                <CardContent className="p-5 border-t space-y-5">
                  {/* Business Logo */}
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Business Logo</Label>
                    <div className="flex items-start gap-4">
                      {customization.logoUrl ? (
                        <div className="relative group rounded border bg-muted/20 p-2 max-w-[120px] max-h-[80px]">
                          <img
                            src={customization.logoUrl}
                            alt="Uploaded Business Logo"
                            className="max-h-16 object-contain rounded"
                          />
                          <button
                            type="button"
                            onClick={handleRemoveLogo}
                            className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-full p-1 shadow-md transition-transform"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-2">
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleLogoUpload}
                            className="hidden"
                            id="logo-file-input"
                          />
                          <Button
                            variant="outline"
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="flex items-center gap-2"
                          >
                            <Upload className="h-4 w-4" />
                            Upload Logo
                          </Button>
                          <p className="text-[11px] text-muted-foreground">
                            PNG, JPG or SVG format. Max size 2MB.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Business Name */}
                  <div className="space-y-2">
                    <Label htmlFor="businessName">Business Name</Label>
                    <Input
                      id="businessName"
                      value={customization.businessName}
                      onChange={(e) =>
                        setCustomization((prev) => ({ ...prev, businessName: e.target.value }))
                      }
                      placeholder="Smart Invoice AI"
                    />
                  </div>

                  {/* Business Tagline */}
                  <div className="space-y-2">
                    <Label htmlFor="tagline">Business Tagline (Optional)</Label>
                    <Input
                      id="tagline"
                      value={customization.tagline}
                      onChange={(e) =>
                        setCustomization((prev) => ({ ...prev, tagline: e.target.value }))
                      }
                      placeholder="Empowering businesses with AI"
                    />
                  </div>

                  {/* Primary Color selection */}
                  <div className="space-y-3">
                    <Label>Primary Brand Color</Label>
                    <div className="grid grid-cols-8 gap-2">
                      {colorPresets.map((preset) => {
                        const isSelected = customization.primaryColor === preset.value;
                        return (
                          <button
                            key={preset.value}
                            type="button"
                            onClick={() =>
                              setCustomization((prev) => ({ ...prev, primaryColor: preset.value }))
                            }
                            className="h-8 rounded-full flex items-center justify-center relative shadow-sm border border-black/10 transition-transform hover:scale-105"
                            style={{ backgroundColor: preset.value }}
                            title={preset.name}
                          >
                            {isSelected && (
                              <Check className="h-4 w-4 text-white drop-shadow-md" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                    {/* Custom Color Input */}
                    <div className="flex items-center gap-2 pt-2">
                      <Label htmlFor="custom-color" className="text-xs text-muted-foreground">
                        Custom Color:
                      </Label>
                      <input
                        id="custom-color"
                        type="color"
                        value={customization.primaryColor}
                        onChange={(e) =>
                          setCustomization((prev) => ({ ...prev, primaryColor: e.target.value }))
                        }
                        className="h-7 w-12 rounded cursor-pointer border p-0 bg-transparent"
                      />
                      <span className="text-xs font-mono uppercase text-muted-foreground">
                        {customization.primaryColor}
                      </span>
                    </div>
                  </div>
                </CardContent>
              )}
            </Card>

            {/* HEADER CONFIGURATION SECTION */}
            <Card className="overflow-hidden border shadow-sm">
              <button
                type="button"
                onClick={() => toggleSection("header")}
                className="w-full flex items-center justify-between p-5 text-left font-semibold text-lg hover:bg-accent/40 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <Layout className="h-5 w-5 text-primary" />
                  <span>Header</span>
                </div>
                {openSections.header ? (
                  <ChevronUp className="h-5 w-5 text-muted-foreground" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-muted-foreground" />
                )}
              </button>

              {openSections.header && (
                <CardContent className="p-5 border-t space-y-6">
                  {/* Header Layout */}
                  <div className="space-y-3">
                    <Label className="text-sm font-semibold">Header Layouts</Label>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {/* Layout 1 */}
                      <button
                        type="button"
                        onClick={() =>
                          setCustomization((prev) => ({ ...prev, headerLayout: "layout1" }))
                        }
                        className={`flex flex-col gap-2 p-3 rounded-lg border text-left hover:bg-accent/30 transition-all ${
                          customization.headerLayout === "layout1"
                            ? "border-primary bg-primary/5 ring-1 ring-primary"
                            : "border-border bg-card"
                        }`}
                      >
                        <span className="font-medium text-xs">Layout 1 (Default)</span>
                        <div className="w-full h-8 bg-muted/40 rounded flex items-center justify-between px-2 py-1 text-[7px] text-muted-foreground/60">
                          <div className="flex items-center gap-1 border border-dashed rounded px-1 py-0.5">
                            Logo
                          </div>
                          <div className="text-right flex flex-col items-end">
                            <span className="font-bold">Name</span>
                            <span>INVOICE</span>
                          </div>
                        </div>
                      </button>

                      {/* Layout 2 */}
                      <button
                        type="button"
                        onClick={() =>
                          setCustomization((prev) => ({ ...prev, headerLayout: "layout2" }))
                        }
                        className={`flex flex-col gap-2 p-3 rounded-lg border text-left hover:bg-accent/30 transition-all ${
                          customization.headerLayout === "layout2"
                            ? "border-primary bg-primary/5 ring-1 ring-primary"
                            : "border-border bg-card"
                        }`}
                      >
                        <span className="font-medium text-xs">Layout 2</span>
                        <div className="w-full h-8 bg-muted/40 rounded flex items-center justify-between px-2 py-1 text-[7px] text-muted-foreground/60">
                          <div>
                            <span className="font-bold">Name</span>
                          </div>
                          <div className="text-right">
                            <span className="font-bold text-gray-800">INVOICE</span>
                          </div>
                        </div>
                      </button>

                      {/* Layout 3 */}
                      <button
                        type="button"
                        onClick={() =>
                          setCustomization((prev) => ({ ...prev, headerLayout: "layout3" }))
                        }
                        className={`flex flex-col gap-2 p-3 rounded-lg border text-left hover:bg-accent/30 transition-all ${
                          customization.headerLayout === "layout3"
                            ? "border-primary bg-primary/5 ring-1 ring-primary"
                            : "border-border bg-card"
                        }`}
                      >
                        <span className="font-medium text-xs">Layout 3</span>
                        <div className="w-full h-8 bg-muted/40 rounded flex items-center justify-between px-2 py-1 text-[6px] text-muted-foreground/60">
                          <div className="flex flex-col gap-0.5">
                            <span className="border border-dashed rounded px-0.5 max-w-fit">Logo</span>
                            <span className="font-bold">Name</span>
                            <span className="italic">Tagline</span>
                          </div>
                          <div className="text-right self-end">
                            <span className="font-bold text-gray-800 text-[8px]">INVOICE</span>
                          </div>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Header Visibility Toggles */}
                  <div className="space-y-4">
                    <Label className="text-sm font-semibold">Visibility Settings</Label>
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="toggle-logo" className="cursor-pointer text-sm">
                          Show Business Logo
                        </Label>
                        <Switch
                          id="toggle-logo"
                          checked={customization.showLogo}
                          onChange={(val) =>
                            setCustomization((prev) => ({ ...prev, showLogo: val }))
                          }
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="toggle-name" className="cursor-pointer text-sm">
                          Show Business Name
                        </Label>
                        <Switch
                          id="toggle-name"
                          checked={customization.showBusinessName}
                          onChange={(val) =>
                            setCustomization((prev) => ({ ...prev, showBusinessName: val }))
                          }
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="toggle-tagline" className="cursor-pointer text-sm">
                          Show Tagline
                        </Label>
                        <Switch
                          id="toggle-tagline"
                          checked={customization.showTagline}
                          onChange={(val) =>
                            setCustomization((prev) => ({ ...prev, showTagline: val }))
                          }
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="toggle-phone" className="cursor-pointer text-sm">
                          Show Phone Number
                        </Label>
                        <Switch
                          id="toggle-phone"
                          checked={customization.showPhone}
                          onChange={(val) =>
                            setCustomization((prev) => ({ ...prev, showPhone: val }))
                          }
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="toggle-email" className="cursor-pointer text-sm">
                          Show Email Address
                        </Label>
                        <Switch
                          id="toggle-email"
                          checked={customization.showEmail}
                          onChange={(val) =>
                            setCustomization((prev) => ({ ...prev, showEmail: val }))
                          }
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="toggle-website" className="cursor-pointer text-sm">
                          Show Website
                        </Label>
                        <Switch
                          id="toggle-website"
                          checked={customization.showWebsite}
                          onChange={(val) =>
                            setCustomization((prev) => ({ ...prev, showWebsite: val }))
                          }
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="toggle-address" className="cursor-pointer text-sm">
                          Show Address Details
                        </Label>
                        <Switch
                          id="toggle-address"
                          checked={customization.showAddress}
                          onChange={(val) =>
                            setCustomization((prev) => ({ ...prev, showAddress: val }))
                          }
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              )}
            </Card>

            {/* FOOTER CONFIGURATION SECTION */}
            <Card className="overflow-hidden border shadow-sm">
              <button
                type="button"
                onClick={() => toggleSection("footer")}
                className="w-full flex items-center justify-between p-5 text-left font-semibold text-lg hover:bg-accent/40 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <Sliders className="h-5 w-5 text-primary" />
                  <span>Footer</span>
                </div>
                {openSections.footer ? (
                  <ChevronUp className="h-5 w-5 text-muted-foreground" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-muted-foreground" />
                )}
              </button>

              {openSections.footer && (
                <CardContent className="p-5 border-t space-y-6">
                  {/* Footer Layout Selector */}
                  <div className="space-y-3">
                    <Label className="text-sm font-semibold">Footer Layouts</Label>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {/* Layout 1 */}
                      <button
                        type="button"
                        onClick={() =>
                          setCustomization((prev) => ({ ...prev, footerLayout: "layout1" }))
                        }
                        className={`flex flex-col gap-2 p-3 rounded-lg border text-left hover:bg-accent/30 transition-all ${
                          customization.footerLayout === "layout1"
                            ? "border-primary bg-primary/5 ring-1 ring-primary"
                            : "border-border bg-card"
                        }`}
                      >
                        <span className="font-medium text-xs">Layout 1</span>
                        <div className="w-full h-8 bg-muted/40 rounded flex items-end justify-between px-2 py-1 text-[6px] text-muted-foreground/60 border-t">
                          <span>Thank You Message</span>
                          <span>website.com</span>
                        </div>
                      </button>

                      {/* Layout 2 */}
                      <button
                        type="button"
                        onClick={() =>
                          setCustomization((prev) => ({ ...prev, footerLayout: "layout2" }))
                        }
                        className={`flex flex-col gap-2 p-3 rounded-lg border text-left hover:bg-accent/30 transition-all ${
                          customization.footerLayout === "layout2"
                            ? "border-primary bg-primary/5 ring-1 ring-primary"
                            : "border-border bg-card"
                        }`}
                      >
                        <span className="font-medium text-xs">Layout 2</span>
                        <div className="w-full h-8 bg-muted/40 rounded flex flex-col justify-end px-2 py-1 text-[6px] text-muted-foreground/60 border-t gap-0.5">
                          <span>Note: Terms & Conditions...</span>
                          <span>website.com</span>
                        </div>
                      </button>

                      {/* Layout 3 */}
                      <button
                        type="button"
                        onClick={() =>
                          setCustomization((prev) => ({ ...prev, footerLayout: "layout3" }))
                        }
                        className={`flex flex-col gap-2 p-3 rounded-lg border text-left hover:bg-accent/30 transition-all ${
                          customization.footerLayout === "layout3"
                            ? "border-primary bg-primary/5 ring-1 ring-primary"
                            : "border-border bg-card"
                        }`}
                      >
                        <span className="font-medium text-xs">Layout 3</span>
                        <div className="w-full h-8 bg-muted/40 rounded flex flex-col justify-end px-2 py-1 text-[5px] text-muted-foreground/60 border-t gap-0.5">
                          <div className="flex justify-between w-full">
                            <span>Thank You Message</span>
                            <span>website.com</span>
                          </div>
                          <span>Social Handles (@handle)</span>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Input Fields */}
                  <div className="space-y-4">
                    <Label className="text-sm font-semibold">Footer Content</Label>

                    {/* Thank You Message */}
                    <div className="space-y-2">
                      <Label htmlFor="thankYouMessage">Thank You Message</Label>
                      <Input
                        id="thankYouMessage"
                        value={customization.thankYouMessage}
                        onChange={(e) =>
                          setCustomization((prev) => ({
                            ...prev,
                            thankYouMessage: e.target.value,
                          }))
                        }
                        placeholder="Thank you for your business!"
                      />
                    </div>

                    {/* Notes */}
                    <div className="space-y-2">
                      <Label htmlFor="notes">Notes / Term Details</Label>
                      <Textarea
                        id="notes"
                        value={customization.notes}
                        onChange={(e) =>
                          setCustomization((prev) => ({ ...prev, notes: e.target.value }))
                        }
                        placeholder="Invoice terms, payment methods..."
                        className="h-20"
                      />
                    </div>

                    {/* Website */}
                    <div className="space-y-2">
                      <Label htmlFor="website">Website Address</Label>
                      <Input
                        id="website"
                        value={customization.website}
                        onChange={(e) =>
                          setCustomization((prev) => ({ ...prev, website: e.target.value }))
                        }
                        placeholder="www.yourcompany.com"
                      />
                    </div>

                    {/* Social Handles */}
                    <div className="space-y-2">
                      <Label htmlFor="socialLinks">Social Handles</Label>
                      <Input
                        id="socialLinks"
                        value={customization.socialLinks}
                        onChange={(e) =>
                          setCustomization((prev) => ({ ...prev, socialLinks: e.target.value }))
                        }
                        placeholder="twitter.com/handle or @handle"
                      />
                    </div>
                  </div>

                  {/* Footer Toggles */}
                  <div className="space-y-4 border-t pt-4">
                    <Label className="text-sm font-semibold">Footer Visibility</Label>
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="toggle-thankyou" className="cursor-pointer text-sm">
                          Show Thank You Message
                        </Label>
                        <Switch
                          id="toggle-thankyou"
                          checked={customization.showThankYou}
                          onChange={(val) =>
                            setCustomization((prev) => ({ ...prev, showThankYou: val }))
                          }
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="toggle-notes" className="cursor-pointer text-sm">
                          Show Notes / Terms
                        </Label>
                        <Switch
                          id="toggle-notes"
                          checked={customization.showNotes}
                          onChange={(val) =>
                            setCustomization((prev) => ({ ...prev, showNotes: val }))
                          }
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="toggle-footer-website" className="cursor-pointer text-sm">
                          Show Website in Footer
                        </Label>
                        <Switch
                          id="toggle-footer-website"
                          checked={customization.showWebsiteFooter}
                          onChange={(val) =>
                            setCustomization((prev) => ({ ...prev, showWebsiteFooter: val }))
                          }
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="toggle-socials" className="cursor-pointer text-sm">
                          Show Social Media Links
                        </Label>
                        <Switch
                          id="toggle-socials"
                          checked={customization.showSocialLinks}
                          onChange={(val) =>
                            setCustomization((prev) => ({ ...prev, showSocialLinks: val }))
                          }
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="toggle-powered" className="cursor-pointer text-sm font-medium">
                          Show &quot;Powered by Smart Invoice AI&quot;
                        </Label>
                        <Switch
                          id="toggle-powered"
                          checked={customization.showPoweredBy}
                          onChange={(val) =>
                            setCustomization((prev) => ({ ...prev, showPoweredBy: val }))
                          }
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              )}
            </Card>
          </div>

          {/* Right Panel (Sticky Invoice Preview) */}
          <div className="lg:col-span-5 xl:col-span-6 sticky top-6">
            <div className="w-full flex flex-col gap-4">
              <div className="flex justify-between items-center bg-accent/40 rounded-lg p-3 border">
                <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-amber-500 animate-pulse" />
                  Live A5 Invoice Preview
                </span>
                <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-mono">
                  Scale: 100%
                </span>
              </div>
              <div className="shadow-lg hover:shadow-xl transition-shadow duration-300 rounded-xl overflow-hidden border">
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
                  customField={mockInvoiceData.customField}
                  customization={customization}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
