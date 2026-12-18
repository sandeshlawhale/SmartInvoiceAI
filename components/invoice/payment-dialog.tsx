"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { IconAction } from "@/components/ui/icon-action";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { PAYMENT_METHODS, getPaymentState } from "@/lib/payments";
import { toCurrency } from "@/lib/currency";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Invoice, Payment } from "@/types";

interface PaymentDialogProps {
  /** The dialog is open while there is an invoice */
  invoice: Invoice | null;
  onClose: () => void;
  onSaved: (invoice: Invoice) => void;
}

/** Today in the user's own time zone, as YYYY-MM-DD. */
const today = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

/** Records money received for an invoice, and lists what was recorded before. */
export function PaymentDialog({ invoice, onClose, onSaved }: PaymentDialogProps) {
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today);
  const [method, setMethod] = useState<string>("UPI");
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState<Payment | null>(null);
  const { toast } = useToast();

  // Suggest the amount the invoice asks for
  useEffect(() => {
    if (!invoice) return;
    setAmount(String(getPaymentState(invoice).dueNow || ""));
    setDate(today());
    setMethod(toCurrency(invoice.currency) === "INR" ? "UPI" : "Bank transfer");
  }, [invoice]);

  if (!invoice) return null;

  const { received, balance, parts, current, isPaid } = getPaymentState(invoice);
  const payments = invoice.payments || [];
  const money = (value: number) => formatCurrency(value, toCurrency(invoice.currency));
  const tooMuch = Number(amount) > balance;

  const send = async (url: string, options: RequestInit, done: string) => {
    setSaving(true);
    try {
      const response = await fetch(url, options);
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Please try again.");
      toast({ title: "Success", description: done });
      onSaved(result);
      return true;
    } catch (error) {
      toast({
        title: "Payment not changed",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const saved = await send(
      `/api/invoices/${invoice._id}/payments`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: Number(amount), date, method }),
      },
      `${money(Number(amount))} recorded for ${invoice.invoiceNumber}`
    );
    if (saved) onClose();
  };

  const handleRemove = async () => {
    const payment = removing;
    setRemoving(null);
    if (!payment) return;
    await send(
      `/api/invoices/${invoice._id}/payments?paymentId=${payment._id}`,
      { method: "DELETE" },
      "Payment removed"
    );
  };

  return (
    <>
      <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent
          className="max-w-md"
          onOpenAutoFocus={(e) => {
            // Start in the form, not on the button that removes a payment
            e.preventDefault();
            const start = document.getElementById("payment-amount") || (e.currentTarget as HTMLElement);
            start.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle>{isPaid ? "Payments" : "Record payment"}</DialogTitle>
            <DialogDescription>
              {invoice.invoiceNumber}, {invoice.customerName}
            </DialogDescription>
          </DialogHeader>

          <dl className="grid grid-cols-3 gap-3 rounded-lg bg-muted px-3.5 py-3 text-[13px] tabular-nums">
            {[
              ["Total", invoice.grandTotal],
              ["Received", received],
              ["Left to pay", balance],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-semibold">{money(value as number)}</dd>
              </div>
            ))}
          </dl>

          {payments.length > 0 && (
            <ul aria-label="Recorded payments" className="divide-y border-y">
              {payments.map((payment) => (
                <li key={payment._id} className="flex items-center justify-between gap-3 py-1.5 text-[13px]">
                  <span>
                    <span className="font-medium tabular-nums">{money(payment.amount)}</span>
                    <span className="text-muted-foreground">
                      {" "}
                      on {formatDate(payment.date)}
                      {payment.method && `, ${payment.method}`}
                    </span>
                  </span>
                  <IconAction
                    icon={Trash2}
                    label={`Remove payment of ${money(payment.amount)}`}
                    danger
                    onClick={() => setRemoving(payment)}
                  />
                </li>
              ))}
            </ul>
          )}

          {isPaid ? (
            <p className="text-[13px] text-muted-foreground">
              {payments.length > 0
                ? "This invoice is paid in full."
                : "This invoice was marked as paid. To record payments one by one, change its status to Sent first."}
            </p>
          ) : (
            <form id="payment-form" onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="payment-amount">Amount received</Label>
                <Input
                  id="payment-amount"
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  step="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  aria-invalid={tooMuch}
                  aria-describedby="payment-amount-hint"
                />
                <p
                  id="payment-amount-hint"
                  className={tooMuch ? "text-xs text-bad" : "text-xs text-muted-foreground"}
                >
                  {tooMuch
                    ? `Only ${money(balance)} is left to pay.`
                    : current >= 0
                      ? `For: ${parts[current].label} (${parts[current].percent}%)`
                      : "Change it if you received less."}
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="payment-date">Date</Label>
                <Input
                  id="payment-date"
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="payment-method">Paid by</Label>
                <Select value={method} onValueChange={setMethod}>
                  <SelectTrigger id="payment-method">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_METHODS.map((name) => (
                      <SelectItem key={name} value={name}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </form>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {isPaid ? "Close" : "Cancel"}
            </Button>
            {!isPaid && (
              <Button
                type="submit"
                form="payment-form"
                disabled={saving || tooMuch || !(Number(amount) > 0)}
              >
                {saving ? "Saving..." : "Record payment"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={removing !== null}
        onClose={() => setRemoving(null)}
        onConfirm={handleRemove}
        title="Remove this payment?"
        description={`${removing ? money(removing.amount) : ""} will count as not received, and the invoice will ask for it again.`}
        confirmLabel="Remove"
      />
    </>
  );
}
