/** "Website" and " website " are the same product. */
export function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

/** Keeps only non-empty text entries of an "included items" list. */
export function cleanIncludes(includes: unknown): string[] {
  if (!Array.isArray(includes)) return [];
  return includes
    .filter((entry): entry is string => typeof entry === "string")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

/** Suggested units; any other text can be typed. */
export const UNITS = [
  "pcs", "nos", "box", "pack", "set", "kg", "g", "litre", "ml", "metre", "sq ft",
  "hour", "day", "month", "year", "project", "visit", "page",
];
