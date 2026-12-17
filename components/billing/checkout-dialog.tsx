"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { dateTime, limitLines, listInWords, rupees } from "@/components/billing/format";
import type { PublicPlan } from "@/lib/public-plans";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The terms of a purchase in plain words, and the agreement to them, before
 * the payment window opens.
 */
export function CheckoutDialog({
  plan,
  open,
  busy,
  onOpenChange,
  onPay,
}: {
  plan: PublicPlan | null;
  open: boolean;
  busy: boolean;
  onOpenChange: (open: boolean) => void;
  onPay: () => void;
}) {
  const [agreed, setAgreed] = useState(false);

  // Each purchase is agreed to on its own
  useEffect(() => {
    if (open) setAgreed(false);
  }, [open]);

  if (!plan) return null;
  const price = rupees(plan.price);
  const endsAround = dateTime(new Date(Date.now() + plan.days * DAY_MS));

  const terms: React.ReactNode[] = [
    <>
      <strong>You pay {price} once.</strong> This is not a subscription. Nothing renews, and we never charge you
      again on our own.
    </>,
    <>
      {plan.name} starts as soon as the payment goes through and lasts <strong>{plan.days} days</strong>: if you pay
      now, until {endsAround}.
    </>,
    <>For those {plan.days} days you get {listInWords(limitLines(plan.limits, true))}. Use is counted from the moment you pay.</>,
    <>
      When the {plan.days} days are over you go back to the Free plan on your own. Your invoices, customers and
      products stay as they are.
    </>,
    <>You can&apos;t buy again or switch plans while this one is on.</>,
    <>
      <strong>No refunds once {plan.name} is on.</strong> Not sure yet? Try everything on the Free plan first. If we
      make a mistake, like charging you twice or {plan.name} not turning on, we refund it.
    </>,
  ];

  return (
    <Dialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            Get {plan.name} for {price}
          </DialogTitle>
          <DialogDescription>Please read this before you pay. It&apos;s short.</DialogDescription>
        </DialogHeader>

        <ol className="space-y-2.5 text-sm leading-relaxed">
          {terms.map((term, i) => (
            <li key={i} className="flex gap-3">
              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-semibold tabular-nums text-muted-foreground">
                {i + 1}
              </span>
              <span>{term}</span>
            </li>
          ))}
        </ol>

        <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(event) => setAgreed(event.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
          />
          <span>
            I&apos;ve read and agree to the{" "}
            <Link href="/terms" target="_blank" className="font-medium text-link hover:underline">
              Terms
            </Link>{" "}
            and the{" "}
            <Link href="/refund-policy" target="_blank" className="font-medium text-link hover:underline">
              Refund policy
            </Link>
            .
          </span>
        </label>

        <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          Paid securely through Razorpay by UPI, card or netbanking. We never see your card or UPI PIN.
        </p>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Not now
          </Button>
          <Button onClick={onPay} disabled={!agreed || busy}>
            {busy ? "Opening payment…" : `Pay ${price}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
