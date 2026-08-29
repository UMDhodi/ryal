import { useCallback, useEffect, useState } from "react";
import {
  saveSearchToFirebase,
  listSearchesFromFirebase,
  savePnrHistoryToFirebase,
  getCurrentUserId,
  auth,
} from "@/lib/firebase";

export type RecentSearch = {
  from: string;
  to: string;
  date: string;
  cls: string;
  quota: string;
  at: number;
};

export type PnrHistoryItem = {
  pnr: string;
  train: string;
  at: number;
};

export const STORAGE_KEYS = {
  recentSearches: "railsetu:recent-searches",
  savedStations: "railsetu:saved-stations",
  pnrHistory: "railsetu:pnr-history",
} as const;

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Hydration-safe local list. Starts empty on the server and the first client
 * render, then fills in after mount so SSR markup always matches.
 */
export function useLocalList<T>(key: string, limit = 8) {
  const [items, setItems] = useState<T[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setItems(read<T[]>(key, []));
    setReady(true);
  }, [key]);

  const persist = useCallback(
    (next: T[]) => {
      setItems(next);
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* storage unavailable — feature degrades quietly */
      }
    },
    [key],
  );

  const add = useCallback(
    (item: T, isSame: (a: T, b: T) => boolean) => {
      const next = [item, ...read<T[]>(key, []).filter((x) => !isSame(x, item))].slice(0, limit);
      persist(next);

      // Cloud sync for specific types
      if (key === STORAGE_KEYS.recentSearches) {
        saveSearchToFirebase(item as unknown as RecentSearch).catch(() => {});
      } else if (key === STORAGE_KEYS.pnrHistory) {
        savePnrHistoryToFirebase(item as unknown as PnrHistoryItem).catch(() => {});
      }
    },
    [key, limit, persist],
  );

  const remove = useCallback(
    (match: (item: T) => boolean) => {
      persist(read<T[]>(key, []).filter((x) => !match(x)));
    },
    [key, persist],
  );

  const clear = useCallback(() => persist([]), [persist]);

  /** Replace the whole list (used for in-place edits). */
  const setAll = useCallback((next: T[]) => persist(next.slice(0, limit)), [limit, persist]);

  return { items, ready, add, remove, clear, setAll };
}

export function useSavedStations() {
  const { items, ready, add, remove } = useLocalList<string>(STORAGE_KEYS.savedStations, 12);
  const toggle = useCallback(
    (code: string) => {
      if (items.includes(code)) remove((c) => c === code);
      else add(code, (a, b) => a === b);
    },
    [items, add, remove],
  );
  return { saved: items, ready, toggle, isSaved: (code: string) => items.includes(code) };
}
