import Link from "next/link";
import { Mail, Receipt } from "lucide-react";
import { FREE_PLAN } from "@/constants/pricing";
import { CONTACT_EMAIL } from "@/constants/links";
import { connectDB } from "@/lib/db";
import { listPublicPlans, type PublicPlan } from "@/lib/public-plans";
import { planLines, rupees } from "@/components/billing/format";
import { BuyButton } from "@/components/landing/buy-button";
import { amountInWords } from "@/lib/amount-in-words";
import { formatCurrency } from "@/lib/utils";
import { Section, SectionHeading } from "@/components/landing/section";
import { Stamp } from "@/components/landing/stamp";
import { StartButton } from "@/components/landing/start-button";

const zero = formatCurrency(0);

/** The plans as the admins set them. The page still shows if the database can't be reached. */
async function loadPlans(): Promise<PublicPlan[]> {
  try {
    await connectDB();
    return await listPublicPlans();
  } catch (error) {
    console.error("Pricing could not load the plans:", error);
    return [];
  }
}

type Limits = PublicPlan["limits"];

/** A free-plan line's quantity: its limit when it has one, as "30 / month" */
function quantity(line: (typeof FREE_PLAN.lines)[number], limits: Limits | undefined) {
  const key = "limit" in line ? (line.limit as keyof Limits) : undefined;
  if (!key || !limits) return line.qty;
  const value = limits[key];
  if (value === null) return "Unlimited";
  if (value === 0) return "Not included";
  const unit = "unit" in line ? `${line.unit} ` : "";
  return `${value.toLocaleString("en-IN")} ${unit}/ month`;
}

export async function Pricing() {
  const plans = await loadPlans();
  const free = plans.find((plan) => plan.isDefault);
  const paid = plans.filter((plan) => plan.price > 0);
  const invoiceLimit = free?.limits.invoicesPerMonth;
  const freeLimit =
    invoiceLimit === undefined || invoiceLimit === null
      ? "Every feature included"
      : `${invoiceLimit.toLocaleString("en-IN")} invoices a month`;

  return (
    <Section id="pricing">
      <SectionHeading
        label="Amount chargeable"
        title="Pricing, itemised."
        intro="The free plan, written up the only way we know how. Read it down to the bottom line."
      />

      <div className="mt-10 grid items-start gap-8 md:mt-12 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-10">
        {/* The free plan, as a tax invoice */}
        <article aria-label="Free plan" className="paper-shadow relative rounded-2xl bg-paper p-6 text-[14px] text-slate-600 sm:p-9">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-blue-600 text-white">
                <Receipt className="h-5 w-5" />
              </span>
              <div>
                <p className="font-semibold text-slate-900">Smart Invoice AI</p>
                <p className="text-[13px]">Free plan</p>
              </div>
            </div>
            <div className="text-right">
              <h3 className="text-[22px] font-semibold leading-tight text-blue-700">Tax Invoice</h3>
              <p className="font-ledger text-[13px] text-slate-900">{FREE_PLAN.invoiceNumber}</p>
            </div>
          </header>

          <div className="grid grid-cols-2 gap-4 py-5">
            <div>
              <p className="text-[13px] text-slate-500">Bill to</p>
              <p className="font-semibold text-slate-900">You</p>
              <p>Any business in India</p>
            </div>
            <div className="text-right">
              <p className="text-[13px] text-slate-500">Plan</p>
              <p className="font-semibold text-slate-900">Free, every month</p>
              <p>{freeLimit}</p>
            </div>
          </div>

          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b-[1.5px] border-blue-600 text-[13px] text-slate-900">
                <th className="w-8 py-2 font-semibold">#</th>
                <th className="py-2 font-semibold">Particulars</th>
                <th className="py-2 text-right font-semibold max-sm:hidden">Qty</th>
                <th className="py-2 text-right font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody>
              {FREE_PLAN.lines.map((line, i) => (
                <tr key={line.name} className="border-b border-slate-200 align-top">
                  <td className="py-3 font-ledger text-[12px] text-slate-400">{i + 1}</td>
                  <td className="py-3 pr-3">
                    <span className="font-medium text-slate-900">{line.name}</span>
                    <span className="block text-[13px]">{line.detail}</span>
                  </td>
                  <td className="whitespace-nowrap py-3 text-right text-[13px] max-sm:hidden">{quantity(line, free?.limits)}</td>
                  <td className="py-3 text-right font-ledger text-[13px] tabular-nums text-slate-900">{zero}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-5 grid gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="flex items-center justify-center sm:justify-start sm:pl-4">
              <Stamp tone="paid" onPaper tilt={-10} className="text-base">
                Nothing due
              </Stamp>
            </div>
            <dl className="space-y-1.5 font-ledger text-[13px] tabular-nums">
              {["Subtotal", "CGST 9%", "SGST 9%"].map((label) => (
                <div key={label} className="flex justify-between">
                  <dt>{label}</dt>
                  <dd className="text-slate-900">{zero}</dd>
                </div>
              ))}
              <div className="!mt-3 flex items-baseline justify-between border-t-[1.5px] border-blue-600 pt-3 font-sans">
                <dt className="font-semibold text-slate-900">Grand total</dt>
                <dd className="text-[26px] font-semibold text-blue-700">{zero}</dd>
              </div>
              <p className="text-right font-sans text-[13px] text-slate-500">{amountInWords(0)}</p>
            </dl>
          </div>

          <StartButton label="Start free, no card needed" className="mt-8 w-full" />
        </article>

        <div className="space-y-6 lg:sticky lg:top-28">
          {paid.map((plan) => (
            <PaidPlanCard key={plan._id} plan={plan} />
          ))}

          <article className="rounded-2xl border bg-card p-7">
            <h3 className="font-display text-[21px] font-bold tracking-[-0.02em]">Teams, roles or an API?</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
              Tell us what your business needs and we’ll talk about a plan for it.
            </p>
            <a
              href={`mailto:${CONTACT_EMAIL}?subject=Smart%20Invoice%20AI%20for%20teams`}
              className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-[15px] font-medium transition-colors hover:bg-muted"
            >
              <Mail className="h-4 w-4" />
              Write to us
            </a>
          </article>
        </div>
      </div>
    </Section>
  );
}

/** A paid plan, as a proforma: what you get for one payment */
function PaidPlanCard({ plan }: { plan: PublicPlan }) {
  const lines = planLines(plan);
  return (
    <article aria-label={`${plan.name} plan`} className="relative overflow-hidden rounded-2xl border-2 border-primary/40 bg-card p-7">
      <p className="font-ledger text-xs uppercase tracking-[0.14em] text-muted-foreground">Proforma · {plan.name}</p>
      <p className="mt-4 font-display text-[44px] font-bold leading-none tracking-[-0.03em]">
        {rupees(plan.price)}
        <span className="ml-1.5 font-sans text-base font-normal tracking-normal text-muted-foreground">
          for {plan.days} days
        </span>
      </p>
      <p className="mt-3 inline-flex rounded-full bg-info-bg px-2.5 py-1 text-xs font-medium text-info">
        One payment · Never renews
      </p>
      <ul className="mt-6 space-y-2.5 text-[15px]">
        <li className="text-muted-foreground">Everything in Free, and for {plan.days} days:</li>
        {lines.map((line) => (
          <li key={line} className="flex items-center gap-3">
            <span aria-hidden="true" className="h-px w-4 bg-foreground/40" />
            {line}
          </li>
        ))}
      </ul>
      <BuyButton label={`Get ${plan.name}`} className="mt-7 w-full" />
      <p className="mt-4 text-[13px] leading-relaxed text-muted-foreground">
        Starts when you pay and ends on its own after {plan.days} days. No refunds once it&apos;s on, so try Free
        first. See the{" "}
        <Link href="/terms" className="text-link hover:underline">
          terms
        </Link>{" "}
        and{" "}
        <Link href="/refund-policy" className="text-link hover:underline">
          refund policy
        </Link>
        .
      </p>
    </article>
  );
}
