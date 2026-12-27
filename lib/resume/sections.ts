/** Section order and visibility, shared by templates, exports and the editor. */

export const SECTION_IDS = ["summary", "experience", "education", "skills", "custom"] as const;
export type SectionId = (typeof SECTION_IDS)[number];

export const SECTION_LABELS: Record<SectionId, string> = {
  summary: "Summary",
  experience: "Experience",
  education: "Education",
  skills: "Skills",
  custom: "Extra sections",
};

const FIELD: Record<SectionId, string> = {
  summary: "summary",
  experience: "experience",
  education: "education",
  skills: "skills",
  custom: "customSections",
};

const isSection = (v: unknown): v is SectionId => SECTION_IDS.includes(v as SectionId);

/** Saved order, with unknown ids dropped and missing sections appended. */
export function getSectionOrder(data: any): SectionId[] {
  const saved: SectionId[] = Array.from(new Set((data?.sectionOrder ?? []).filter(isSection)));
  return [...saved, ...SECTION_IDS.filter((s) => !saved.includes(s))];
}

export const getHiddenSections = (data: any): SectionId[] =>
  (data?.hiddenSections ?? []).filter(isSection);

const filled = (...v: any[]) => v.some((x) => String(x ?? "").replace(/<[^>]*>|&nbsp;/g, "").trim() !== "");

/**
 * What a reader should see: hidden sections emptied, blank entries removed.
 * The editor keeps working on the full data.
 */
export function visibleData<T = any>(data: T): T {
  if (!data) return data;
  const d: any = { ...data };
  for (const id of getHiddenSections(d)) d[FIELD[id]] = id === "summary" ? "" : [];

  const keep = (field: string, test: (x: any) => boolean) => {
    if (Array.isArray(d[field])) d[field] = d[field].filter((x: any) => x && test(x));
  };
  keep("experience", (e) => filled(e.title, e.companyName, e.workSummary));
  keep("education", (e) => filled(e.universityName, e.degree, e.major, e.description));
  keep("skills", (s) => filled(s.name));
  keep("customSections", (s) => filled(s.title) && filled(s.content));
  keep("socialProfiles", (p) => filled(p.url));
  return d;
}
