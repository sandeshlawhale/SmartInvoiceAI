import crypto from "crypto";

/**
 * Razorpay, called over its REST API. Two secrets are involved and they are
 * not interchangeable: the key secret signs checkout results, the webhook
 * secret (set on the webhook in the Razorpay dashboard) signs webhooks.
 */
const API = "https://api.razorpay.com/v1";

function keys() {
  return {
    keyId: process.env.RAZORPAY_KEY_ID || "",
    keySecret: process.env.RAZORPAY_KEY_SECRET || "",
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || "",
  };
}

export function razorpayConfigured() {
  const { keyId, keySecret } = keys();
  return Boolean(keyId && keySecret);
}

/** The public key, for the checkout window in the browser */
export function razorpayKeyId() {
  return keys().keyId;
}

async function call<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const { keyId, keySecret } = keys();
  const response = await fetch(`${API}${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
      "Content-Type": "application/json",
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const reason = data?.error?.description || response.statusText;
    throw new Error(`Razorpay ${init.method ?? "GET"} ${path} failed: ${reason}`);
  }
  return data as T;
}

export interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  status: string;
}

export interface RazorpayPayment {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  /** created, authorized, captured, refunded or failed */
  status: string;
}

export function createOrder(order: { amount: number; receipt: string; notes: Record<string, string> }) {
  return call<RazorpayOrder>("/orders", { method: "POST", body: { ...order, currency: "INR" } });
}

export function fetchPayment(paymentId: string) {
  return call<RazorpayPayment>(`/payments/${encodeURIComponent(paymentId)}`);
}

/** Takes the money for a payment that was only authorized (when automatic capture is off) */
export function capturePayment(paymentId: string, amount: number) {
  return call<RazorpayPayment>(`/payments/${encodeURIComponent(paymentId)}/capture`, {
    method: "POST",
    body: { amount, currency: "INR" },
  });
}

function sameSignature(expected: string, received: string) {
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(received, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** What the checkout window returns: HMAC-SHA256 of "order_id|payment_id" with the key secret. */
export function checkoutSignatureValid(orderId: string, paymentId: string, signature: string) {
  const expected = crypto
    .createHmac("sha256", keys().keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  return sameSignature(expected, signature);
}

export function webhookConfigured() {
  return Boolean(keys().webhookSecret);
}

/** A webhook's X-Razorpay-Signature: HMAC-SHA256 of the raw body with the webhook secret. */
export function webhookSignatureValid(rawBody: string, signature: string) {
  const expected = crypto.createHmac("sha256", keys().webhookSecret).update(rawBody).digest("hex");
  return sameSignature(expected, signature);
}
