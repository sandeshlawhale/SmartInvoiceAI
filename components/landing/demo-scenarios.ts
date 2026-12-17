/**
 * Sentences for the landing page demo, and the invoices AI Auto Fill makes of
 * them. The tax is worked out the way the app does it: CGST and SGST inside a
 * state, IGST between states.
 */

/** What a part of the sentence fills in */
export type TokenKind = "customer" | "item" | "amount" | "place";

export interface Token {
  text: string;
  kind?: TokenKind;
  /** Shown under the word, so the meaning never rests on colour alone */
  label?: string;
}

export interface DemoItem {
  name: string;
  hsn: string;
  quantity: number;
  unit: string;
  price: number;
  gst: number;
  /** Comes along with the item, like a maintenance period */
  includes?: string;
}

export interface Scenario {
  id: string;
  /** Name of the business type, on the switch */
  tab: string;
  tokens: Token[];
  invoiceNumber: string;
  seller: { name: string; initials: string; city: string; state: string; gstin: string };
  buyer: { name: string; address?: string; city: string; state: string; stateCode: string; gstin?: string };
  /** Where the GSTIN came from, when it wasn't typed */
  buyerNote?: string;
  items: DemoItem[];
  taxType: "intra" | "inter";
}

export const SCENARIOS: Scenario[] = [
  {
    id: "shop",
    tab: "Clothing shop",
    tokens: [
      { text: "2", kind: "amount", label: "qty" },
      { text: " " },
      { text: "jeans", kind: "item", label: "item" },
      { text: " at " },
      { text: "1500", kind: "amount", label: "rate" },
      { text: " each and " },
      { text: "3", kind: "amount", label: "qty" },
      { text: " " },
      { text: "cotton shirts", kind: "item", label: "item" },
      { text: " at " },
      { text: "900", kind: "amount", label: "rate" },
      { text: " for " },
      { text: "Rohan Gupta", kind: "customer", label: "customer" },
      { text: ", " },
      { text: "Civil Lines", kind: "customer", label: "address" },
      { text: ", " },
      { text: "Nagpur", kind: "place", label: "place" },
    ],
    invoiceNumber: "INV/26-27/014",
    seller: { name: "Orange City Apparel", initials: "OC", city: "Nagpur", state: "Maharashtra", gstin: "27AAFCO6614J1Z8" },
    buyer: { name: "Rohan Gupta", address: "Civil Lines", city: "Nagpur", state: "Maharashtra", stateCode: "27" },
    items: [
      { name: "Jeans", hsn: "6203", quantity: 2, unit: "pcs", price: 1500, gst: 5 },
      { name: "Cotton shirt", hsn: "6205", quantity: 3, unit: "pcs", price: 900, gst: 5 },
    ],
    taxType: "intra",
  },
  {
    id: "studio",
    tab: "Web studio",
    tokens: [
      { text: "Website", kind: "item", label: "item" },
      { text: " for " },
      { text: "65000", kind: "amount", label: "rate" },
      { text: " with " },
      { text: "6 months maintenance", kind: "item", label: "included" },
      { text: " for " },
      { text: "Harbour Cafe", kind: "customer", label: "customer" },
      { text: ", " },
      { text: "Bengaluru", kind: "place", label: "place" },
      { text: ", GSTIN " },
      { text: "29AAGCH4821K1ZB", kind: "customer", label: "GSTIN" },
    ],
    invoiceNumber: "INV/26-27/027",
    seller: { name: "Pixelwise Labs", initials: "PL", city: "Pune", state: "Maharashtra", gstin: "27AAKCP4821M1ZZ" },
    buyer: { name: "Harbour Cafe", city: "Bengaluru", state: "Karnataka", stateCode: "29", gstin: "29AAGCH4821K1ZB" },
    items: [
      {
        name: "Website",
        hsn: "998314",
        quantity: 1,
        unit: "nos",
        price: 65000,
        gst: 18,
        includes: "6 months maintenance, 17 Dec 2026 to 16 Jun 2027",
      },
    ],
    taxType: "inter",
  },
  {
    id: "photographer",
    tab: "Photographer",
    tokens: [
      { text: "4", kind: "amount", label: "qty" },
      { text: " " },
      { text: "product shoots", kind: "item", label: "item" },
      { text: " at " },
      { text: "2500", kind: "amount", label: "rate" },
      { text: " and a " },
      { text: "reel edit", kind: "item", label: "item" },
      { text: " for " },
      { text: "6000", kind: "amount", label: "rate" },
      { text: " for " },
      { text: "Kaveri Interiors", kind: "customer", label: "customer" },
      { text: ", " },
      { text: "Mysuru", kind: "place", label: "place" },
    ],
    invoiceNumber: "IM/26-27/062",
    seller: { name: "Ira Menon Photography", initials: "IM", city: "Bengaluru", state: "Karnataka", gstin: "29ABKPM3305R1Z2" },
    buyer: { name: "Kaveri Interiors", address: "Vani Vilas Road", city: "Mysuru", state: "Karnataka", stateCode: "29", gstin: "29AAJFK7781L1ZG" },
    buyerNote: "From your saved customers",
    items: [
      { name: "Product shoot", hsn: "998386", quantity: 4, unit: "nos", price: 2500, gst: 18 },
      { name: "Reel edit", hsn: "998386", quantity: 1, unit: "nos", price: 6000, gst: 18 },
    ],
    taxType: "intra",
  },
];

export function totalsOf(scenario: Scenario) {
  const subtotal = scenario.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = scenario.items.reduce((sum, item) => sum + (item.price * item.quantity * item.gst) / 100, 0);
  // All items of one invoice share a rate here
  const rate = scenario.items[0].gst;
  return { subtotal, tax, rate, total: subtotal + tax };
}

/** The sentence as plain text, for screen readers */
export const sentenceOf = (scenario: Scenario) => scenario.tokens.map((token) => token.text).join("");
