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

/** "Rupees Fifty-Eight Thousand One Hundred and Five and Fifty Paise Only" */
export function amountInWords(amount: number): string {
  const totalPaise = Math.round(Math.max(0, amount) * 100);
  const rupees = Math.floor(totalPaise / 100);
  const paise = totalPaise % 100;
  const words = `${rupees === 1 ? "Rupee" : "Rupees"} ${numberInWords(rupees) || "Zero"}`;
  return paise > 0 ? `${words} and ${belowHundred(paise)} Paise Only` : `${words} Only`;
}
