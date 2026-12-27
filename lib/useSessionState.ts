"use client";

import { useEffect, useState } from "react";

/**
 * useState that survives leaving the page, until the browser tab is closed.
 * Only for components that render after data has loaded in the browser.
 */
export function useSessionState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = sessionStorage.getItem(key);
      return raw === null ? initial : (JSON.parse(raw) as T);
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage full or unavailable: it still works until the page is left */
    }
  }, [key, value]);
  return [value, setValue] as const;
}
