import type { Duration, IncludedEntry, IncludedItem, InvoiceItem } from "@/types";

// Dates here are calendar days, "YYYY-MM-DD", so time zones can't shift them.

const DAY_MS = 24 * 60 * 60 * 1000;
const UNITS: Duration["unit"][] = ["day", "month", "year"];

const toDay = (date: Date) => date.toISOString().slice(0, 10);

function isDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return !isNaN(date.getTime()) && toDay(date) === value;
}

/** A usable duration, or undefined for anything else. */
export function cleanDuration(duration: unknown): Duration | undefined {
  const { value, unit } = (duration || {}) as Partial<Duration>;
  const amount = Math.floor(Number(value));
  if (!(amount >= 1 && amount <= 9999) || !unit || !UNITS.includes(unit)) return undefined;
  return { value: amount, unit };
}

export function formatDuration({ value, unit }: Duration): string {
  return `${value} ${unit}${value === 1 ? "" : "s"}`;
}

/** Finds the duration in text such as "6 months maintenance". */
export function parseDuration(text: string): Duration | undefined {
  const match = text.match(/\b(\d{1,4})[\s-]*(day|month|year)s?\b/i);
  return match ? cleanDuration({ value: Number(match[1]), unit: match[2].toLowerCase() }) : undefined;
}

/** The last day of a service: 6 months from 15 Dec 2026 ends on 14 Jun 2027. */
export function serviceEndDate(startDate: string, { value, unit }: Duration): string {
  const start = new Date(startDate);
  if (unit === "day") return toDay(new Date(start.getTime() + (value - 1) * DAY_MS));

  const months = unit === "year" ? value * 12 : value;
  const day = start.getUTCDate();
  const monthEnd = new Date(
    Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + months + 1, 0)
  );
  // 31 Aug + 6 months: February has no 31st, so the service ends with the month
  if (day > monthEnd.getUTCDate()) return toDay(monthEnd);
  return toDay(new Date(monthEnd.getTime() + (day - 1 - monthEnd.getUTCDate()) * DAY_MS));
}

/** "15 Dec 2026 to 14 Jun 2027" */
export function formatPeriod(startDate: string, endDate: string): string {
  const format = (day: string) =>
    new Intl.DateTimeFormat("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(new Date(day));
  return `${format(startDate)} to ${format(endDate)}`;
}

/** Entries saved before durations were added are plain text. */
export function toIncludedItem(entry: IncludedEntry): IncludedItem {
  return typeof entry === "string" ? { name: entry } : entry;
}

/** Keeps only the usable entries of an "included items" list. */
export function cleanIncludes(includes: unknown): IncludedItem[] {
  if (!Array.isArray(includes)) return [];
  return includes.flatMap((entry) => {
    const { name, duration, startDate } = toIncludedItem(entry || "");
    if (typeof name !== "string" || !name.trim()) return [];
    const cleaned = cleanDuration(duration);
    return [
      {
        name: name.trim(),
        ...(cleaned && { duration: cleaned }),
        ...(cleaned && isDay(startDate) && { startDate }),
      },
    ];
  });
}

/** Included items as a product keeps them: the dates belong to invoices. */
export function productIncludes(includes: unknown): IncludedItem[] {
  return cleanIncludes(includes).map(({ name, duration }) => ({
    name,
    ...(duration && { duration }),
  }));
}

function resolvePeriod(entry: { duration?: unknown; startDate?: unknown }, defaultStart: string) {
  const duration = cleanDuration(entry.duration);
  if (!duration) return {};
  const startDate = isDay(entry.startDate) ? entry.startDate : defaultStart;
  if (!isDay(startDate)) return { duration };
  return { duration, startDate, endDate: serviceEndDate(startDate, duration) };
}

/**
 * Works out the dates of an invoice item and of what it includes. Without a
 * start date of its own, an item starts on the invoice date, and included
 * items start together with the item.
 */
export function resolveItemPeriods(
  item: Pick<InvoiceItem, "duration" | "startDate" | "includes">,
  invoiceDate: string
) {
  const period = resolvePeriod(item, invoiceDate);
  return {
    duration: period.duration,
    startDate: period.startDate,
    endDate: period.endDate,
    includes: cleanIncludes(item.includes).map(({ name, ...entry }) => ({
      name,
      ...resolvePeriod(entry, period.startDate || invoiceDate),
    })),
  };
}

/** Saved dates that match the default are dropped, so they keep following it. */
export function unlinkDefaultDates<T extends InvoiceItem>(item: T, invoiceDate: string): T {
  const itemStart = item.startDate || invoiceDate;
  return {
    ...item,
    startDate: item.startDate === invoiceDate ? undefined : item.startDate,
    includes: cleanIncludes(item.includes).map((entry) => ({
      ...entry,
      startDate: entry.startDate === itemStart ? undefined : entry.startDate,
    })),
  };
}
