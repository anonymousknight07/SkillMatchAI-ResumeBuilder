/** Shared, dependency-free helpers for rendering and analysing resumes. */

import { getSectionOrder, visibleData } from "./sections";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/** "2023-04-17" → "Apr 2023". Anything not ISO-like is returned unchanged. */
export function formatDate(value?: string | null): string {
  if (!value) return "";
  const m = String(value).match(/^(\d{4})-(\d{2})(?:-(\d{2}))?/);
  if (!m) return String(value);
  const month = Number(m[2]);
  return month >= 1 && month <= 12 ? `${MONTHS[month - 1]} ${m[1]}` : m[1];
}

export function formatDateRange(start?: string, end?: string): string {
  const s = formatDate(start);
  const e = end ? formatDate(end) : start ? "Present" : "";
  if (s && e) return `${s} – ${e}`;
  return s || e;
}

export function joinParts(parts: Array<string | undefined | null>, sep = ", ") {
  return parts.filter((p) => p && String(p).trim() !== "").join(sep);
}

export function stripHtml(html?: string | null): string {
  if (!html) return "";
  return String(html)
    .replace(/<\/(p|li|h\d|div|blockquote)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\n{2,}/g, "\n")
    .trim();
}

/** Display-friendly URL: "https://www.github.com/jane/" → "github.com/jane" */
export function prettyUrl(url?: string): string {
  if (!url) return "";
  return url
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/$/, "");
}

export function fullName(data: any) {
  return joinParts([data?.firstName, data?.lastName], " ");
}

/** Plain-text rendering of a resume — used for AI prompts, ATS checks and exports. */
export function resumeToPlainText(raw: any): string {
  if (!raw) return "";
  const data = visibleData(raw);
  const lines: string[] = [];

  lines.push(fullName(data));
  if (data.jobTitle) lines.push(data.jobTitle);
  lines.push(joinParts([data.email, data.phone, data.address], " | "));
  (data.socialProfiles ?? []).forEach((p: any) => p?.url && lines.push(p.url));

  const write = {
    summary: () => {
      if (data.summary) lines.push("", "SUMMARY", stripHtml(data.summary));
    },
    experience: () => {
      if (!data.experience?.length) return;
      lines.push("", "EXPERIENCE");
      data.experience.forEach((e: any) => {
        lines.push(
          joinParts([e.title, e.companyName], " — ") +
            (e.startDate ? ` (${formatDateRange(e.startDate, e.endDate)})` : "")
        );
        if (e.workSummary) lines.push(stripHtml(e.workSummary));
      });
    },
    education: () => {
      if (!data.education?.length) return;
      lines.push("", "EDUCATION");
      data.education.forEach((e: any) => {
        lines.push(
          joinParts([joinParts([e.degree, e.major], " in "), e.universityName], " — ") +
            (e.startDate ? ` (${formatDateRange(e.startDate, e.endDate)})` : "")
        );
        if (e.description) lines.push(stripHtml(e.description));
      });
    },
    skills: () => {
      if (data.skills?.length)
        lines.push("", "SKILLS", data.skills.map((s: any) => s?.name).filter(Boolean).join(", "));
    },
    custom: () => {
      (data.customSections ?? []).forEach((s: any) => {
        if (s?.title) lines.push("", s.title.toUpperCase(), stripHtml(s.content));
      });
    },
  };
  getSectionOrder(data).forEach((id) => write[id]());

  return lines.join("\n").trim();
}

/** Convert to the open JSON Resume standard (https://jsonresume.org/schema). */
export function toJsonResume(data: any) {
  return {
    $schema:
      "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json",
    basics: {
      name: fullName(data),
      label: data?.jobTitle ?? "",
      email: data?.email ?? "",
      phone: data?.phone ?? "",
      summary: data?.summary ?? "",
      location: { address: data?.address ?? "" },
      profiles: (data?.socialProfiles ?? []).map((p: any) => ({
        network: p.platform,
        url: p.url,
      })),
    },
    work: (data?.experience ?? []).map((e: any) => ({
      name: e.companyName,
      position: e.title,
      location: joinParts([e.city, e.state]),
      startDate: e.startDate,
      endDate: e.endDate,
      summary: stripHtml(e.workSummary),
    })),
    education: (data?.education ?? []).map((e: any) => ({
      institution: e.universityName,
      studyType: e.degree,
      area: e.major,
      startDate: e.startDate,
      endDate: e.endDate,
    })),
    skills: (data?.skills ?? []).map((s: any) => ({
      name: s.name,
      level: ["", "Beginner", "Elementary", "Intermediate", "Advanced", "Expert"][
        s.rating ?? 0
      ],
    })),
    meta: { generator: "SkillMatch AI", template: data?.template ?? "classic" },
  };
}

/** Map a JSON Resume document onto our internal shape. */
export function fromJsonResume(json: any) {
  const b = json?.basics ?? {};
  const [firstName, ...rest] = String(b.name ?? "").split(" ");
  const levels: Record<string, number> = {
    beginner: 1, elementary: 2, intermediate: 3, advanced: 4, expert: 5, master: 5,
  };
  const toHtmlList = (summary?: string, highlights?: string[]) => {
    const items = [
      ...(summary ? String(summary).split(/\n+/) : []),
      ...(highlights ?? []),
    ]
      .map((s) => s.replace(/^[•\-*]\s*/, "").trim())
      .filter(Boolean);
    return items.length ? `<ul>${items.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</ul>` : "";
  };

  return {
    firstName: firstName ?? "",
    lastName: rest.join(" "),
    jobTitle: b.label ?? "",
    email: b.email ?? "",
    phone: b.phone ?? "",
    address: joinParts([b.location?.address, b.location?.city, b.location?.region]),
    summary: b.summary ?? "",
    socialProfiles: (b.profiles ?? [])
      .filter((p: any) => p?.url)
      .map((p: any) => ({ platform: normalisePlatform(p.network, p.url), url: p.url })),
    experience: (json?.work ?? []).map((w: any) => ({
      title: w.position ?? "",
      companyName: w.name ?? w.company ?? "",
      city: w.location ?? "",
      state: "",
      startDate: w.startDate ?? "",
      endDate: w.endDate ?? "",
      workSummary: toHtmlList(w.summary, w.highlights),
    })),
    education: (json?.education ?? []).map((e: any) => ({
      universityName: e.institution ?? "",
      degree: e.studyType ?? "",
      major: e.area ?? "",
      startDate: e.startDate ?? "",
      endDate: e.endDate ?? "",
      description: (e.courses ?? []).join(", "),
    })),
    skills: (json?.skills ?? []).map((s: any) => ({
      name: s.name ?? "",
      rating: levels[String(s.level ?? "").toLowerCase()] ?? 3,
    })),
  };
}

export function normalisePlatform(network?: string, url?: string) {
  const s = `${network ?? ""} ${url ?? ""}`.toLowerCase();
  for (const p of ["github", "linkedin", "twitter", "leetcode", "codechef", "hackerrank"]) {
    if (s.includes(p)) return p;
  }
  if (/(^|[\s/.])x\.com/.test(s)) return "twitter";
  return "portfolio";
}

export function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
