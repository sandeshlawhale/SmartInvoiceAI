"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Building2, Eye, FileText, LayoutTemplate, Palette, PanelBottom, PanelTop, RotateCcw } from "lucide-react";
import {
  ImageField,
  LayoutPicker,
  SwitchRow,
  SwitchedText,
} from "@/components/customize/design-fields";
import { InvoicePreview } from "@/components/invoice-preview";
import { FitSheet } from "@/components/invoice/fit-sheet";
import { WholeSheet } from "@/components/invoice/whole-sheet";
import { SaveStatus } from "@/components/customize/save-status";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { CollapsibleCard } from "@/components/ui/collapsible-card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useInvoiceDesign } from "@/hooks/use-invoice-design";
import { useToast } from "@/hooks/use-toast";
import { DEFAULT_DESIGN, type InvoiceDesign, brandColors } from "@/lib/invoice-design";
import { sampleDesign, sampleInvoice } from "@/lib/sample-invoice";
import type { Seller } from "@/types";

type BooleanKey = {
  [K in keyof InvoiceDesign]: InvoiceDesign[K] extends boolean ? K : never;
}[keyof InvoiceDesign];

const LogoMark = () => (
  <span className="inline-block rounded-sm border border-dashed border-current px-1">Logo</span>
);

const HEADER_LAYOUTS = [
  {
    value: "layout1" as const,
    label: "Logo beside the name",
    sketch: (
      <>
        <span className="flex items-center gap-1">
          <LogoMark />
          <b>Name</b>
        </span>
        <b className="max-sm:hidden">INVOICE</b>
      </>
    ),
  },
  {
    value: "layout3" as const,
    label: "Logo above the name",
    sketch: (
      <>
        <span>
          <LogoMark />
          <b className="mt-0.5 block">Name</b>
        </span>
        <b className="max-sm:hidden">INVOICE</b>
      </>
    ),
  },
  {
    value: "layout2" as const,
    label: "Name only, no logo",
    sketch: (
      <>
        <b>Name</b>
        <b className="max-sm:hidden">INVOICE</b>
      </>
    ),
  },
];

const FOOTER_LAYOUTS = [
  {
    value: "layout1" as const,
    label: "Thank-you and website",
    sketch: (
      <>
        <span>Thank you</span>
        <span>website</span>
      </>
    ),
  },
  {
    value: "layout3" as const,
    label: "Thank-you, website and social",
    sketch: (
      <>
        <span>
          <span className="block">Thank you</span>@social
        </span>
        <span>website</span>
      </>
    ),
  },
  {
    value: "layout2" as const,
    label: "Note and website",
    sketch: (
      <span>
        <span className="block">Note: ...</span>website
      </span>
    ),
  },
];

const TEMPLATES: { value: InvoiceDesign["template"]; label: string }[] = [
  { value: "classic", label: "Classic" },
  { value: "modern", label: "Modern" },
  { value: "minimal", label: "Minimal" },
];

const SHARED = "shared";

const SECTIONS = { template: true, branding: true, header: true, details: true, content: true, footer: true };

export default function CustomizeInvoicePage() {
  const [sellers, setSellers] = useState<Seller[]>([]);
  // Sellers with a design of their own; the others use the shared one
  const [ownDesigns, setOwnDesigns] = useState<string[]>([]);
  const [target, setTarget] = useState(SHARED);
  const isShared = target === SHARED;
  const url = isShared
    ? "/api/invoice-customization"
    : `/api/invoice-customization?sellerId=${target}`;
  const { design, failed, retry, change } = useInvoiceDesign(url);
  const { toast } = useToast();
  const [openSections, setOpenSections] = useState(SECTIONS);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  // The preview shows the user's own business. Without it, a made-up one will do.
  useEffect(() => {
    const load = (path: string) =>
      fetch(path).then((response) => (response.ok ? response.json() : []));
    Promise.all([load("/api/sellers"), load("/api/invoice-customization/sellers")])
      .then(([allSellers, ids]) => {
        setSellers(allSellers);
        setOwnDesigns(ids);
      })
      .catch((error) => console.error("Error loading sellers:", error));
  }, []);

  const seller =
    sellers.find((s) => (isShared ? s.isDefault : s._id === target)) || sellers[0] || null;
  const sample = useMemo(() => sampleInvoice(seller), [seller]);

  if (failed) {
    return (
      <DashboardLayout>
        <div role="alert" className="rounded-xl border bg-card p-8 text-center">
          <p className="font-medium">Your invoice design could not be loaded</p>
          <p className="mb-4 mt-1 text-sm text-muted-foreground">
            Nothing was changed. Check your connection and try again.
          </p>
          <Button type="button" onClick={retry}>
            Try again
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  if (!design) {
    return (
      <DashboardLayout ownHeader>
        <div
          role="status"
          aria-label="Loading"
          className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"
        >
          <div className="space-y-5">
            <PageHeader />
            <Skeleton className="h-72 w-full rounded-xl" />
            <Skeleton className="h-72 w-full rounded-xl" />
          </div>
          <Skeleton className="h-[calc(100vh-40px)] w-full rounded-xl max-xl:hidden" />
        </div>
      </DashboardLayout>
    );
  }

  /** Gives the seller a copy of the shared design, or takes its own one away. */
  const setOwnDesign = async (own: boolean) => {
    setShareOpen(false);
    try {
      const response = await fetch(url, {
        method: own ? "POST" : "DELETE",
        ...(own && { headers: { "Content-Type": "application/json" }, body: "{}" }),
      });
      if (!response.ok) throw new Error(`Status ${response.status}`);
      setOwnDesigns((prev) => (own ? [...prev, target] : prev.filter((id) => id !== target)));
      retry();
    } catch (error) {
      console.error("Error changing the seller's design:", error);
      toast({
        title: "Design not changed",
        description: "Please try again.",
        variant: "destructive",
      });
    }
  };

  const hasOwnDesign = ownDesigns.includes(target);
  const canEdit = isShared || hasOwnDesign;

  const section = (key: keyof typeof SECTIONS) => ({
    open: openSections[key],
    onOpenChange: (open: boolean) => setOpenSections((prev) => ({ ...prev, [key]: open })),
  });

  const row = (key: BooleanKey, label: string, hint?: React.ReactNode) => (
    <SwitchRow
      id={key}
      label={label}
      hint={hint}
      checked={design[key]}
      onChange={(checked) => change({ [key]: checked })}
    />
  );

  const hasLogoSpot = design.headerLayout !== "layout2";
  const colorAdjusted =
    brandColors(design.primaryColor).text.toLowerCase() !== design.primaryColor.toLowerCase();

  const shownDesign = sampleDesign(design);
  const sheet = <InvoicePreview {...sample} customization={shownDesign} showActions={false} />;

  return (
    <DashboardLayout ownHeader>
      <div className="flex items-start gap-5">
        <div className="min-w-0 flex-1 space-y-5">
          <SaveStatus />
          <PageHeader className="!mt-0" />
          {(sellers.length > 1 || ownDesigns.length > 0) && (
            <div className="space-y-3 rounded-xl border bg-card p-5">
              <div className="space-y-2">
                <Label htmlFor="design-target">Design for</Label>
                <Select value={target} onValueChange={setTarget}>
                  <SelectTrigger id="design-target">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={SHARED}>All sellers (shared design)</SelectItem>
                    {sellers.map((s) => (
                      <SelectItem key={s._id} value={s._id!}>
                        {s.businessName}
                        {ownDesigns.includes(s._id!) && " (own design)"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {isShared ? (
                <p className="text-xs text-muted-foreground">
                  Used by every seller without its own design. Invoices already sent keep their look.
                </p>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[13px] text-muted-foreground">
                    {hasOwnDesign ? "This seller has its own design." : "This seller uses the shared design."}
                  </p>
                  <Button
                    type="button"
                    variant={hasOwnDesign ? "outline" : "default"}
                    size="sm"
                    onClick={() => (hasOwnDesign ? setShareOpen(true) : setOwnDesign(true))}
                  >
                    {hasOwnDesign ? "Use shared design" : "Give it its own design"}
                  </Button>
                </div>
              )}
            </div>
          )}

          {canEdit && (
            <>
              <CollapsibleCard title="Template" icon={LayoutTemplate} {...section("template")}>
                <LayoutPicker
                  title="Choose a look, then adjust it below"
                  tall
                  value={design.template}
                  onChange={(template) => change({ template })}
                  options={TEMPLATES.map((template) => ({
                    ...template,
                    sketch: (
                      <FitSheet paper={design.paperSize}>
                        <InvoicePreview
                          {...sample}
                          customization={{ ...shownDesign, template: template.value }}
                          showActions={false}
                        />
                      </FitSheet>
                    ),
                  }))}
                />
              </CollapsibleCard>

              <CollapsibleCard title="Branding" icon={Palette} {...section("branding")}>
                <div className="space-y-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <ImageField
                      label="Logo"
                      value={design.logoUrl}
                      onChange={(logoUrl) => change({ logoUrl })}
                      hint={hasLogoSpot ? "PNG, JPG or SVG" : "Not shown: the header below has no logo"}
                    />
                    <ImageField
                      label="Signature"
                      value={design.signatureUrl}
                      onChange={(signatureUrl) => change({ signatureUrl })}
                      hint="Without it, tax invoices leave space to sign by hand"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="custom-color">Brand color</Label>
                    <div className="flex items-center gap-3">
                      <input
                        id="custom-color"
                        type="color"
                        value={design.primaryColor}
                        onChange={(e) => change({ primaryColor: e.target.value })}
                        className="h-9 w-12 cursor-pointer rounded-lg border border-input bg-card p-1 max-lg:h-11"
                      />
                      <span className="select-all text-sm uppercase tabular-nums text-muted-foreground">
                        {design.primaryColor}
                      </span>
                    </div>
                    {colorAdjusted && (
                      <p className="text-xs text-muted-foreground">
                        Text in this color is printed a little darker, so it is easy to read.
                      </p>
                    )}
                  </div>
                </div>
              </CollapsibleCard>

              <CollapsibleCard title="Header" icon={PanelTop} {...section("header")}>
                <div className="space-y-5">
                  <LayoutPicker
                    title="Header layout"
                    value={design.headerLayout}
                    onChange={(headerLayout) => change({ headerLayout })}
                    options={HEADER_LAYOUTS}
                  />
                  {hasLogoSpot &&
                    row(
                      "showLogo",
                      "Show logo",
                      design.logoUrl ? undefined : "Shows your initials until you upload a logo"
                    )}
                  <SwitchedText
                    id="businessName"
                    label="Business name"
                    value={design.businessName}
                    onValueChange={(businessName) => change({ businessName })}
                    shown={design.showBusinessName}
                    onShownChange={(showBusinessName) => change({ showBusinessName })}
                    maxLength={80}
                    placeholder={seller?.businessName || "Same as the seller"}
                    hint="Leave empty to use the seller's name from Profiles."
                  />
                  <SwitchedText
                    id="tagline"
                    label="Tagline"
                    value={design.tagline}
                    onValueChange={(tagline) => change({ tagline })}
                    shown={design.showTagline}
                    onShownChange={(showTagline) => change({ showTagline })}
                    maxLength={40}
                    placeholder="e.g. Websites for small businesses"
                    hint={`${design.tagline.length} of 40 characters`}
                  />
                </div>
              </CollapsibleCard>

              <CollapsibleCard title="Your details" icon={Building2} {...section("details")}>
                <p className="pb-2 text-xs text-muted-foreground">
                  Shown under &quot;From&quot;.{" "}
                  {seller?.gstin
                    ? "GST invoices always have your name, address and GSTIN."
                    : "Your name is always printed."}
                </p>
                <div className="divide-y">
                  {!seller?.gstin && row("showAddress", "Address")}
                  {row("showPhone", "Phone number")}
                  {row("showEmail", "Email address")}
                </div>
                <div className="space-y-2 border-t pt-4">
                  <Label htmlFor="website">Website (optional)</Label>
                  <Input
                    id="website"
                    value={design.website}
                    maxLength={80}
                    onChange={(e) => change({ website: e.target.value })}
                    placeholder="www.yourcompany.com"
                  />
                </div>
                <div className="mt-2 divide-y">
                  {row("showWebsite", "Website with your details")}
                  {row("showWebsiteFooter", "Website in the footer")}
                </div>
              </CollapsibleCard>

              <CollapsibleCard title="Page and content" icon={FileText} {...section("content")}>
                <div className="space-y-2 pb-3">
                  <Label htmlFor="paperSize">Paper size</Label>
                  <Select
                    value={design.paperSize}
                    onValueChange={(paperSize: InvoiceDesign["paperSize"]) => change({ paperSize })}
                  >
                    <SelectTrigger id="paperSize" className="max-w-[300px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="a4">A4, full page</SelectItem>
                      <SelectItem value="a5">A5, half page with smaller text</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">Used for PDFs and printing.</p>
                </div>
                <div className="divide-y border-t">
                  {row("showHsn", "HSN/SAC codes", "Usually needed on GST invoices to other businesses")}
                  {row("showServiceDates", "Service dates")}
                  {row("showPaymentDetails", "Bank and UPI details")}
                  {row(
                    "showUpiQr",
                    "UPI QR code",
                    seller && !seller.upiId
                      ? "Add a UPI ID to the seller in Profiles to show it"
                      : "Opens the customer's UPI app with the amount filled in"
                  )}
                  {row("showAmountInWords", "Amount in words")}
                  {row(
                    "showTerms",
                    "Terms & Conditions",
                    <>
                      Write them for each seller in{" "}
                      <Link href="/settings" className="text-link underline underline-offset-2">
                        Profiles
                      </Link>
                    </>
                  )}
                  {row("showSignature", "Signature", "Tax invoices need one, by hand or as an image")}
                </div>
              </CollapsibleCard>

              <CollapsibleCard title="Footer" icon={PanelBottom} {...section("footer")}>
                <div className="space-y-5">
                  <LayoutPicker
                    title="Footer layout"
                    value={design.footerLayout}
                    onChange={(footerLayout) => change({ footerLayout })}
                    options={FOOTER_LAYOUTS}
                  />
                  {design.footerLayout === "layout2" ? (
                    <SwitchedText
                      id="notes"
                      label="Note"
                      multiline
                      value={design.notes}
                      onValueChange={(notes) => change({ notes })}
                      shown={design.showNotes}
                      onShownChange={(showNotes) => change({ showNotes })}
                      maxLength={300}
                      placeholder="e.g. Goods once sold are not returned"
                    />
                  ) : (
                    <SwitchedText
                      id="thankYouMessage"
                      label="Thank-you message"
                      value={design.thankYouMessage}
                      onValueChange={(thankYouMessage) => change({ thankYouMessage })}
                      shown={design.showThankYou}
                      onShownChange={(showThankYou) => change({ showThankYou })}
                      maxLength={100}
                      placeholder="Thank you for your business!"
                    />
                  )}
                  {design.footerLayout === "layout3" && (
                    <SwitchedText
                      id="socialLinks"
                      label="Social media"
                      value={design.socialLinks}
                      onValueChange={(socialLinks) => change({ socialLinks })}
                      shown={design.showSocialLinks}
                      onShownChange={(showSocialLinks) => change({ showSocialLinks })}
                      maxLength={120}
                      placeholder="@yourcompany"
                    />
                  )}
                  {row("showPoweredBy", 'Show "Powered by Smart Invoice AI"')}
                </div>
              </CollapsibleCard>

              <Button type="button" variant="outline" onClick={() => setResetOpen(true)}>
                <RotateCcw className="h-4 w-4" />
                Reset to default
              </Button>
            </>
          )}

          {/* Small screens have no room for the preview next to the settings */}
          <div className="pointer-events-none sticky bottom-4 z-20 flex justify-center xl:hidden">
            <Button
              type="button"
              size="lg"
              className="pointer-events-auto shadow-lg"
              onClick={() => setPreviewOpen(true)}
            >
              <Eye className="h-4 w-4" />
              Show preview
            </Button>
          </div>
        </div>

        {/* As tall as the window allows; the settings get the width that is left */}
        <WholeSheet
          label="Invoice preview"
          className="max-xl:hidden xl:sticky xl:top-5 xl:h-[calc(100vh-40px)]"
          maxShare={0.5}
        >
          {sheet}
        </WholeSheet>
      </div>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Sample invoice</DialogTitle>
          </DialogHeader>
          <div className="flex justify-center">
            <WholeSheet className="h-[min(calc(90dvh-110px),140vw)]">{sheet}</WholeSheet>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={() => {
          change(DEFAULT_DESIGN);
          setResetOpen(false);
        }}
        title="Reset the invoice design?"
        description="Your logo, signature, colors, layouts and texts go back to the default. This can't be undone."
        confirmLabel="Reset"
      />

      <ConfirmDialog
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        onConfirm={() => setOwnDesign(false)}
        title="Use the shared design?"
        description={`The design made for ${seller?.businessName} will be deleted. Its existing invoices keep their look.`}
        confirmLabel="Use shared design"
      />
    </DashboardLayout>
  );
}
