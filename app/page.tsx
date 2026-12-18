import type { Metadata } from "next";
import { MarketingShell } from "@/components/landing/shell";
import { Hero } from "@/components/landing/hero";
import { Proof } from "@/components/landing/proof";
import { Lifecycle } from "@/components/landing/lifecycle";
import { FinePrint } from "@/components/landing/fine-print";
import { Pricing } from "@/components/landing/pricing";
import { FAQ } from "@/components/landing/faq";
import { Closing } from "@/components/landing/closing";

// The pricing section reads the plans; they are fetched again at most every 5 minutes
export const revalidate = 300;

export const metadata: Metadata = {
  title: "Smart Invoice AI: GST invoices from one sentence",
  description:
    "Type what you sold and get a GST tax invoice: CGST, SGST or IGST worked out, HSN codes, amount in words and a UPI QR to get paid. Free for 30 invoices a month.",
};

export default function LandingPage() {
  return (
    <MarketingShell>
      <Hero />
      <Proof />
      <Lifecycle />
      <FinePrint />
      <Pricing />
      <FAQ />
      <Closing />
    </MarketingShell>
  );
}
