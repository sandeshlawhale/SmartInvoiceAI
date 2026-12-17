import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { PaymentProblem, activatePayment, publicPayment } from "@/lib/billing";
import { checkoutSignatureValid } from "@/lib/razorpay";
import Payment from "@/models/Payment";

export const dynamic = "force-dynamic";

/**
 * What the checkout window returns after a payment. The signature proves it
 * came from Razorpay; then the pass is turned on. The webhook does the same,
 * in case the window is closed before this runs.
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json().catch(() => ({}));
    const orderId = String(body.razorpay_order_id ?? "");
    const paymentId = String(body.razorpay_payment_id ?? "");
    const signature = String(body.razorpay_signature ?? "");
    if (!orderId || !paymentId || !signature || !checkoutSignatureValid(orderId, paymentId, signature)) {
      return NextResponse.json({ error: "This payment could not be verified." }, { status: 400 });
    }

    await connectDB();
    const mine = await Payment.exists({ razorpayOrderId: orderId, userId: session.user.id });
    if (!mine) return NextResponse.json({ error: "Purchase not found" }, { status: 404 });

    const payment = await activatePayment(orderId, paymentId);
    return NextResponse.json({ success: true, payment: publicPayment(payment) });
  } catch (error: unknown) {
    if (error instanceof PaymentProblem) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    console.error("Verify payment error:", error);
    return NextResponse.json(
      { error: "We couldn't confirm the payment yet. If money left your account, Pro turns on within a few minutes." },
      { status: 500 }
    );
  }
}
