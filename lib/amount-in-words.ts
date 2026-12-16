import type { Currency } from "@/lib/currency";

const ONES = [
  "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
  "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen",
  "Nineteen",
];
const TENS = [
  "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety",
];

const belowHundred = (n: number) =>
  n < 20 ? ONES[n] : [TENS[Math.floor(n / 10)], ONES[n % 10]].filter(Boolean).join("-");

/** A whole number in the Indian system: crore, lakh, thousand, hundred. */
function numberInWords(n: number): string {
  const parts: string[] = [];
  const crore = Math.floor(n / 1e7);
  if (crore > 0) parts.push(`${numberInWords(crore)} Crore`);
  for (const [size, name] of [[1e5, "Lakh"], [1e3, "Thousand"]] as const) {
    const count = Math.floor(n / size) % 100;
    if (count > 0) parts.push(`${belowHundred(count)} ${name}`);
  }
  const hundreds = Math.floor(n / 100) % 10;
  if (hundreds > 0) parts.push(`${ONES[hundreds]} Hundred`);
  const rest = n % 100;
  if (rest > 0) parts.push(`${parts.length > 0 ? "and " : ""}${belowHundred(rest)}`);
  return parts.join(" ");
}

/** A whole number with millions and billions, as used for dollars. */
function numberInWesternWords(n: number): string {
  const parts: string[] = [];
  for (const [size, name] of [[1e9, "Billion"], [1e6, "Million"], [1e3, "Thousand"]] as const) {
    const count = Math.floor(n / size) % 1000;
    if (count > 0) parts.push(`${numberInWords(count)} ${name}`);
  }
  const rest = n % 1000;
  if (rest > 0) parts.push(`${parts.length > 0 && rest < 100 ? "and " : ""}${numberInWords(rest)}`);
  return parts.join(" ");
}

const NAMES = {
  INR: { one: "Rupee", many: "Rupees", cents: "Paise", words: numberInWords },
  USD: { one: "US Dollar", many: "US Dollars", cents: "Cents", words: numberInWesternWords },
};

/** "Rupees Fifty-Eight Thousand One Hundred and Five and Fifty Paise Only" */
export function amountInWords(amount: number, currency: Currency = "INR"): string {
  const { one, many, cents, words: inWords } = NAMES[currency];
  const totalPaise = Math.round(Math.max(0, amount) * 100);
  const whole = Math.floor(totalPaise / 100);
  const paise = totalPaise % 100;
  const words = `${whole === 1 ? one : many} ${inWords(whole) || "Zero"}`;
  return paise > 0 ? `${words} and ${belowHundred(paise)} ${cents} Only` : `${words} Only`;
}
