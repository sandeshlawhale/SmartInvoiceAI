"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarClock, Check, Loader2 } from "lucide-react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CheckoutDialog } from "@/components/billing/checkout-dialog";
import { dateOnly, dateTime, limitLines, planLines, rupees } from "@/components/billing/format";
import { payWithRazorpay, type CheckoutOrder } from "@/components/billing/razorpay-checkout";
import { CONTACT_EMAIL } from "@/constants/links";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import type { PublicPlan } from "@/lib/public-plans";
import { useAccountStore } from "@/store/useAccountStore";

interface PaymentRow {
  _id: string;
  /** "admin": paid to us directly and switched on by us */
  source: "razorpay" | "admin";
  planName: string;
  amount: number;
  days: number;
  status: "paid" | "refunded";
  paymentId: string | null;
  paidAt: string | null;
  startsAt: string | null;
  endsAt: string | null;
}

interface Billing {
  current: PublicPlan;
  source: "pass" | "assigned" | "default" | "admin";
  pass: { planName: string; startsAt: string; endsAt: string; amount: number } | null;
  canBuy: boolean;
  paymentsReady: boolean;
  plans: PublicPlan[];
  payments: PaymentRow[];
}

const DAY_MS = 24 * 60 * 60 * 1000;

export default function BillingPage() {
  const [billing, setBilling] = useState<Billing | null>(null);
  const [buying, setBuying] = useState<PublicPlan | null>(null);
  const [opening, setOpening] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const { toast } = useToast();
  const reloadAccount = useAccountStore((state) => state.load);

  const load = useCallback(async () => {
    const response = await fetch("/api/billing");
    if (response.ok) setBilling(await response.json());
    else toast({ title: "Could not load your plan", variant: "destructive" });
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const pay = async () => {
    if (!buying) return;
    setOpening(true);
    try {
      const response = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId: buying._id, acceptTerms: true }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not start the payment.");

      // Our dialog closes first: it would keep the keyboard away from Razorpay's window
      setBuying(null);
      const result = await payWithRazorpay(data as CheckoutOrder, (message) =>
        toast({ title: "Payment failed", description: message, variant: "destructive" })
      );
      if (!result) return;

      setConfirming(true);
      const verified = await fetch("/api/billing/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result),
      });
      const outcome = await verified.json();
      if (!verified.ok) throw new Error(outcome.error || "We couldn't confirm the payment.");
      toast({
        title: `${outcome.payment.planName} is on`,
        description: `It lasts until ${dateTime(outcome.payment.endsAt)}.`,
      });
    } catch (error) {
      toast({
        title: "Payment not finished",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setOpening(false);
      setConfirming(false);
      await Promise.all([load(), reloadAccount(true)]);
    }
  };

  return (
    <DashboardLayout>
      {!billing ? (
        <BillingSkeleton />
      ) : (
        <div className="max-w-4xl space-y-8">
          {confirming && (
            <p role="status" className="flex items-center gap-2 rounded-lg bg-info-bg p-3 text-sm font-medium text-info">
              <Loader2 className="h-4 w-4 animate-spin" />
              Confirming your payment. Please keep this page open.
            </p>
          )}

          <CurrentPlan billing={billing} />

          {billing.canBuy && (
            <section aria-labelledby="plans-heading" className="space-y-4">
              <div>
                <h2 id="plans-heading" className="text-base font-semibold">
                  Plans
                </h2>
                <p className="text-sm text-muted-foreground">
                  Pay once for a fixed number of days. Nothing renews and you&apos;re never charged again on its own.
                </p>
              </div>
              {!billing.paymentsReady && (
                <p className="rounded-lg bg-neu-bg p-3 text-sm text-neu">
                  To upgrade, write to{" "}
                  <a href={`mailto:${CONTACT_EMAIL}?subject=Upgrade%20to%20Pro`} className="font-medium underline">
                    {CONTACT_EMAIL}
                  </a>{" "}
                  and we&apos;ll switch Pro on for you.
                </p>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                {billing.plans.map((plan) => (
                  <PlanCard
                    key={plan._id}
                    plan={plan}
                    current={plan._id === billing.current._id}
                    canPay={billing.paymentsReady}
                    onBuy={() => setBuying(plan)}
                  />
                ))}
              </div>
            </section>
          )}

          <PaymentHistory payments={billing.payments} />

          <p className="text-[13px] text-muted-foreground">
            <Link href="/terms" className="text-link hover:underline">
              Terms
            </Link>{" "}
            ·{" "}
            <Link href="/refund-policy" className="text-link hover:underline">
              Refund policy
            </Link>{" "}
            · Questions about a payment? Write to{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="text-link hover:underline">
              {CONTACT_EMAIL}
            </a>
          </p>
        </div>
      )}

      <CheckoutDialog
        plan={buying}
        open={!!buying}
        busy={opening}
        onOpenChange={(open) => !open && setBuying(null)}
        onPay={pay}
      />
    </DashboardLayout>
  );
}

function BillingSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="max-w-4xl space-y-6">
      <Skeleton className="h-40 w-full" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    </div>
  );
}

function CurrentPlan({ billing }: { billing: Billing }) {
  const { current, pass, source } = billing;

  if (pass) {
    const start = new Date(pass.startsAt).getTime();
    const end = new Date(pass.endsAt).getTime();
    const fraction = Math.min(1, Math.max(0, (Date.now() - start) / (end - start)));
    const daysLeft = Math.max(0, Math.ceil((end - Date.now()) / DAY_MS));
    return (
      <section aria-label="Your plan" className="rounded-xl border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm text-muted-foreground">Your plan</p>
            <h2 className="mt-0.5 flex items-center gap-2 text-2xl font-semibold">
              {current.name}
              <span className="rounded-full bg-ok-bg px-2 text-xs font-medium leading-5 text-ok">Active</span>
            </h2>
          </div>
          <p className="text-right">
            <span className="block text-2xl font-semibold tabular-nums">
              {daysLeft} {daysLeft === 1 ? "day" : "days"}
            </span>
            <span className="text-sm text-muted-foreground">left</span>
          </p>
        </div>

        <div className="mt-5 h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
          <div className="h-full rounded-full bg-primary" style={{ width: `${fraction * 100}%` }} />
        </div>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Started</dt>
            <dd className="font-medium">{dateTime(pass.startsAt)}</dd>
          </div>
          <div className="sm:text-right">
            <dt className="text-muted-foreground">Ends</dt>
            <dd className="font-medium">{dateTime(pass.endsAt)}</dd>
          </div>
        </dl>

        <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
          {limitLines(current.limits).map((line) => (
            <li key={line} className="flex items-center gap-1.5">
              <Check className="h-4 w-4 text-ok" />
              {line} until it ends
            </li>
          ))}
        </ul>

        <p className="mt-5 flex gap-2 rounded-lg bg-muted/60 p-3 text-sm text-muted-foreground">
          <CalendarClock className="mt-0.5 h-4 w-4 shrink-0" />
          It ends on its own on {dateOnly(pass.endsAt)}. Nothing renews and you won&apos;t be charged again. After
          that you&apos;re back on Free, with all your data, and you can buy {current.name} again.
        </p>
      </section>
    );
  }

  const note =
    source === "admin"
      ? "Admin accounts have no limits, so there is nothing to buy."
      : source === "assigned" && current.price > 0
        ? `Your ${current.name} plan was set up for you. Write to us if you'd like to change it.`
        : `Your limits start fresh on the 1st of every month.`;

  return (
    <section aria-label="Your plan" className="rounded-xl border bg-card p-5 sm:p-6">
      <p className="text-sm text-muted-foreground">Your plan</p>
      <h2 className="mt-0.5 text-2xl font-semibold">{source === "admin" ? "Admin" : current.name}</h2>
      {source !== "admin" && (
        <p className="mt-2 text-sm">{limitLines(current.limits).join(" · ")} a month</p>
      )}
      <p className="mt-2 text-sm text-muted-foreground">{note}</p>
    </section>
  );
}

function PlanCard({
  plan,
  current,
  canPay,
  onBuy,
}: {
  plan: PublicPlan;
  current: boolean;
  canPay: boolean;
  onBuy: () => void;
}) {
  const free = plan.price === 0;
  return (
    <article
      aria-label={`${plan.name} plan`}
      className={cn("flex flex-col rounded-xl border bg-card p-5", !free && "border-primary/50 shadow-sm")}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-lg font-semibold">{plan.name}</h3>
        {current && (
          <span className="rounded-full bg-info-bg px-2 text-xs font-medium leading-5 text-info">Your plan</span>
        )}
      </div>
      {plan.description && <p className="text-sm text-muted-foreground">{plan.description}</p>}

      <p className="mt-4 text-3xl font-semibold tabular-nums">
        {free ? "Free" : rupees(plan.price)}
        <span className="ml-1.5 text-sm font-normal text-muted-foreground">
          {free ? "every month" : `for ${plan.days} days`}
        </span>
      </p>
      {!free && <p className="mt-1 text-[13px] text-muted-foreground">One payment. Doesn&apos;t renew.</p>}

      <ul className="mt-4 flex-1 space-y-2 text-sm">
        {planLines(plan, free ? " a month" : "").map((line) => (
            <li key={line} className="flex items-start gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-ok" />
              {line}
            </li>
          ))}
      </ul>

      {!free && (
        <Button className="mt-5 w-full" onClick={onBuy} disabled={!canPay}>
          Get {plan.name} for {rupees(plan.price)}
        </Button>
      )}
    </article>
  );
}

function PaymentHistory({ payments }: { payments: PaymentRow[] }) {
  return (
    <section aria-labelledby="payments-heading" className="space-y-3">
      <h2 id="payments-heading" className="text-base font-semibold">
        Payments
      </h2>
      {payments.length === 0 ? (
        <p className="rounded-xl border bg-card p-5 text-sm text-muted-foreground">No payments yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Paid on</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Covers</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Payment ID</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map((payment) => (
                <TableRow key={payment._id}>
                  <TableCell className="whitespace-nowrap">{payment.paidAt ? dateOnly(payment.paidAt) : "–"}</TableCell>
                  <TableCell>{payment.planName}</TableCell>
                  <TableCell className="text-right tabular-nums">{rupees(payment.amount)}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {payment.startsAt && payment.endsAt
                      ? `${dateOnly(payment.startsAt)} – ${dateOnly(payment.endsAt)}`
                      : "–"}
                  </TableCell>
                  <TableCell>
                    <span
                      className={cn(
                        "rounded-full px-2 text-xs font-medium leading-5",
                        payment.status === "paid" ? "bg-ok-bg text-ok" : "bg-neu-bg text-neu"
                      )}
                    >
                      {payment.status === "paid" ? "Paid" : "Refunded"}
                    </span>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {payment.source === "admin" ? <span className="font-sans">Paid to us directly</span> : payment.paymentId ?? "–"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </section>
  );
}
