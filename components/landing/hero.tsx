import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DemoInvoice } from "@/components/landing/demo-invoice";

export function Hero() {
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-11 sm:px-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-14 lg:py-16">
      <div>
        <h1 className="text-[40px] font-bold leading-[1.06] tracking-[-0.035em] md:text-6xl">
          Smart, Simple & <span className="text-link">Fast Invoicing</span>
        </h1>
        <p className="mb-7 mt-5 max-w-[46ch] text-lg text-muted-foreground">
          Create, manage & download invoices in seconds — powered by AI assistance.
        </p>
        <Button size="lg" asChild>
          <Link href="/dashboard">
            Create your first invoice
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>

      {/* What you type, and the invoice it becomes */}
      <div className="min-w-0 rounded-2xl bg-desk p-4 sm:p-6">
        <div className="mb-4 flex gap-2.5 rounded-[10px] border border-primary/40 bg-card px-3.5 py-3 text-[15px]">
          <Sparkles className="mt-1 h-4 w-4 shrink-0 text-link" />
          <p>Add 2 jeans worth 1500 each for Rohan Gupta</p>
        </div>
        <DemoInvoice />
      </div>
    </section>
  );
}
