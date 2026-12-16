"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { DataSnapshot } from "firebase/database";
import { useEffect, useRef } from "react";

import { useRealtimeSubscription } from "@/hooks/use-realtime-subscription";

export interface LiveBackedQueryOptions<T> {
  /** Loads the data once through the server data layer (an `/api` endpoint). */
  load: () => Promise<T>;
  parse: (snapshot: DataSnapshot) => T;
  /** The RTDB path for live updates; `undefined` disables both sources. */
  path: string | undefined;
  queryKey: readonly unknown[];
}

/**
 * Loads data from its static endpoint and keeps an RTDB subscription to the
 * same data as a live layer on top. The live value supersedes the static one
 * as soon as it arrives, and is written into the query cache so a later mount
 * starts from the latest value seen rather than the first static load. When
 * the live layer reports an error, the static load refetches once, and then
 * as usual on focus or reconnect.
 *
 * The result is loading while neither source has data and one is still
 * loading, and reports an error only once both have settled without data.
 */
export function useLiveBackedQuery<T>({
  load,
  parse,
  path,
  queryKey,
}: LiveBackedQueryOptions<T>) {
  const queryClient = useQueryClient();
  const live = useRealtimeSubscription(path, parse);
  const loaded = useQuery({
    queryKey,
    queryFn: load,
    enabled: path !== undefined,
    // The live layer usually covers a failed load, so one retry is enough.
    retry: 1,
    // A healthy live layer keeps this cache entry current (below), so the
    // static load runs once per key; a failed one falls back to refetching.
    staleTime: live.error === undefined ? Infinity : 0,
  });

  const lastWritten = useRef<{ data: T; path: string } | undefined>(undefined);
  useEffect(() => {
    // Callers may pass a fresh key array each render, so write only when the
    // live value or its path changes. Cancel a static load still in flight so
    // its older response cannot overwrite the live value.
    if (
      path !== undefined &&
      live.data !== undefined &&
      (lastWritten.current?.data !== live.data ||
        lastWritten.current.path !== path)
    ) {
      lastWritten.current = { data: live.data, path };
      void queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData(queryKey, live.data);
    }
  }, [live.data, path, queryClient, queryKey]);

  // Lowering `staleTime` doesn't fetch by itself, so when the live layer fails
  // load the static value now: a warm cache may hold an old live value. A load
  // already in flight is reused, not restarted.
  const { refetch } = loaded;
  useEffect(() => {
    if (path !== undefined && live.error !== undefined) {
      void refetch({ cancelRefetch: false });
    }
  }, [live.error, path, refetch]);

  // A failed subscription keeps its last value, so while it reports an error
  // prefer the static value, which a refetch can bring up to date. The cache
  // already holds the last live value, so nothing older shows meanwhile.
  // Only `undefined` means "no data": `null` is a value (e.g. a missing record).
  const [preferred, fallback] =
    live.error === undefined
      ? [live.data, loaded.data]
      : [loaded.data, live.data];
  const data = preferred !== undefined ? preferred : fallback;
  const isLoading = data === undefined && (live.isLoading || loaded.isLoading);
  return {
    data,
    error:
      data === undefined && !isLoading
        ? (live.error ?? loaded.error ?? undefined)
        : undefined,
    isLoading,
  };
}
