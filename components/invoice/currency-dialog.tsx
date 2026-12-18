"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import {
  CURRENCY_LABELS,
  convertAmount,
  convertItems,
  loadExchangeRate,
  rateText,
  toCurrency,
  type ExchangeRate,
} from "@/lib/currency";
import { calculateInvoiceTotals } from "@/lib/invoice-totals";
import { formatCurrency } from "@/lib/utils";
import type { Invoice } from "@/types";

interface CurrencyDialogProps {
  /** The dialog is open while there is an invoice */
  invoice: Invoice | null;
  onClose: () => void;
  onSaved: (invoice: Invoice) => void;
}

/** Converts a saved invoice to the other currency at the live rate. */
export function CurrencyDialog({ invoice, onClose, onSaved }: CurrencyDialogProps) {
  const [rate, setRate] = useState<ExchangeRate | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const hasPayments = Boolean(invoice?.payments?.length);

  useEffect(() => {
    if (!invoice || hasPayments) return;
    let outdated = false;
    setRate(null);
    setError("");
    loadExchangeRate()
      .then((loaded) => !outdated && setRate(loaded))
      .catch((reason: Error) => !outdated && setError(reason.message));
    return () => {
      outdated = true;
    };
  }, [invoice, hasPayments]);

  if (!invoice) return null;

  const from = toCurrency(invoice.currency);
  const to = from === "INR" ? "USD" : "INR";
  const converted = rate && {
    items: convertItems(invoice.items, from, to, rate.usdToInr),
    discountValue:
      invoice.discountType === "flat"
        ? convertAmount(invoice.discountValue || 0, from, to, rate.usdToInr)
        : invoice.discountValue,
  };
  const newTotal =
    converted &&
    calculateInvoiceTotals(converted.items, invoice.discountType, converted.discountValue, invoice)
      .grandTotal;

  const handleSave = async () => {
    if (!converted || !rate) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/invoices/${invoice._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...converted, currency: to, exchangeRate: rate.usdToInr }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Please try again.");
      toast({
        title: "Success",
        description: `${invoice.invoiceNumber} is now ${formatCurrency(result.grandTotal, to)}`,
      });
      onSaved(result);
      onClose();
    } catch (reason) {
      toast({
        title: "Currency not changed",
        description: reason instanceof Error ? reason.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Change to {CURRENCY_LABELS[to]}</DialogTitle>
          <DialogDescription>
            {invoice.invoiceNumber}, {invoice.customerName}
          </DialogDescription>
        </DialogHeader>
        {hasPayments ? (
          <p className="text-sm">
            Payments are already recorded in {CURRENCY_LABELS[from]}. Remove them first if you want to
            change the currency.
          </p>
        ) : (
          <div className="space-y-3">
            <dl className="grid grid-cols-2 gap-4 rounded-lg bg-muted px-4 py-3 text-sm tabular-nums">
              <div>
                <dt className="text-muted-foreground">Total now</dt>
                <dd className="font-semibold">{formatCurrency(invoice.grandTotal, from)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">New total</dt>
                <dd className="font-semibold">
                  {newTotal === null ? "..." : formatCurrency(newTotal, to)}
                </dd>
              </div>
            </dl>
            <p
              role={error ? "alert" : "status"}
              className={`text-[13px] ${error ? "text-bad" : "text-muted-foreground"}`}
            >
              {error ||
                (rate
                  ? `${rateText(rate)}. Every price on the invoice is converted.`
                  : "Loading the live rate...")}
            </p>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {hasPayments ? "Close" : "Cancel"}
          </Button>
          {!hasPayments && (
            <Button onClick={handleSave} disabled={!converted || saving}>
              {saving ? "Converting..." : "Convert invoice"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
