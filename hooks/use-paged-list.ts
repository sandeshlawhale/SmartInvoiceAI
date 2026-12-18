import { useCallback, useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import type { PagedList } from "@/types";

/**
 * One page of a list API. The search and filters go to the backend, e.g.
 * { search: "web", type: "service" }; changing them starts at page 1 again.
 */
export function usePagedList<T>(endpoint: string, filters: Record<string, string> = {}) {
  const [data, setData] = useState<PagedList<T>>();
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const filterQuery = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString();
  // A new object loads the list again, even for the same page
  const [request, setRequest] = useState({ page: 1, filterQuery });
  const page = request.filterQuery === filterQuery ? request.page : 1;

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    fetch(`${endpoint}?page=${page}${filterQuery && `&${filterQuery}`}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Failed to load the list");
        setData(await response.json());
        setLoading(false);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        console.error(`Error fetching ${endpoint}:`, error);
        toast({
          title: "Error",
          description: "Could not load the list. Please try again.",
          variant: "destructive",
        });
        setLoading(false);
      });
    return () => controller.abort();
  }, [endpoint, page, filterQuery, request, toast]);

  const setPage = useCallback(
    (page: number) => setRequest({ page, filterQuery }),
    [filterQuery]
  );
  const refresh = useCallback(() => setRequest((current) => ({ ...current })), []);

  return {
    items: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    pageSize: data?.pageSize ?? 0,
    totalPages: data?.totalPages ?? 1,
    /** Nothing to show yet */
    firstLoad: loading && !data,
    loading,
    setPage,
    refresh,
  };
}
