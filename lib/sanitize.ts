import "server-only";
import sanitizeHtml from "sanitize-html";

/**
 * Resumes are shown on public links, so rich text is cleaned on the server:
 * formatting stays, scripts, event handlers and unsafe links go.
 */
export function cleanHtml(html: unknown): string {
  if (typeof html !== "string" || !html) return "";
  // Plain text (no tags) is rendered as text, so leave it exactly as typed.
  if (!/<\/?[a-z!]/i.test(html)) return html;
  return sanitizeHtml(html, {
    allowedTags: ["p", "br", "b", "strong", "i", "em", "u", "s", "ul", "ol", "li", "a", "blockquote", "h1", "h2", "h3", "h4", "h5", "h6", "span"],
    allowedAttributes: { a: ["href", "target", "rel"], span: ["style"], "*": ["class"] },
    allowedClasses: { "*": ["ql-*"] },
    allowedStyles: { span: { color: [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s.,%]+\)$/i] } },
    allowedSchemes: ["http", "https", "mailto", "tel"],
  });
}

const RICH: Record<string, string[]> = {
  experience: ["workSummary"],
  education: ["description"],
  customSections: ["content"],
};

export function cleanItem(field: string, item: any) {
  const out = { ...item };
  for (const key of RICH[field] ?? []) if (out[key] !== undefined) out[key] = cleanHtml(out[key]);
  return out;
}

/** Cleans every user-written field that ends up in the page as HTML or a URL. */
export function cleanResume(data: any) {
  if (!data) return data;
  const out = { ...data };
  if (out.summary !== undefined) out.summary = cleanHtml(out.summary);
  if (out.profilePhoto && !/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(out.profilePhoto)) out.profilePhoto = "";
  for (const field of Object.keys(RICH)) {
    if (Array.isArray(out[field])) out[field] = out[field].map((i: any) => cleanItem(field, i));
  }
  return out;
}
