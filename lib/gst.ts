/** GST state codes (the first two digits of a GSTIN). */
export const GST_STATES: Record<string, string> = {
  "01": "Jammu and Kashmir",
  "02": "Himachal Pradesh",
  "03": "Punjab",
  "04": "Chandigarh",
  "05": "Uttarakhand",
  "06": "Haryana",
  "07": "Delhi",
  "08": "Rajasthan",
  "09": "Uttar Pradesh",
  "10": "Bihar",
  "11": "Sikkim",
  "12": "Arunachal Pradesh",
  "13": "Nagaland",
  "14": "Manipur",
  "15": "Mizoram",
  "16": "Tripura",
  "17": "Meghalaya",
  "18": "Assam",
  "19": "West Bengal",
  "20": "Jharkhand",
  "21": "Odisha",
  "22": "Chhattisgarh",
  "23": "Madhya Pradesh",
  "24": "Gujarat",
  "26": "Dadra and Nagar Haveli and Daman and Diu",
  "27": "Maharashtra",
  "29": "Karnataka",
  "30": "Goa",
  "31": "Lakshadweep",
  "32": "Kerala",
  "33": "Tamil Nadu",
  "34": "Puducherry",
  "35": "Andaman and Nicobar Islands",
  "36": "Telangana",
  "37": "Andhra Pradesh",
  "38": "Ladakh",
  "97": "Other Territory",
};

/** States sorted by name, for dropdowns. */
export const GST_STATE_LIST = Object.entries(GST_STATES)
  .map(([code, name]) => ({ code, name }))
  .sort((a, b) => a.name.localeCompare(b.name));

// Union territories without a legislature charge UTGST instead of SGST
const UTGST_CODES = ["04", "26", "31", "35", "38"];

const ALIASES: Record<string, string> = {
  orissa: "21",
  pondicherry: "34",
  uttaranchal: "05",
  newdelhi: "07",
  nctofdelhi: "07",
  damananddiu: "26",
  dadraandnagarhaveli: "26",
};

const simplify = (text: string) => text.toLowerCase().replace(/&/g, "and").replace(/[^a-z]/g, "");

export function stateCodeFromGstin(gstin?: string): string | undefined {
  const value = (gstin || "").trim().toUpperCase();
  if (!/^\d{2}[A-Z0-9]{13}$/.test(value)) return undefined;
  const code = value.slice(0, 2);
  return GST_STATES[code] ? code : undefined;
}

export function stateCodeFromName(state?: string): string | undefined {
  const key = simplify(state || "");
  if (!key) return undefined;
  return ALIASES[key] || GST_STATE_LIST.find(({ name }) => simplify(name) === key)?.code;
}

export const localTaxName = (stateCode?: string) =>
  stateCode && UTGST_CODES.includes(stateCode) ? "UTGST" : "SGST";

/** none: seller has no GSTIN, intra: CGST + SGST, inter: IGST */
export type TaxType = "none" | "intra" | "inter";

interface Party {
  gstin?: string;
  state?: string;
}

/**
 * Decides how an invoice is taxed. A seller without a GSTIN cannot charge GST.
 * The place of supply defaults to the customer's state, and to the seller's
 * state when the customer's is unknown.
 */
export function resolveGst(
  seller: Party | null | undefined,
  buyer: Party | null | undefined,
  options: { placeOfSupply?: string; reverseCharge?: boolean } = {}
) {
  if (!seller?.gstin?.trim()) {
    return { taxType: "none" as TaxType, placeOfSupply: undefined, reverseCharge: false };
  }
  const sellerState = stateCodeFromGstin(seller.gstin) || stateCodeFromName(seller.state);
  const chosen =
    options.placeOfSupply && GST_STATES[options.placeOfSupply] ? options.placeOfSupply : undefined;
  const placeOfSupply =
    chosen || stateCodeFromGstin(buyer?.gstin) || stateCodeFromName(buyer?.state) || sellerState;

  return {
    // undefined when the seller's state is unknown, so the tax can't be decided
    taxType: sellerState
      ? ((placeOfSupply === sellerState ? "intra" : "inter") as TaxType)
      : undefined,
    placeOfSupply,
    reverseCharge: Boolean(options.reverseCharge),
  };
}

const GSTIN_CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** Checks the format, the state code and the check digit (the last character). */
export function isValidGstin(gstin: string): boolean {
  if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin)) return false;
  if (!stateCodeFromGstin(gstin)) return false;
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const product = GSTIN_CHARS.indexOf(gstin[i]) * (i % 2 === 0 ? 1 : 2);
    sum += Math.floor(product / 36) + (product % 36);
  }
  return GSTIN_CHARS[(36 - (sum % 36)) % 36] === gstin[14];
}
