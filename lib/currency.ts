/** The currencies an invoice can be in. The first one is the default. */
export const CURRENCIES = ["INR", "USD"] as const;
export type Currency = (typeof CURRENCIES)[number];

export const DEFAULT_CURRENCY: Currency = "INR";

export const CURRENCY_LABELS: Record<Currency, string> = {
  INR: "₹ Rupees (INR)",
  USD: "$ Dollars (USD)",
};

/** Everything saved before currencies were added is in rupees. */
export const toCurrency = (value: unknown): Currency =>
  CURRENCIES.includes(value as Currency) ? (value as Currency) : DEFAULT_CURRENCY;

/** What /api/exchange-rate returns. The rate is the number of rupees for one dollar. */
export interface ExchangeRate {
  usdToInr: number;
  asOf: string;
  source: string;
}

export const isRate = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value > 0;

const round = (value: number, digits: number) =>
  Number((Math.round(Number(`${value}e${digits}`)) + `e-${digits}`));

function exchange(amount: number, from: Currency, to: Currency, usdToInr: number): number {
  if (from === to) return amount;
  return to === "USD" ? amount / usdToInr : amount * usdToInr;
}

/**
 * Converts the price of one unit. Cents are enough for most prices; small ones
 * keep four decimals, because the rounding is multiplied by the quantity.
 */
export function convertPrice(amount: number, from: Currency, to: Currency, usdToInr: number): number {
  if (from === to) return amount;
  const exact = exchange(amount, from, to, usdToInr);
  const inCents = round(exact, 2);
  return Math.abs(inCents - exact) <= exact * 0.0005 ? inCents : round(exact, 4);
}

interface Priced {
  price: number;
  /** The price before the last conversion, so that switching back gives the same amount */
  priceBefore?: { currency: Currency; price: number; converted: number };
}

/** Converts item prices. Switching straight back restores the prices as they were typed. */
export function convertItems<T extends Priced>(
  items: T[],
  from: Currency,
  to: Currency,
  usdToInr: number
): T[] {
  return items.map((item) => {
    const before = item.priceBefore;
    const price =
      before?.currency === to && before.converted === item.price
        ? before.price
        : convertPrice(item.price, from, to, usdToInr);
    return { ...item, price, priceBefore: { currency: from, price: item.price, converted: price } };
  });
}

export const convertAmount = (amount: number, from: Currency, to: Currency, usdToInr: number) =>
  from === to ? amount : round(exchange(amount, from, to, usdToInr), 2);

/** For the browser: the live rate, or an error to show to the user. */
export async function loadExchangeRate(): Promise<ExchangeRate> {
  const response = await fetch("/api/exchange-rate", { cache: "no-store" }).catch(() => null);
  if (!response?.ok) {
    throw new Error("The live exchange rate could not be loaded. Check the connection and try again.");
  }
  return response.json();
}

/** "Live rate: $1 = ₹91.97 (Coinbase, 1:11 pm)" */
export const rateText = ({ usdToInr, asOf, source }: ExchangeRate) =>
  `Live rate: $1 = ₹${usdToInr.toFixed(2)} (${source}, ${new Date(asOf).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  })})`;
