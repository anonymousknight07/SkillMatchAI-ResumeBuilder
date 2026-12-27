/** Line diff with word highlights, used to compare resume versions. */

export type Op = "same" | "add" | "del";
export interface DiffPart { op: Op; text: string }
export interface DiffLine { op: Op; parts: DiffPart[] }

/** Longest-common-subsequence diff over any token list. */
export function diffTokens(a: string[], b: string[]): DiffPart[] {
  // Trim the shared start and end first; edits are usually small.
  let s = 0;
  while (s < a.length && s < b.length && a[s] === b[s]) s++;
  let e = 0;
  while (e < a.length - s && e < b.length - s && a[a.length - 1 - e] === b[b.length - 1 - e]) e++;
  const x = a.slice(s, a.length - e);
  const y = b.slice(s, b.length - e);

  const w = y.length + 1;
  const t = new Uint32Array((x.length + 1) * w);
  for (let i = x.length - 1; i >= 0; i--)
    for (let j = y.length - 1; j >= 0; j--)
      t[i * w + j] = x[i] === y[j] ? t[(i + 1) * w + j + 1] + 1 : Math.max(t[(i + 1) * w + j], t[i * w + j + 1]);

  const out: DiffPart[] = a.slice(0, s).map((text) => ({ op: "same", text }));
  let i = 0, j = 0;
  while (i < x.length || j < y.length) {
    if (i < x.length && j < y.length && x[i] === y[j]) { out.push({ op: "same", text: x[i] }); i++; j++; }
    else if (i < x.length && (j >= y.length || t[(i + 1) * w + j] >= t[i * w + j + 1])) out.push({ op: "del", text: x[i++] });
    else out.push({ op: "add", text: y[j++] });
  }
  return out.concat(a.slice(a.length - e).map((text) => ({ op: "same", text })));
}

const words = (s: string) => s.match(/\s+|[^\s]+/g) ?? [];

export function diffLines(before: string, after: string): DiffLine[] {
  const raw = diffTokens(before.split("\n"), after.split("\n"));
  const out: DiffLine[] = [];
  for (let i = 0; i < raw.length; ) {
    if (raw[i].op === "same") { out.push({ op: "same", parts: [raw[i++]] }); continue; }
    const dels: string[] = [], adds: string[] = [];
    while (i < raw.length && raw[i].op !== "same") (raw[i].op === "del" ? dels : adds).push(raw[i++].text);
    // Pair removed and added lines in order so an edited line shows only its changed words.
    for (let k = 0; k < Math.max(dels.length, adds.length); k++) {
      const d = dels[k], a = adds[k];
      if (d === undefined) { out.push({ op: "add", parts: [{ op: "add", text: a }] }); continue; }
      if (a === undefined) { out.push({ op: "del", parts: [{ op: "del", text: d }] }); continue; }
      const parts = diffTokens(words(d), words(a));
      const same = parts.filter((p) => p.op === "same").reduce((n, p) => n + p.text.trim().length, 0);
      if (same < Math.max(d.length, a.length) * 0.3) {
        out.push({ op: "del", parts: [{ op: "del", text: d }] }, { op: "add", parts: [{ op: "add", text: a }] });
      } else {
        out.push({ op: "del", parts: parts.filter((p) => p.op !== "add") }, { op: "add", parts: parts.filter((p) => p.op !== "del") });
      }
    }
  }
  return out;
}
