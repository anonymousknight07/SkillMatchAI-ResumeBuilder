/** Helpers to turn resume data (incl. rich-text HTML) into safe LaTeX. */

import { formatDateRange, joinParts, prettyUrl } from "../resume/format";

const SPECIALS: Record<string, string> = {
  "\\": "\\textbackslash{}",
  "{": "\\{",
  "}": "\\}",
  $: "\\$",
  "&": "\\&",
  "#": "\\#",
  "%": "\\%",
  _: "\\_",
  "~": "\\textasciitilde{}",
  "^": "\\textasciicircum{}",
};

/** Escape plain text for LaTeX (keeps surrounding whitespace). */
function escapeRaw(value: string): string {
  return value
    .replace(/[\\{}$&#%_~^]/g, (c) => SPECIALS[c])
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/–/g, "--")
    .replace(/—/g, "---")
    .replace(/\s+/g, " ");
}

/** Escape plain text for LaTeX. */
export function tex(value?: string | null): string {
  if (!value) return "";
  return escapeRaw(String(value)).trim();
}

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, "&");

/** Inline HTML (b, i, u, a) → LaTeX, everything else stripped & escaped. */
export function inlineHtml(html?: string | null): string {
  if (!html) return "";
  const tokens = String(html).split(/(<[^>]+>)/g);
  let out = "";
  const stack: string[] = [];
  for (const t of tokens) {
    if (!t) continue;
    const m = t.match(/^<\s*(\/)?\s*([a-z0-9]+)([^>]*)>$/i);
    if (!m) {
      out += escapeRaw(decode(t));
      continue;
    }
    const closing = !!m[1];
    const tag = m[2].toLowerCase();
    const open: Record<string, string> = { b: "\\textbf{", strong: "\\textbf{", i: "\\textit{", em: "\\textit{", u: "\\underline{" };
    if (tag in open) {
      if (closing) {
        if (stack.length) { out += "}"; stack.pop(); }
      } else {
        out += open[tag];
        stack.push(tag);
      }
    } else if (tag === "a") {
      if (closing) {
        if (stack.length) { out += "}"; stack.pop(); }
      } else {
        const href = m[3].match(/href\s*=\s*"([^"]*)"/i)?.[1] ?? "";
        out += `\\href{${href.replace(/[%#\\{}]/g, (c) => "\\" + c)}}{`;
        stack.push("a");
      }
    } else if (tag === "br" || tag === "p" || tag === "div") {
      out += " ";
    }
  }
  out += "}".repeat(stack.length);
  return out.replace(/\s+/g, " ").trim();
}

/** Split rich text into bullet items (list items, paragraphs or lines). */
export function htmlToItems(html?: string | null): string[] {
  if (!html) return [];
  const s = String(html);
  const lis = s.match(/<li[^>]*>[\s\S]*?<\/li>/gi);
  const parts = lis
    ? lis.map((li) => li.replace(/^<li[^>]*>|<\/li>$/gi, ""))
    : s.split(/<\/p>|<br\s*\/?>|\n|•/i);
  return parts
    .map((p) => inlineHtml(p).replace(/^[-*\s]+/, ""))
    .filter((p) => p.length > 1);
}

export const hexColor = (hex?: string, fallback = "0F6AA6") =>
  (hex ?? "").replace("#", "").match(/^[0-9a-f]{6}$/i) ? hex!.replace("#", "").toUpperCase() : fallback;

export const dates = (s?: string, e?: string) => tex(formatDateRange(s, e)).replace(" -- ", "--").replace("–", "--");

export const place = (...p: (string | undefined)[]) => tex(joinParts(p));

export function links(data: any) {
  return (data?.socialProfiles ?? [])
    .filter((p: any) => p?.url)
    .map((p: any) => {
      const url = p.url.startsWith("http") ? p.url : `https://${p.url}`;
      return { platform: p.platform as string, url: url.replace(/[%#\\{}]/g, (c: string) => "\\" + c), label: tex(prettyUrl(p.url)) };
    });
}

export const FA_ICON: Record<string, string> = {
  github: "\\faGithub",
  linkedin: "\\faLinkedin",
  twitter: "\\faTwitter",
  leetcode: "\\faCode",
  codechef: "\\faCode",
  hackerrank: "\\faHackerrank",
  portfolio: "\\faGlobe",
};
