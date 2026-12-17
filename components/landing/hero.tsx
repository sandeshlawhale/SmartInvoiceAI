import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { qrImage } from "@/lib/upi-qr";
import { container } from "@/components/landing/section";
import { SentenceDemo } from "@/components/landing/sentence-demo";
import { StartButton } from "@/components/landing/start-button";

// The sample QR only holds this text: scanning it can't start a payment
const SAMPLE_QR = qrImage("Sample invoice made with Smart Invoice AI");

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden="true" className="ledger-ruling pointer-events-none absolute inset-0" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 top-20 h-[520px] w-[520px] rounded-full bg-primary/10 blur-3xl dark:bg-primary/15" />

      <div className={`${container} relative grid items-start gap-14 pb-14 pt-12 md:pt-16 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-16 lg:pb-20 lg:pt-20`}>
        <div className="lg:sticky lg:top-28">
          <Link
            href="/#pricing"
            className="group inline-flex items-center gap-2 rounded-full border bg-card/70 py-1.5 pl-1.5 pr-3.5 text-[13px] backdrop-blur transition-colors hover:border-primary/40"
          >
            <span className="rounded-full bg-ok-bg px-2 py-0.5 font-ledger text-[11px] font-semibold uppercase tracking-[0.08em] text-ok">
              ₹0
            </span>
            <span className="text-muted-foreground group-hover:text-foreground">30 invoices a month, free</span>
            <ArrowRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </Link>

          <h1 className="mt-7 font-display text-[46px] font-extrabold leading-[0.96] tracking-[-0.045em] sm:text-[60px] lg:text-[74px]">
            Type what
            <br />
            you sold.
            <br />
            <span className="text-link">Send a tax invoice.</span>
          </h1>

          <p className="mt-6 max-w-[46ch] text-[17px] leading-relaxed text-muted-foreground md:text-lg">
            Write one plain sentence. Smart Invoice AI fills in the customer, items and HSN codes, picks
            CGST and SGST or IGST from the two states, and hands you a print-ready invoice with a UPI QR
            to get paid.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <StartButton />
            <a
              href="#proof"
              className="inline-flex h-12 items-center gap-2 rounded-xl px-4 text-[15px] font-medium text-foreground transition-colors hover:bg-muted"
            >
              See the real app
              <ArrowDown className="h-4 w-4" />
            </a>
          </div>

          <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 font-ledger text-xs text-muted-foreground">
            <li>No card needed</li>
            <li aria-hidden="true">·</li>
            <li>Works on phone and laptop</li>
            <li aria-hidden="true">·</li>
            <li>Rupees or dollars</li>
          </ul>
        </div>

        <SentenceDemo qr={SAMPLE_QR} />
      </div>
    </section>
  );
}
