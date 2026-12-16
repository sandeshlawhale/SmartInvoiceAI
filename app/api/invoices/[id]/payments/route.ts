import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Invoice, { type IInvoice } from "@/models/Invoice";
import { toCurrency } from "@/lib/currency";
import { formatCurrency } from "@/lib/utils";
import { PAYMENT_METHODS, getPaymentState, statusFromPayments } from "@/lib/payments";
import type { Payment } from "@/types";

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Saves the payments only if nobody changed the invoice in the meantime. */
async function savePayments(invoice: IInvoice, payments: Payment[]) {
  // Worked out from the payments alone; "sent" and "draft" become "partial" or "paid"
  const base = invoice.status === "draft" ? "draft" : "sent";
  const saved = await Invoice.findOneAndUpdate(
    { _id: invoice._id, userId: invoice.userId, updatedAt: invoice.updatedAt },
    { $set: { payments, status: statusFromPayments(base, invoice.grandTotal, payments) } },
    { new: true, runValidators: true }
  );
  return saved
    ? NextResponse.json(saved)
    : fail("This invoice was just changed. Reload the page and try again.", 409);
}

async function findInvoice(id: string) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return fail("Unauthorized", 401);
  await connectDB();
  const invoice = await Invoice.findOne({ _id: id, userId: session.user.id });
  if (!invoice) return fail("Invoice not found", 404);
  if (invoice.status === "cancelled") return fail("This invoice is cancelled");
  return invoice;
}

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const invoice = await findInvoice(params.id);
    if (invoice instanceof NextResponse) return invoice;

    const body = await request.json();
    const amount = Math.round((Number(body.amount) || 0) * 100) / 100;
    if (!(amount > 0)) return fail("Enter the amount you received");
    const { balance } = getPaymentState(invoice);
    if (balance === 0) return fail("This invoice is already paid in full");
    if (amount > balance) return fail(`Only ${formatCurrency(balance, toCurrency(invoice.currency))} is left to pay on this invoice`);

    const date = new Date(body.date);
    if (!body.date || isNaN(date.getTime())) return fail("Enter the date of the payment");
    const method = body.method || undefined;
    if (method && !PAYMENT_METHODS.includes(method)) return fail("Choose a payment method");

    return await savePayments(invoice, [...invoice.payments, { amount, date, method }]);
  } catch (error: unknown) {
    console.error("Record payment error:", error);
    return fail("The payment could not be saved", 500);
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const invoice = await findInvoice(params.id);
    if (invoice instanceof NextResponse) return invoice;

    const paymentId = new URL(request.url).searchParams.get("paymentId");
    const left = invoice.payments.filter((payment) => String(payment._id) !== paymentId);
    if (left.length === invoice.payments.length) return fail("Payment not found", 404);

    return await savePayments(invoice, left);
  } catch (error: unknown) {
    console.error("Remove payment error:", error);
    return fail("The payment could not be removed", 500);
  }
}
