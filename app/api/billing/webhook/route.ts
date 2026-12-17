import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { PaymentProblem, activatePayment, markFailed, markRefunded } from "@/lib/billing";
import { webhookConfigured, webhookSignatureValid } from "@/lib/razorpay";

export const dynamic = "force-dynamic";

interface WebhookPayment {
  id: string;
  order_id?: string;
  amount: number;
  amount_refunded?: number;
}

/**
 * Razorpay's webhook. Set it in the Razorpay dashboard to
 * https://<your site>/api/billing/webhook with the events order.paid,
 * payment.captured, payment.failed and refund.processed.
 * Razorpay may send an event more than once; each step is safe to repeat.
 */
export async function POST(request: NextRequest) {
  if (!webhookConfigured()) return NextResponse.json({ error: "Webhook not set up" }, { status: 503 });

  // The signature is over the exact bytes sent, so read the body as text first
  const raw = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";
  if (!signature || !webhookSignatureValid(raw, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    const event = JSON.parse(raw);
    const payment: WebhookPayment | undefined = event?.payload?.payment?.entity;
    await connectDB();

    switch (event?.event) {
      case "order.paid":
      case "payment.captured":
        if (payment?.order_id) await activatePayment(payment.order_id, payment.id);
        break;
      case "payment.failed":
        if (payment?.order_id) await markFailed(payment.order_id);
        break;
      case "refund.processed": {
        // Only a full refund ends the pass
        const refunded = payment && payment.amount_refunded !== undefined && payment.amount_refunded >= payment.amount;
        if (refunded) await markRefunded(payment.id);
        break;
      }
    }
    return NextResponse.json({ ok: true });
  } catch (error: unknown) {
    // Not ours, or not something a retry would fix: accept it so Razorpay stops sending it
    if (error instanceof PaymentProblem) {
      console.warn("Webhook ignored:", error.message);
      return NextResponse.json({ ok: true });
    }
    console.error("Webhook error:", error);
    // Razorpay retries failed deliveries
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
