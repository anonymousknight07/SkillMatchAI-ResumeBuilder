import { headers } from "next/headers";

/** Where to go after signing in. Only pages on this site are allowed. */
export function safePath(value?: string | string[], fallback = "/dashboard"): string {
  if (typeof value !== "string" || !value) return fallback;
  const host = headers().get("host") ?? "localhost";
  try {
    const url = new URL(value, `http://${host}`);
    if (url.host !== host || !/^https?:$/.test(url.protocol)) return fallback;
    return url.pathname + url.search;
  } catch {
    return fallback;
  }
}
