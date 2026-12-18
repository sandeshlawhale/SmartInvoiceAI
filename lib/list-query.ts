import type { FilterQuery, Model } from "mongoose";
import type { PagedList } from "@/types";

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

interface ListOptions {
  /** Fields that ?search= looks in */
  search: string[];
  /** Fields that can be filtered by their exact value, e.g. ?type=service. Repeat one to allow several values. */
  filters: string[];
}

/** A whole number from the URL, at least 1. */
function toCount(value: string | null, fallback: number) {
  const count = Math.floor(Number(value));
  return count >= 1 && Number.isSafeInteger(count) ? count : fallback;
}

/**
 * The user's records for a list, newest first, with the search and filters of
 * the URL. With ?page= (and optionally ?limit=) the result is one page and the
 * totals, otherwise all records.
 */
export async function findList<T>(
  model: Model<T>,
  userId: string,
  params: URLSearchParams,
  { search, filters }: ListOptions
): Promise<T[] | PagedList<T>> {
  const conditions: Record<string, unknown>[] = [{ userId }];

  const term = params.get("search")?.trim();
  if (term) {
    // Typed text, not a pattern: "+91" or "(" must not break the search
    const $regex = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    conditions.push({ $or: search.map((field) => ({ [field]: { $regex, $options: "i" } })) });
  }

  for (const field of filters) {
    const values: (string | null)[] = params.getAll(field).filter(Boolean);
    if (!values.length) continue;
    // Older records may lack a field that has a default
    if (values.includes(model.schema.path(field)?.options.default)) values.push(null);
    conditions.push({ [field]: { $in: values } });
  }

  const query = { $and: conditions } as FilterQuery<T>;
  // The id keeps the order the same on every page when dates are equal
  const find = () => model.find(query).sort({ createdAt: -1, _id: -1 });

  if (!params.has("page")) return find();

  const pageSize = Math.min(toCount(params.get("limit"), DEFAULT_PAGE_SIZE), MAX_PAGE_SIZE);
  const total = await model.countDocuments(query);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  // Deleting the last record of the last page leads to the page before it
  const page = Math.min(toCount(params.get("page"), 1), totalPages);
  const items = await find()
    .skip((page - 1) * pageSize)
    .limit(pageSize);

  return { items, total, page, pageSize, totalPages };
}
