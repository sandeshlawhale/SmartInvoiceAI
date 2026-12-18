/** India has no daylight saving, so a fixed offset is exact. */
const INDIA_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** Start of a calendar month in India: 0 is this month, 1 the one before, -1 the next. */
export function indiaMonthStart(monthsAgo = 0, now = new Date()) {
  const india = new Date(now.getTime() + INDIA_OFFSET_MS);
  return new Date(
    Date.UTC(india.getUTCFullYear(), india.getUTCMonth() - monthsAgo, 1) - INDIA_OFFSET_MS
  );
}

/** "2026-12": the Indian calendar month a moment falls in. */
export function indiaMonthKey(date = new Date()) {
  const india = new Date(date.getTime() + INDIA_OFFSET_MS);
  return `${india.getUTCFullYear()}-${String(india.getUTCMonth() + 1).padStart(2, "0")}`;
}
