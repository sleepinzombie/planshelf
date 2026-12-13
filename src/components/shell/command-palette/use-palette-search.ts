/**
 * @file The palette's search as someone types: it asks `/api/search` after a short pause, and a
 * newer question cancels an older one, so a slow answer never replaces a newer one.
 */

"use client";

import { useCallback, useEffect, useState } from "react";

import { MAX_QUERY_LENGTH, parseQuery } from "@/lib/catalog/search";

import type { PaletteResponse } from "./palette";

/** How long to wait after a key press before asking, in milliseconds. */
const PAUSE = 200;

/** What the palette knows about the question it last asked. */
export type Found =
  | { state: "idle" }
  | { state: "loading" }
  | { state: "failed" }
  | ({ state: "done" } & PaletteResponse);

/**
 * Asks the search route about what is typed, after a pause.
 * @param query - What is typed in the palette.
 * @returns What is known about the last question, and a way to forget it.
 * @example
 * const { found, clear } = usePaletteSearch(query);
 */
export const usePaletteSearch = (query: string): { found: Found; clear: () => void } => {
  const [found, setFound] = useState<Found>({ state: "idle" });

  useEffect(() => {
    if (parseQuery(query).length === 0) {
      return undefined;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setFound({ state: "loading" });
      fetch(`/api/search?q=${encodeURIComponent(query.slice(0, MAX_QUERY_LENGTH))}`, {
        signal: controller.signal,
        credentials: "same-origin",
      })
        .then(async (response) => {
          if (!response.ok) {
            throw new Error("search failed");
          }
          return (await response.json()) as PaletteResponse;
        })
        .then((body) => setFound({ state: "done", results: body.results, total: body.total }))
        .catch((error: unknown) => {
          if (!(error instanceof DOMException && error.name === "AbortError")) {
            setFound({ state: "failed" });
          }
        });
    }, PAUSE);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const clear = useCallback((): void => setFound({ state: "idle" }), []);
  return { found, clear };
};
