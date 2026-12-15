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
