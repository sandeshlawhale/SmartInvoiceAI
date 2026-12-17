import Link from "next/link";
import { ArrowDown, ArrowRight, Check } from "lucide-react";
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

      {/* The pitch is centred against the preview, which is the taller of the two */}
      <div className={`${container} relative grid items-start gap-12 pb-14 pt-6 md:pt-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-14 lg:pb-20 lg:pt-10`}>
        <div>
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

          <h1 className="mt-6 font-display text-[clamp(2.5rem,12vw,4.5rem)] font-extrabold leading-[0.98] tracking-[-0.045em] lg:text-[clamp(3.4rem,5.6vw,4.6rem)]">
            <span className="block">One sentence in.</span>
            <span className="relative inline-block whitespace-nowrap text-link">
              GST invoice out.
              {/* A pen stroke under the result, drawn the way the closing signature is */}
              <svg
                aria-hidden="true"
                viewBox="0 0 300 16"
                preserveAspectRatio="none"
                className="absolute -bottom-[0.12em] left-[0.02em] h-[0.2em] w-[96%] overflow-visible"
              >
                <path
                  d="M3 11 C 70 3, 160 2, 297 8"
                  pathLength={1}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="5"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                  className="[stroke-dasharray:1] motion-safe:animate-[draw-line_0.9s_cubic-bezier(0.6,0,0.3,1)_0.35s_both]"
                />
              </svg>
            </span>
          </h1>

          <p className="mt-7 max-w-[40ch] text-[17px] leading-relaxed text-muted-foreground md:text-lg">
            The AI invoice maker for Indian businesses. Describe a sale in plain words and get a GST-ready
            invoice your customer can pay by UPI.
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
            {["No card needed", "Works on phone and laptop", "Rupees or dollars"].map((fact) => (
              <li key={fact} className="flex items-center gap-1.5">
                <Check aria-hidden="true" className="h-3.5 w-3.5 text-ok" />
                {fact}
              </li>
            ))}
          </ul>
        </div>

        <SentenceDemo qr={SAMPLE_QR} />
      </div>
    </section>
  );
}
