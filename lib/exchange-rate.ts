import { isRate, type ExchangeRate } from "@/lib/currency";

// Both are free and need no key. Coinbase is updated every minute; the European
// Central Bank publishes one rate per working day and is the backup.
const SOURCES = [
  {
    name: "Coinbase",
    url: "https://api.coinbase.com/v2/exchange-rates?currency=USD",
    read: (body: any) => Number(body?.data?.rates?.INR), // eslint-disable-line @typescript-eslint/no-explicit-any
  },
  {
    name: "European Central Bank",
    url: "https://api.frankfurter.dev/v1/latest?base=USD&symbols=INR",
    read: (body: any) => Number(body?.rates?.INR), // eslint-disable-line @typescript-eslint/no-explicit-any
  },
];

const FRESH_MS = 60 * 1000;
const USABLE_MS = 24 * 60 * 60 * 1000;

let last: ExchangeRate | null = null;

/** The live number of rupees for one dollar, or null when it can't be loaded. */
export async function getExchangeRate(): Promise<ExchangeRate | null> {
  const age = last ? Date.now() - new Date(last.asOf).getTime() : Infinity;
  if (last && age < FRESH_MS) return last;

  for (const { name, url, read } of SOURCES) {
    try {
      const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(5000) });
      if (!response.ok) throw new Error(`Status ${response.status}`);
      const usdToInr = read(await response.json());
      if (!isRate(usdToInr)) throw new Error("No rate in the answer");
      last = { usdToInr, asOf: new Date().toISOString(), source: name };
      return last;
    } catch (error) {
      console.error(`Exchange rate from ${name} failed:`, error);
    }
  }
  // The last known rate, shown with its own time
  return last && age < USABLE_MS ? last : null;
}
