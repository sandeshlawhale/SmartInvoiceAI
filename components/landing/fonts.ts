import { Bricolage_Grotesque, IBM_Plex_Mono, Mrs_Saint_Delafield } from "next/font/google";

/** Headlines. Its ink traps come from printing, like the invoices it sells. */
export const display = Bricolage_Grotesque({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--font-display",
  display: "swap",
});

/** Figures, invoice numbers and small labels: the type of printed business forms. */
export const ledger = IBM_Plex_Mono({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  variable: "--font-ledger",
  display: "swap",
});

/** One handwritten signature at the end of the page. */
export const sign = Mrs_Saint_Delafield({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-sign",
  display: "swap",
});

export const fontVariables = `${display.variable} ${ledger.variable} ${sign.variable}`;
