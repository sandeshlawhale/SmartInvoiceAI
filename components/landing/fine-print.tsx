import { ArrowRight } from "lucide-react";
import { amountInWords } from "@/lib/amount-in-words";
import { qrImage } from "@/lib/upi-qr";
import { cn, formatCurrency } from "@/lib/utils";
import { Section, SectionHeading } from "@/components/landing/section";

// The sample QR only holds this text: scanning it can't start a payment
const SAMPLE_QR = qrImage("Sample UPI QR from Smart Invoice AI");

const MORE = [
  "HSN and SAC on every line",
  "Place of supply",
  "Reverse charge",
  "Flat or % discounts",
  "GSTIN check-digit validation",
  "Several seller profiles",
  "Notes and terms",
  "A4 or A5",
  "Print or PDF",
  "Saved customers",
  "Product library",
];

function Card({ className, specimen, title, children }: {
  className?: string;
  specimen: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <li className={cn("flex flex-col rounded-2xl border bg-card p-2", className)}>
      <div aria-hidden="true" className="flex min-h-[148px] flex-1 items-center rounded-xl bg-canvas p-5 font-ledger text-[13px] dark:bg-background/60">
        {specimen}
      </div>
      <div className="px-4 pb-4 pt-5">
        <h3 className="font-display text-[21px] font-bold leading-tight tracking-[-0.02em]">{title}</h3>
        <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{children}</p>
      </div>
    </li>
  );
}

function TaxColumn({ route, note, rows }: { route: string; note: string; rows: [string, number][] }) {
  return (
    <div className="min-w-0 flex-1">
      <p className="text-foreground">{route}</p>
      <p className="mb-3 text-xs text-muted-foreground">{note}</p>
      {rows.map(([name, amount]) => (
        <p key={name} className="flex justify-between gap-3 border-t border-dashed py-1.5 tabular-nums">
          <span className="text-muted-foreground">{name}</span>
          <span>{formatCurrency(amount)}</span>
        </p>
      ))}
    </div>
  );
}

export function FinePrint() {
  return (
    <Section id="features">
      <SectionHeading
        label="The fine print"
        title={
          <>
            Indian invoices have rules.
            <br className="max-sm:hidden" /> It already knows them.
          </>
        }
        intro="The details that make a tax invoice valid, and the ones that get it paid, are built in. Nothing to look up, nothing to calculate."
      />

      <ul className="mt-10 grid gap-4 md:mt-12 lg:grid-cols-12">
        <Card
          className="lg:col-span-7"
          title="CGST and SGST, or IGST."
          specimen={
            <div className="flex w-full flex-col gap-6 sm:flex-row sm:gap-8">
              <TaxColumn route="Pune → Mumbai" note="Same state" rows={[["CGST 9%", 900], ["SGST 9%", 900]]} />
              <TaxColumn route="Pune → Bengaluru" note="Another state" rows={[["IGST 18%", 1800]]} />
            </div>
          }
        >
          Worked out from the place of supply. Here, ₹10,000 of work at 18%. In a union territory, UTGST takes
          the place of SGST.
        </Card>

        <Card
          className="lg:col-span-5"
          title="The amount, in words."
          specimen={
            <div>
              <p className="text-[22px] font-semibold tabular-nums text-foreground">{formatCurrency(60534)}</p>
              <p className="mt-2 leading-relaxed text-muted-foreground">{amountInWords(60534)}</p>
            </div>
          }
        >
          In lakhs and crores, the way an Indian tax invoice should read. In dollars, it switches to
          thousands and millions.
        </Card>

        <Card
          className="lg:col-span-4"
          title="Numbered by financial year."
          specimen={
            <div className="space-y-1.5">
              <p className="text-muted-foreground/70">INV/26-27/041</p>
              <p className="text-muted-foreground">INV/26-27/042</p>
              <p className="flex items-center gap-2 text-foreground">
                INV/26-27/043
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] text-link">next</span>
              </p>
            </div>
          }
        >
          A series for each seller profile, picked up automatically and started afresh every April.
        </Card>

        <Card
          className="lg:col-span-4"
          title="A UPI QR on every invoice."
          specimen={
            <div className="flex items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={SAMPLE_QR} alt="" className="h-20 w-20 rounded-md border bg-white p-1" />
              <p className="leading-relaxed text-muted-foreground">
                Scan to pay
                <br />
                <span className="text-[15px] text-foreground">{formatCurrency(48970)}</span>
              </p>
            </div>
          }
        >
          Add your UPI ID once. Each invoice gets a code with its own amount already filled in.
        </Card>

        <Card
          className="lg:col-span-4"
          title="Payments in parts."
          specimen={
            <div className="w-full">
              <div className="flex h-3 overflow-hidden rounded-full bg-muted">
                <div className="w-1/2 bg-ok" />
              </div>
              <div className="mt-3 flex justify-between gap-3 text-xs">
                <p>
                  <span className="text-foreground">Advance 50%</span>
                  <br />
                  <span className="text-muted-foreground">Paid 15 Dec</span>
                </p>
                <p className="text-right">
                  <span className="text-foreground">Balance 50%</span>
                  <br />
                  <span className="text-muted-foreground">Due now</span>
                </p>
              </div>
            </div>
          }
        >
          An advance and the balance, or any split you like, with every payment recorded on its date.
        </Card>

        <Card
          className="lg:col-span-6"
          title="Services with dates."
          specimen={
            <div>
              <p className="text-foreground">Maintenance · 6 months</p>
              <p className="mt-2 flex flex-wrap items-center gap-2 text-muted-foreground">
                17 Dec 2026 <ArrowRight className="h-3.5 w-3.5" /> <span className="text-foreground">16 Jun 2027</span>
              </p>
            </div>
          }
        >
          Sell a plan by the day, month or year and the end date fills itself in.
        </Card>

        <Card
          className="lg:col-span-6"
          title="Rupees or dollars."
          specimen={
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
              <p className="text-[22px] font-semibold tabular-nums text-foreground">$1,200.00</p>
              <p className="text-muted-foreground">counted in ₹ on your dashboard, at the live rate</p>
            </div>
          }
        >
          Bill clients abroad in US dollars. Your sales and GST totals stay in one currency.
        </Card>
      </ul>

      <div className="mt-8 flex flex-wrap items-center gap-2">
        <p className="mr-2 font-ledger text-xs uppercase tracking-[0.14em] text-muted-foreground">Also included</p>
        <ul className="contents">
          {MORE.map((item) => (
            <li key={item} className="rounded-full border px-3 py-1.5 text-[13px] text-muted-foreground">
              {item}
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}
