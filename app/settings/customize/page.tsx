"use client";

import React, { useState, useEffect, useRef } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { useSaveStatusStore } from "@/store/useSaveStatusStore";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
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
} from "lucide-react";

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
      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 ${checked ? "bg-primary" : "bg-muted"
        }`}
    >
      <span
        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-background shadow-lg ring-0 transition duration-200 ease-in-out ${checked ? "translate-x-4" : "translate-x-0"
          }`}
      />
    </button>
  );
};

export default function CustomizeInvoicePage() {
  const [loading, setLoading] = useState(true);
  const { setSaveStatus } = useSaveStatusStore();
  const [customization, setCustomization] = useState<Customization>({
    logoUrl: "",
    signatureUrl: "",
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
              signatureUrl: data.signatureUrl || "",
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

  const toggleSection = (section: "branding" | "header" | "footer") => {
    setOpenSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  // Mock data for Sticky Invoice Preview
  const mockInvoiceData = {
    invoiceNumber: "INV/26-27/001",
    invoiceDate: new Date(),
    dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
    seller: {
      businessName: customization.businessName || "Smart Invoice AI",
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
      <div className="space-y-0 h-[calc(100vh-150px)] flex flex-col">

        {/* Workspace Layout */}
        <div className="flex-1 flex flex-col lg:flex-row gap-6 overflow-hidden items-stretch pb-4">
          {/* Left Panel (Scrollable Settings) */}
          <div className="flex-1 space-y-4 overflow-y-auto scrollbar-thin">
            {/* BRANDING SECTION */}
            <Card className="overflow-hidden">
              <button
                type="button"
                onClick={() => toggleSection("branding")}
                className="w-full flex items-center justify-between p-2 text-left font-semibold text-sm hover:bg-accent/40 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <PaletteIcon className="h-4 w-4 text-primary" />
                  <span>Branding</span>
                </div>
                {openSections.branding ? (
                  <ChevronUp className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                )}
              </button>

              {openSections.branding && (
                <CardContent className="space-y-4">
                  <div className="flex flex-row gap-4 items-start">
                    {/* Logo Square */}
                    <div className="flex-shrink-0">
                      <Label className="text-xs font-semibold block mb-1.5">Logo</Label>
                      <div className="w-20 h-20 border rounded-lg flex items-center justify-center bg-muted/20 relative group overflow-hidden">
                        {customization.logoUrl ? (
                          <>
                            <img
                              src={customization.logoUrl}
                              alt="Uploaded Business Logo"
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={handleRemoveLogo}
                              className="absolute top-1 right-1 bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-full p-0.5 shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </>
                        ) : (
                          <div className="flex flex-col items-center justify-center w-full h-full p-1 text-center">
                            <input
                              ref={fileInputRef}
                              type="file"
                              accept="image/*"
                              onChange={handleLogoUpload}
                              className="hidden"
                              id="logo-file-input"
                            />
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="flex flex-col items-center justify-center text-muted-foreground hover:text-primary transition-colors w-full h-full"
                            >
                              <Upload className="h-4 w-4 mb-1" />
                              <span className="text-[9px] font-medium leading-none">Upload</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Inputs stacked vertically */}
                    <div className="flex-1 flex flex-col gap-2">
                      <div className="space-y-1">
                        <Label htmlFor="businessName" className="text-xs font-semibold">Business Name</Label>
                        <Input
                          id="businessName"
                          value={customization.businessName}
                          onChange={(e) =>
                            setCustomization((prev) => ({ ...prev, businessName: e.target.value }))
                          }
                          placeholder="Smart Invoice AI"
                          className="h-8 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between items-center">
                          <Label htmlFor="tagline" className="text-xs font-semibold">Business Tagline (Optional)</Label>
                          <span className="text-[9px] text-muted-foreground">
                            {(customization.tagline || "").length}/40
                          </span>
                        </div>
                        <Input
                          id="tagline"
                          value={customization.tagline}
                          maxLength={40}
                          onChange={(e) =>
                            setCustomization((prev) => ({ ...prev, tagline: e.target.value }))
                          }
                          placeholder="Empowering businesses with AI"
                          className="h-8 text-xs"
                        />
                      </div>
                    </div>

                    {/* Custom Brand Color Picker */}
                    <div className="flex-shrink-0 flex flex-col items-center gap-1.5 h-20 justify-start">
                      <Label htmlFor="custom-color" className="text-xs font-semibold">
                        Brand Color
                      </Label>
                      <div className="flex items-center gap-1.5 border rounded-lg p-1 bg-muted/10 h-8">
                        <input
                          id="custom-color"
                          type="color"
                          value={customization.primaryColor}
                          onChange={(e) =>
                            setCustomization((prev) => ({ ...prev, primaryColor: e.target.value }))
                          }
                          className="h-6 w-7 rounded cursor-pointer border p-0 bg-transparent"
                        />
                        <span className="text-[10px] font-mono uppercase text-muted-foreground pr-1 select-all">
                          {customization.primaryColor}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Signature */}
                  <div className="space-y-1.5">
                    <Label htmlFor="signature-file-input" className="text-xs font-semibold block">
                      Signature (Optional)
                    </Label>
                    <div className="flex items-center gap-3">
                      {customization.signatureUrl && (
                        <img
                          src={customization.signatureUrl}
                          alt="Your signature"
                          className="h-10 max-w-[140px] rounded border bg-white object-contain p-1"
                        />
                      )}
                      {!customization.signatureUrl && (
                        <Input
                          id="signature-file-input"
                          type="file"
                          accept="image/png,image/jpeg"
                          onChange={handleSignatureUpload}
                          className="h-9 flex-1 text-xs"
                        />
                      )}
                      {customization.signatureUrl && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setCustomization((prev) => ({ ...prev, signatureUrl: "" }))
                          }
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                    <p className="text-[10px] text-muted-foreground">
                      Shown above &quot;Authorised Signatory&quot;. Without it, tax invoices leave space to sign by hand.
                    </p>
                  </div>
                </CardContent>
              )}
            </Card>

            {/* HEADER CONFIGURATION SECTION */}
            <Card className="overflow-hidden">
              <button
                type="button"
                onClick={() => toggleSection("header")}
                className="w-full flex items-center justify-between p-2 text-left font-semibold text-sm hover:bg-accent/40 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Layout className="h-4 w-4 text-primary" />
                  <span>Header</span>
                </div>
                {openSections.header ? (
                  <ChevronUp className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                )}
              </button>

              {openSections.header && (
                <CardContent className="space-y-4">
                  {/* Header Layout */}
                  <div className="space-y-2">
                    <Label className="text-xs font-semibold">Header Layouts</Label>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                      {/* Layout 1 */}
                      <button
                        type="button"
                        onClick={() =>
                          setCustomization((prev) => ({ ...prev, headerLayout: "layout1" }))
                        }
                        className={`flex flex-col gap-1.5 p-2 rounded-lg border text-left hover:bg-accent/30 transition-all ${customization.headerLayout === "layout1"
                          ? "border-primary bg-primary/5 ring-1 ring-primary"
                          : "border-border bg-card"
                          }`}
                      >
                        <span className="font-semibold text-[10px]">Layout 1 (Default)</span>
                        <div className="w-full h-7 bg-muted/40 rounded flex items-center justify-between px-1.5 py-0.5 text-[6px] text-muted-foreground/60">
                          <div className="flex items-center gap-0.5 border border-dashed rounded px-0.5 py-0.2">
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
                        className={`flex flex-col gap-1.5 p-2 rounded-lg border text-left hover:bg-accent/30 transition-all ${customization.headerLayout === "layout2"
                          ? "border-primary bg-primary/5 ring-1 ring-primary"
                          : "border-border bg-card"
                          }`}
                      >
                        <span className="font-semibold text-[10px]">Layout 2</span>
                        <div className="w-full h-7 bg-muted/40 rounded flex items-center justify-between px-1.5 py-0.5 text-[6px] text-muted-foreground/60">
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
                        className={`flex flex-col gap-1.5 p-2 rounded-lg border text-left hover:bg-accent/30 transition-all ${customization.headerLayout === "layout3"
                          ? "border-primary bg-primary/5 ring-1 ring-primary"
                          : "border-border bg-card"
                          }`}
                      >
                        <span className="font-semibold text-[10px]">Layout 3</span>
                        <div className="w-full h-7 bg-muted/40 rounded flex flex-col justify-between px-1.5 py-0.5 text-[5px] text-muted-foreground/60">
                          <div className="flex justify-between items-start w-full">
                            <div className="flex flex-col gap-0.2">
                              <span className="border border-dashed rounded px-0.5 scale-90 origin-left">Logo</span>
                              <span className="font-bold">Name</span>
                            </div>
                            <span className="font-bold text-gray-800 scale-90">INVOICE</span>
                          </div>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Header Visibility Toggles */}
                  <div className="space-y-2.5">
                    <Label className="text-xs font-semibold">Visibility Settings</Label>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between py-0.5">
                        <Label htmlFor="toggle-logo" className="cursor-pointer text-xs">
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
                      <div className="flex items-center justify-between py-0.5">
                        <Label htmlFor="toggle-name" className="cursor-pointer text-xs">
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
                      <div className="flex items-center justify-between py-0.5">
                        <Label htmlFor="toggle-tagline" className="cursor-pointer text-xs">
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
                      <div className="flex items-center justify-between py-0.5">
                        <Label htmlFor="toggle-phone" className="cursor-pointer text-xs">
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
                      <div className="flex items-center justify-between py-0.5">
                        <Label htmlFor="toggle-email" className="cursor-pointer text-xs">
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
                      <div className="flex items-center justify-between py-0.5">
                        <Label htmlFor="toggle-website" className="cursor-pointer text-xs">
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
                      <div className="flex items-center justify-between py-0.5">
                        <Label htmlFor="toggle-address" className="cursor-pointer text-xs">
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
            <Card className="overflow-hidden">
              <button
                type="button"
                onClick={() => toggleSection("footer")}
                className="w-full flex items-center justify-between p-2 text-left font-semibold text-sm hover:bg-accent/40 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Sliders className="h-4 w-4 text-primary" />
                  <span>Footer</span>
                </div>
                {openSections.footer ? (
                  <ChevronUp className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                )}
              </button>

              {openSections.footer && (
                <CardContent className="space-y-4">
                  {/* Footer Layout Selector */}
                  <div className="space-y-2">
                    <Label className="text-xs font-semibold">Footer Layouts</Label>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                      {/* Layout 1 */}
                      <button
                        type="button"
                        onClick={() =>
                          setCustomization((prev) => ({ ...prev, footerLayout: "layout1" }))
                        }
                        className={`flex flex-col gap-1.5 p-2 rounded-lg border text-left hover:bg-accent/30 transition-all ${customization.footerLayout === "layout1"
                          ? "border-primary bg-primary/5 ring-1 ring-primary"
                          : "border-border bg-card"
                          }`}
                      >
                        <span className="font-semibold text-[10px]">Layout 1</span>
                        <div className="w-full h-7 bg-muted/40 rounded flex items-end justify-between px-1.5 py-0.5 text-[5px] text-muted-foreground/60 border-t">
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
                        className={`flex flex-col gap-1.5 p-2 rounded-lg border text-left hover:bg-accent/30 transition-all ${customization.footerLayout === "layout2"
                          ? "border-primary bg-primary/5 ring-1 ring-primary"
                          : "border-border bg-card"
                          }`}
                      >
                        <span className="font-semibold text-[10px]">Layout 2</span>
                        <div className="w-full h-7 bg-muted/40 rounded flex flex-col justify-end px-1.5 py-0.5 text-[5px] text-muted-foreground/60 border-t gap-0.2">
                          <span>Note: Terms...</span>
                          <span>website.com</span>
                        </div>
                      </button>

                      {/* Layout 3 */}
                      <button
                        type="button"
                        onClick={() =>
                          setCustomization((prev) => ({ ...prev, footerLayout: "layout3" }))
                        }
                        className={`flex flex-col gap-1.5 p-2 rounded-lg border text-left hover:bg-accent/30 transition-all ${customization.footerLayout === "layout3"
                          ? "border-primary bg-primary/5 ring-1 ring-primary"
                          : "border-border bg-card"
                          }`}
                      >
                        <span className="font-semibold text-[10px]">Layout 3</span>
                        <div className="w-full h-7 bg-muted/40 rounded flex flex-col justify-end px-1.5 py-0.5 text-[4px] text-muted-foreground/60 border-t gap-0.2">
                          <div className="flex justify-between w-full">
                            <span>Thank You</span>
                            <span>website.com</span>
                          </div>
                          <span>Social Handles</span>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Input Fields */}
                  <div className="space-y-3">
                    <Label className="text-xs font-semibold">Footer Content</Label>

                    {/* Thank You Message */}
                    <div className="space-y-1">
                      <Label htmlFor="thankYouMessage" className="text-xs">Thank You Message</Label>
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
                        className="h-8 text-xs"
                      />
                    </div>

                    {/* Notes */}
                    <div className="space-y-1">
                      <Label htmlFor="notes" className="text-xs">Notes / Term Details</Label>
                      <Textarea
                        id="notes"
                        value={customization.notes}
                        onChange={(e) =>
                          setCustomization((prev) => ({ ...prev, notes: e.target.value }))
                        }
                        placeholder="Invoice terms, payment methods..."
                        className="h-16 text-xs"
                      />
                    </div>

                    {/* Website */}
                    <div className="space-y-1">
                      <Label htmlFor="website" className="text-xs">Website Address</Label>
                      <Input
                        id="website"
                        value={customization.website}
                        onChange={(e) =>
                          setCustomization((prev) => ({ ...prev, website: e.target.value }))
                        }
                        placeholder="www.yourcompany.com"
                        className="h-8 text-xs"
                      />
                    </div>

                    {/* Social Handles */}
                    <div className="space-y-1">
                      <Label htmlFor="socialLinks" className="text-xs">Social Handles</Label>
                      <Input
                        id="socialLinks"
                        value={customization.socialLinks}
                        onChange={(e) =>
                          setCustomization((prev) => ({ ...prev, socialLinks: e.target.value }))
                        }
                        placeholder="twitter.com/handle or @handle"
                        className="h-8 text-xs"
                      />
                    </div>
                  </div>

                  {/* Footer Toggles */}
                  <div className="space-y-2 border-t pt-3">
                    <Label className="text-xs font-semibold">Footer Visibility</Label>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between py-0.5">
                        <Label htmlFor="toggle-thankyou" className="cursor-pointer text-xs">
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
                      <div className="flex items-center justify-between py-0.5">
                        <Label htmlFor="toggle-notes" className="cursor-pointer text-xs">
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
                      <div className="flex items-center justify-between py-0.5">
                        <Label htmlFor="toggle-footer-website" className="cursor-pointer text-xs">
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
                      <div className="flex items-center justify-between py-0.5">
                        <Label htmlFor="toggle-socials" className="cursor-pointer text-xs">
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
                      <div className="flex items-center justify-between py-0.5">
                        <Label htmlFor="toggle-powered" className="cursor-pointer text-xs font-medium">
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

          {/* Right Panel (Full-height A5 Invoice Preview, Aspect-Ratio Width) */}
          <div className="hidden lg:flex h-full items-center justify-center shrink-0 shadow-inner overflow-hidden select-none">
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
              className="h-full aspect-[148/210]"
            />
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
