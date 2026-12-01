import api from "@/lib/api";
import { useCallback, useEffect, useRef, useState } from "react";

export default function useLoadMore<T extends { id: number }>(
  endpoint: string,
  params: Record<string, unknown> = {},
  perPage = 10,
) {
  const [items, setItems] = useState<T[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);        // first load / reset
  const [loadingMore, setLoadingMore] = useState(false); // "Load more" click
  const [error, setError] = useState<string | null>(null);

  const requestId = useRef(0);

  // turn params into a string so the effect only re-runs when values change,
  // not every render (an inline { status } object is a new object each time)
  const paramsKey = JSON.stringify(params);

  const load = useCallback(
    async (pageToLoad: number) => {
      const id = ++requestId.current;
      if (pageToLoad === 1) setLoading(true);
      else setLoadingMore(true);
      setError(null);

      try {
        const res = await api.get(endpoint, {
          params: { ...JSON.parse(paramsKey), page: pageToLoad, per_page: perPage },
        });
        if (id !== requestId.current) return; // stale response, ignore

        const { data, current_page, last_page, total } = res.data;

        setItems((prev) => {
          if (pageToLoad === 1) return data;
          // skip rows we already have (new rows can shift the pages)
          const seen = new Set(prev.map((i) => i.id));
          return [...prev, ...data.filter((i: T) => !seen.has(i.id))];
        });
        setPage(current_page);
        setLastPage(last_page);
        setTotal(total);
      } catch (e: any) {
        if (id === requestId.current) {
          setError(e.response?.data?.message ?? "Failed to load.");
        }
      } finally {
        if (id === requestId.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [endpoint, paramsKey, perPage],
  );

  // runs on mount AND whenever the params change -> always restarts at page 1
  useEffect(() => {
    load(1);
  }, [load]);

  const loadMore = useCallback(() => {
    if (!loading && !loadingMore && page < lastPage) load(page + 1);
  }, [load, loading, loadingMore, page, lastPage]);

  const refetch = useCallback(() => load(1), [load]);

  return {
    items,
    total,
    loading,
    loadingMore,
    error,
    hasMore: page < lastPage,
    loadMore,
    refetch,
  };
}