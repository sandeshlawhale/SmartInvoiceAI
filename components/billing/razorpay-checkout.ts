/** Opens Razorpay's checkout window. Its script is loaded the first time. */

interface RazorpayResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open: () => void;
  on: (event: "payment.failed", handler: (response: { error?: { description?: string } }) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

const SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";
let loading: Promise<void> | null = null;

function loadScript() {
  if (window.Razorpay) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      loading = null;
      reject(new Error("Could not load the payment window. Check your connection and try again."));
    };
    document.body.appendChild(script);
  });
  return loading;
}

export interface CheckoutOrder {
  keyId: string;
  orderId: string;
  amount: number;
  currency: string;
  planName: string;
  days: number;
  prefill: { name: string; email: string };
}

/**
 * Resolves with Razorpay's signed result once the payment goes through,
 * or with null when the window is closed without paying.
 */
export async function payWithRazorpay(
  order: CheckoutOrder,
  onFailed: (message: string) => void
): Promise<RazorpayResponse | null> {
  await loadScript();
  return new Promise((resolve) => {
    const checkout = new window.Razorpay!({
      key: order.keyId,
      order_id: order.orderId,
      amount: order.amount,
      currency: order.currency,
      name: "Smart Invoice AI",
      description: `${order.planName} for ${order.days} days`,
      prefill: order.prefill,
      theme: { color: "#2563eb" },
      handler: (response: RazorpayResponse) => resolve(response),
      modal: { ondismiss: () => resolve(null), confirm_close: true },
    });
    // The window stays open after a failure so another method can be tried
    checkout.on("payment.failed", (response) =>
      onFailed(response.error?.description || "The payment didn't go through.")
    );
    checkout.open();
  });
}
