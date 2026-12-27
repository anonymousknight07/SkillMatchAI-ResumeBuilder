/**
 * A Mongo-compatible ObjectId made in the browser. New list entries get their
 * final id straight away, so saving twice never creates duplicates and React
 * keys stay stable while you type.
 */
export function newId(): string {
  const time = Math.floor(Date.now() / 1000).toString(16).padStart(8, "0");
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return time + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export const isObjectId = (v: unknown): v is string =>
  typeof v === "string" && /^[0-9a-f]{24}$/i.test(v);
