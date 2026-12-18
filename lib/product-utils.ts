/** "Website" and " website " are the same product. */
export function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

/** Suggested units; any other text can be typed. */
export const UNITS = [
  "pcs", "nos", "box", "pack", "set", "kg", "g", "litre", "ml", "metre", "sq ft",
  "hour", "day", "month", "year", "project", "visit", "page",
];
