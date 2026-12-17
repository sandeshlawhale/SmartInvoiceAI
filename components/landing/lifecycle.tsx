"use client";

import { useEffect, useRef, useState } from "react";
import { StatusBadge } from "@/components/invoice/status-badge";
import { Section, SectionHeading } from "@/components/landing/section";
import { Shot, type ShotName } from "@/components/landing/shot";
import { Stamp, type StampTone } from "@/components/landing/stamp";
import { cn } from "@/lib/utils";

interface Step {
  status: StampTone;
  stamp: string;
  title: string;
  body: React.ReactNode;
  points: string[];
  shot: ShotName;
  alt: string;
  /** A second screenshot laid over the first */
  inset?: { shot: ShotName; alt: string };
}

const STEPS: Step[] = [
  {
    status: "draft",
    stamp: "Draft",
    title: "Write it the way you’d say it.",
    body: "Type a line into AI Auto Fill, or pick from the customers and products you’ve saved. Rates, GST and HSN codes come from your product library, and a service sold for six months gets its end date on its own.",
    points: ["AI Auto Fill", "Saved customers and products", "Service periods"],
    shot: "write",
    alt: "The Invoice Generator: the AI Auto Fill box next to a live preview of the tax invoice.",
  },
  {
    status: "sent",
    stamp: "Sent",
    title: "Send it looking like your business.",
    body: (
      <>
        Choose Classic, Modern or Minimal, add your logo, signature and brand colour; each seller profile
        keeps its own design. Then email the PDF from a template you write once, where{" "}
        <code className="font-ledger text-[0.9em] text-foreground">{"{{customerName}}"}</code> and{" "}
        <code className="font-ledger text-[0.9em] text-foreground">{"{{amountDue}}"}</code> fill themselves in.
      </>
    ),
    points: ["Three templates", "Logo and signature", "Email templates"],
    shot: "design",
    alt: "Customize Invoice: template choices, logo and signature uploads and a brand colour, next to a sample invoice.",
    inset: { shot: "send", alt: "Email Template: the subject and message, with variables such as customer name and amount due." },
  },
  {
    status: "partial",
    stamp: "Part paid",
    title: "Get paid, even in parts.",
    body: "Every invoice carries a UPI QR code with the amount filled in. Split it into an advance and the balance, record each payment with its date, and the invoice shows what’s still due.",
    points: ["UPI QR code", "Payment schedule", "Amount due now"],
    shot: "paid",
    alt: "The bottom of an invoice: a UPI QR code, the amount in words, ₹30,267 received and ₹30,267 due now, and a 50/50 payment schedule.",
  },
  {
    status: "paid",
    stamp: "Paid",
    title: "Know where every rupee is.",
    body: "The Invoice Tracker sorts everything by status and finds any invoice by number or customer. Change a status, edit, record a payment or download the PDF from the same row.",
    points: ["Filter by status", "Search", "One-click PDF"],
    shot: "track",
    alt: "The Invoice Tracker: invoices filtered by status, each with its total, GST, email status and a status badge.",
  },
];

const statusOf = (tone: StampTone) => (tone === "partial" ? "partial" : tone);

export function Lifecycle() {
  const [active, setActive] = useState(0);
  const stepRefs = useRef<(HTMLLIElement | null)[]>([]);

  // The step crossing the middle of the screen is the one on show
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.step));
        }
      },
      { rootMargin: "-50% 0px -50% 0px" }
    );
    stepRefs.current.forEach((node) => node && observer.observe(node));
    return () => observer.disconnect();
  }, []);

  return (
    <Section id="how" className="bg-canvas dark:bg-card/40">
      <SectionHeading
        label="Status: draft to paid"
        title="The life of an invoice, in four stamps."
        intro="From the first line you type to the last rupee you collect, the same invoice moves through the app. Here is each stop, as it really looks."
      />

      <div className="mt-10 grid gap-10 md:mt-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
        <ol className="relative">
          {STEPS.map((step, i) => (
            <li
              key={step.stamp}
              ref={(node) => {
                stepRefs.current[i] = node;
              }}
              data-step={i}
              className="relative flex flex-col justify-center pb-14 last:pb-0 lg:min-h-[70vh] lg:pb-0 lg:first:min-h-[52vh] lg:first:justify-start lg:last:min-h-[60vh] lg:last:justify-start lg:last:pt-[12vh]"
            >
              <div
                className={cn(
                  "border-l-2 pl-6 transition-colors duration-500",
                  i === active ? "border-primary" : "border-border"
                )}
              >
                <div className="flex items-center gap-3">
                  <span className="font-ledger text-xs font-medium tracking-[0.1em] text-muted-foreground">
                    {String(i + 1).padStart(2, "0")} / {String(STEPS.length).padStart(2, "0")}
                  </span>
                  <StatusBadge status={statusOf(step.status)} />
                </div>
                <h3 className="mt-4 font-display text-[28px] font-bold leading-[1.08] tracking-[-0.03em] md:text-[34px]">
                  {step.title}
                </h3>
                <p className="mt-4 max-w-[48ch] text-[16.5px] leading-relaxed text-muted-foreground">{step.body}</p>
                <ul className="mt-5 flex flex-wrap gap-2">
                  {step.points.map((point) => (
                    <li key={point} className="rounded-full border bg-background px-3 py-1 font-ledger text-xs text-muted-foreground">
                      {point}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Small screens: the screenshot under its step */}
              <div className="relative mt-8 lg:hidden">
                <Shot name={step.shot} alt={step.alt} sizes="100vw" className="h-auto w-full rounded-xl border shadow-lg" />
                <Stamp tone={step.status} tilt={-6} className="absolute -top-4 right-3 bg-background/80 text-xs backdrop-blur dark:bg-background/70">
                  {step.stamp}
                </Stamp>
              </div>
            </li>
          ))}
        </ol>

        {/* Large screens: one desk that stays put while the steps scroll past */}
        <div className="hidden lg:block">
          <div className="sticky top-[14vh] h-[72vh]">
            <div className="absolute inset-0 overflow-hidden rounded-[28px] border bg-background/70 shadow-sm" aria-hidden="true">
              <div className="ledger-ruling absolute inset-0" />
            </div>
            {STEPS.map((step, i) => (
              <div
                key={step.stamp}
                aria-hidden={i !== active}
                className={cn(
                  "absolute inset-0 flex items-center justify-center p-10 transition-[opacity,transform] duration-700 ease-out",
                  i === active ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0"
                )}
              >
                <div className="relative max-h-full">
                  <Shot
                    name={step.shot}
                    alt={step.alt}
                    sizes="(min-width: 1200px) 660px, 55vw"
                    className="h-auto max-h-[calc(72vh-5rem)] w-auto max-w-full rounded-xl border shadow-[0_30px_70px_-30px_rgb(15_23_42/0.5)]"
                  />
                  {step.inset && (
                    <div className="absolute -bottom-8 -right-6 w-[58%] rotate-[2deg]">
                      <Shot
                        name={step.inset.shot}
                        alt={step.inset.alt}
                        sizes="400px"
                        className="h-auto w-full rounded-lg border shadow-[0_30px_60px_-20px_rgb(15_23_42/0.55)]"
                      />
                    </div>
                  )}
                  {i === active && (
                    <Stamp
                      key={active}
                      tone={step.status}
                      tilt={step.status === "paid" ? -12 : -7}
                      animate
                      className="absolute -right-5 -top-6 bg-background/85 text-base backdrop-blur-sm"
                    >
                      {step.stamp}
                    </Stamp>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}
