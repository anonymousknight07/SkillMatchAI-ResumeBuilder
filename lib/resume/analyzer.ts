/**
 * Offline resume intelligence — runs entirely in the browser, no AI calls.
 *
 *  - analyzeKeywords(): ATS-style keyword coverage of a job description
 *  - checkResumeHealth(): a "linter" for resumes with an overall score
 */

import { resumeToPlainText, stripHtml } from "./format";
import { visibleData } from "./sections";

/* ------------------------------------------------------------------------ */
/* Keyword matching                                                          */
/* ------------------------------------------------------------------------ */

const STOPWORDS = new Set(
  (
    "a about above across after again against all also am an and any are as at be because been before being " +
    "below between both but by can could did do does doing down during each etc few for from further had has " +
    "have having he her here hers him his how i if in into is it its itself just like may me more most must my " +
    "no nor not now of off on once only or other our ours out over own per same she should so some such than " +
    "that the their them then there these they this those through to too under until up upon us very via was " +
    "we were what when where which while who whom why will with within without would you your yours " +
    // job-ad boilerplate
    "ability able applicant applicants apply benefits candidate candidates company competitive culture day " +
    "description desired environment equal excellent experience experienced familiarity following good great " +
    "help ideal including individual job join knowledge looking employer employment opportunity plus position " +
    "preferred qualifications related required requirements responsibilities role salary skills strong team " +
    "understanding work working year years well using use new based across world best make etc. e.g. i.e. " +
    "who'll you'll we're you're it's we'll looking seeking ensure across within along " +
    "end ends essential feature features develop developing build building collaborate own owning " +
    "improve improving need needs run runs running join please must-have nice wanted hiring "
    + "senior junior mid level lead etc fast-paced passion passionate hands-on high quality ideally"
  ).split(/\s+/)
);

/** Multi-word / punctuated terms worth matching as a single keyword. */
const KNOWN_PHRASES = [
  "machine learning", "deep learning", "data science", "data analysis", "data engineering",
  "project management", "product management", "stakeholder management", "customer success",
  "continuous integration", "ci/cd", "unit testing", "test automation", "system design",
  "rest api", "restful api", "graphql", "micro services", "microservices", "distributed systems",
  "cloud computing", "google cloud", "amazon web services", "node.js", "next.js", "react native",
  "vue.js", "c++", "c#", ".net", "ruby on rails", "spring boot", "power bi", "tableau",
  "natural language processing", "computer vision", "large language models", "prompt engineering",
  "full stack", "full-stack", "front end", "back end", "agile", "scrum", "kanban", "user research", "user experience", "design systems", "ux design", "ui design", "a/b testing",
  "search engine optimization", "content marketing", "digital marketing", "social media",
  "financial modeling", "business intelligence", "supply chain", "cross-functional",
  "problem solving", "communication skills", "attention to detail", "time management",
];

const tokenize = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9+#./\- ]+/g, " ")
    .split(/\s+/)
    .map((t) => t.replace(/^[.\-/]+|[.\-/]+$/g, ""))
    .filter((t) => t.length > 1 && !STOPWORDS.has(t) && !/^\d+$/.test(t));

export interface KeywordResult {
  keyword: string;
  /** The term as the job post writes it, e.g. "GraphQL". */
  label: string;
  weight: number;
  found: boolean;
}

export interface KeywordAnalysis {
  score: number;
  matched: KeywordResult[];
  missing: KeywordResult[];
}

export function extractKeywords(jobDescription: string, limit = 30) {
  const lower = jobDescription.toLowerCase();
  const counts = new Map<string, number>();

  for (const phrase of KNOWN_PHRASES) {
    const n = lower.split(phrase).length - 1;
    if (n > 0) counts.set(phrase, n * 2.5);
  }

  const tokens = tokenize(jobDescription);
  tokens.forEach((t, i) => {
    counts.set(t, (counts.get(t) ?? 0) + 1);
    // Bigrams appearing more than once usually carry meaning ("design systems").
    const next = tokens[i + 1];
    if (next) {
      const bigram = `${t} ${next}`;
      counts.set(bigram, (counts.get(bigram) ?? 0) + 0.6);
    }
  });

  // Capitalised words in the original text (React, Kubernetes, Salesforce...) get a boost.
  const proper = jobDescription.match(/\b[A-Z][A-Za-z0-9+#.]{1,}\b/g) ?? [];
  proper.forEach((p) => {
    const k = p.toLowerCase();
    if (counts.has(k)) counts.set(k, counts.get(k)! + 0.75);
  });

  // Single words that are only part of a detected known phrase ("learning" in
  // "machine learning") are dropped so they don't double-count.
  const phraseWords = new Set(
    KNOWN_PHRASES.filter((p) => p.includes(" ") && counts.has(p))
      .flatMap((p) => p.split(" "))
      .flatMap((w) => [w, w.replace(/s$/, "")])
  );

  // Merge simple plurals into their singular form ("apis" → "api").
  for (const [k, v] of Array.from(counts.entries())) {
    if (k.length > 3 && k.endsWith("s") && !k.includes(" ")) {
      const singular = k.slice(0, -1);
      const safeSuffix = !/(ss|us|is|es)$/.test(k);
      if (counts.has(singular) || (safeSuffix && /^[a-z]+$/.test(singular))) {
        counts.set(singular, (counts.get(singular) ?? 0) + v);
        counts.delete(k);
      }
    }
  }

  return Array.from(counts.entries())
    .filter(([k, v]) => (k.includes(" ") ? v >= 1.2 : v >= 1))
    .filter(([k]) => k.includes(" ") || !phraseWords.has(k))
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([keyword, weight]) => ({ keyword, weight }));
}

/** `company` is left out of the terms: the employer's own name says nothing about fit. */
export function analyzeKeywords(resume: any, jobDescription: string, company = ""): KeywordAnalysis {
  const resumeText = " " + resumeToPlainText(resume).toLowerCase().replace(/\s+/g, " ") + " ";
  const employer = new Set(tokenize(company));
  const keywords = extractKeywords(jobDescription).filter(
    ({ keyword }) => !employer.size || !keyword.split(" ").every((w) => employer.has(w))
  );

  const results: KeywordResult[] = keywords.map(({ keyword, weight }) => {
    const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // "design systems" in the post also matches "design system" in the resume.
    const stem = /[a-z]{3,}s$/.test(keyword) && !/(ss|us|is)$/.test(keyword) ? escaped.slice(0, -1) : escaped;
    const re = new RegExp(`(^|[^a-z0-9])${stem}(s|es|ed|ing|d)?([^a-z0-9]|$)`, "i");
    const label = jobDescription.match(new RegExp(`(?<![A-Za-z0-9])${escaped}s?(?![A-Za-z0-9])`, "i"))?.[0] ?? keyword;
    return { keyword, label, weight, found: re.test(resumeText) };
  });

  const total = results.reduce((s, r) => s + r.weight, 0) || 1;
  const hit = results.filter((r) => r.found).reduce((s, r) => s + r.weight, 0);

  return {
    score: Math.round((hit / total) * 100),
    matched: results.filter((r) => r.found),
    missing: results.filter((r) => !r.found),
  };
}

/* ------------------------------------------------------------------------ */
/* Resume health / linting                                                   */
/* ------------------------------------------------------------------------ */

const ACTION_VERBS = new Set(
  (
    "accelerated achieved architected automated boosted built championed coached collaborated compiled " +
    "conceived consolidated created cut delivered deployed designed developed directed drove eliminated " +
    "engineered enhanced established executed expanded facilitated founded generated grew guided headed " +
    "implemented improved increased initiated innovated integrated introduced launched led managed mentored " +
    "migrated modernized negotiated optimized orchestrated organized overhauled pioneered planned produced " +
    "published raised redesigned reduced refactored resolved revamped saved scaled secured shipped simplified " +
    "spearheaded streamlined strengthened supervised trained transformed tripled doubled won wrote analyzed " +
    "authored coordinated customized debugged discovered evaluated identified maintained modeled monitored " +
    "presented programmed prototyped researched restructured standardized tested upgraded"
  ).split(/\s+/)
);

const WEAK_PHRASES = [
  "responsible for", "duties included", "worked on", "helped with", "helped to", "involved in",
  "tasked with", "in charge of", "assisted with", "participated in",
];

const BUZZWORDS = [
  "hard worker", "team player", "go-getter", "synergy", "detail-oriented", "results-driven",
  "think outside the box", "self-starter", "dynamic", "passionate", "rockstar", "ninja", "guru",
];

export type CheckLevel = "pass" | "warn" | "fail";

export interface HealthCheck {
  id: string;
  label: string;
  level: CheckLevel;
  detail: string;
  section: string;
  /** Editor section where this can be fixed. */
  step: EditorStep;
}

/** Ids of the editor's sections, as used in `/edit?step=`. */
export type EditorStep = "personal" | "summary" | "experience" | "education" | "skills" | "custom" | "links";

const STEP_OF: Record<string, EditorStep> = {
  Personal: "personal",
  Summary: "summary",
  Experience: "experience",
  Education: "education",
  Skills: "skills",
  Links: "links",
  Overall: "experience",
};

export interface HealthReport {
  score: number;
  grade: string;
  checks: HealthCheck[];
  stats: {
    words: number;
    bullets: number;
    quantified: number;
    actionVerbs: number;
  };
}

const bulletsOf = (html?: string) => {
  const text = stripHtml(html);
  return text
    .split(/\n|•/)
    .map((l) => l.trim())
    .filter((l) => l.split(/\s+/).length >= 3);
};

export function checkResumeHealth(raw: any): HealthReport {
  const data = visibleData(raw);
  const checks: HealthCheck[] = [];
  const add = (c: Omit<HealthCheck, "step"> & { step?: EditorStep }) =>
    checks.push({ ...c, step: c.step ?? STEP_OF[c.section] ?? "personal" });

  const fullText = resumeToPlainText(data);
  const words = fullText.split(/\s+/).filter(Boolean).length;
  const lower = fullText.toLowerCase();

  // Contact
  const missingContact = ["firstName", "lastName", "email", "phone", "jobTitle"].filter(
    (k) => !data?.[k] || String(data[k]).trim() === ""
  );
  add({
    id: "contact",
    section: "Personal",
    label: "Contact details complete",
    level: missingContact.length === 0 ? "pass" : missingContact.length <= 2 ? "warn" : "fail",
    detail:
      missingContact.length === 0
        ? "Name, title, email and phone are all present."
        : `Missing: ${missingContact.join(", ")}.`,
  });

  if (data?.email) {
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email);
    add({
      id: "email",
      section: "Personal",
      label: "Valid email address",
      level: ok ? "pass" : "fail",
      detail: ok ? "Looks good." : `"${data.email}" doesn't look like a valid email.`,
    });
  }

  // Summary
  const summaryWords = stripHtml(data?.summary).split(/\s+/).filter(Boolean).length;
  add({
    id: "summary",
    section: "Summary",
    label: "Summary length",
    level: summaryWords >= 30 && summaryWords <= 90 ? "pass" : summaryWords === 0 ? "fail" : "warn",
    detail:
      summaryWords === 0
        ? "Add a 2–4 sentence professional summary — recruiters read it first."
        : summaryWords < 30
        ? `Only ${summaryWords} words. Aim for 30–90 words.`
        : summaryWords > 90
        ? `${summaryWords} words is long. Trim to under 90 for skimmability.`
        : `${summaryWords} words — nicely concise.`,
  });

  // Experience
  const experience = data?.experience ?? [];
  const allBullets = experience.flatMap((e: any) => bulletsOf(e.workSummary));
  const quantified = allBullets.filter((b: string) => /\d|%|\$|€|£|₹/.test(b));
  const actionStarts = allBullets.filter((b: string) =>
    ACTION_VERBS.has(b.split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, ""))
  );

  add({
    id: "experience",
    section: "Experience",
    label: "Work experience listed",
    level: experience.length > 0 ? "pass" : "fail",
    detail:
      experience.length > 0
        ? `${experience.length} position${experience.length > 1 ? "s" : ""} listed.`
        : "Add at least one role, internship or project.",
  });

  const emptyRoles = experience.filter((e: any) => bulletsOf(e.workSummary).length === 0);
  if (experience.length > 0) {
    add({
      id: "bullets",
      section: "Experience",
      label: "Every role has achievements",
      level: emptyRoles.length === 0 ? "pass" : "warn",
      detail:
        emptyRoles.length === 0
          ? `${allBullets.length} achievement lines across all roles.`
          : `${emptyRoles.map((e: any) => e.title || "Untitled role").join(", ")} ${
              emptyRoles.length > 1 ? "have" : "has"
            } no description.`,
    });
  }

  if (allBullets.length > 0) {
    const ratio = quantified.length / allBullets.length;
    add({
      id: "metrics",
      section: "Experience",
      label: "Quantified impact",
      level: ratio >= 0.4 ? "pass" : ratio >= 0.15 ? "warn" : "fail",
      detail: `${quantified.length}/${allBullets.length} bullets include a number. ${
        ratio >= 0.4 ? "Great!" : "Add metrics like %, $, time saved, users or team size."
      }`,
    });

    const vRatio = actionStarts.length / allBullets.length;
    add({
      id: "verbs",
      section: "Experience",
      label: "Starts with action verbs",
      level: vRatio >= 0.5 ? "pass" : vRatio >= 0.25 ? "warn" : "fail",
      detail: `${actionStarts.length}/${allBullets.length} bullets open with a strong verb (Led, Built, Reduced…).`,
    });
  }

  // Writing tips open the first section that contains the wording.
  const texts: [EditorStep, string][] = [
    ["summary", stripHtml(data?.summary)],
    ["experience", experience.map((e: any) => stripHtml(e.workSummary)).join("\n")],
    ["education", (data?.education ?? []).map((e: any) => stripHtml(e.description)).join("\n")],
    ["custom", (data?.customSections ?? []).map((s: any) => stripHtml(s.content)).join("\n")],
  ];
  const stepWith = (test: (text: string) => boolean): EditorStep =>
    texts.find(([, t]) => test(t.toLowerCase()))?.[0] ?? "experience";
  const hasWord = (text: string, phrase: string) => new RegExp(`(^|[^a-z])${phrase}($|[^a-z])`).test(text);

  const weak = WEAK_PHRASES.filter((p) => lower.includes(p));
  add({
    id: "weak",
    section: "Writing",
    step: stepWith((t) => weak.some((p) => t.includes(p))),
    label: "No weak / passive phrasing",
    level: weak.length === 0 ? "pass" : weak.length <= 2 ? "warn" : "fail",
    detail:
      weak.length === 0
        ? "No passive filler detected."
        : `Replace "${weak.join('", "')}" with what you actually achieved.`,
  });

  const buzz = BUZZWORDS.filter((p) => hasWord(lower, p));
  add({
    id: "buzz",
    section: "Writing",
    step: stepWith((t) => buzz.some((p) => hasWord(t, p))),
    label: "Free of clichés",
    level: buzz.length === 0 ? "pass" : "warn",
    detail:
      buzz.length === 0
        ? "No overused buzzwords."
        : `Show, don't tell — consider removing "${buzz.join('", "')}".`,
  });

  const firstPerson = (lower.match(/\b(i|me|my)\b/g) ?? []).length;
  add({
    id: "pronouns",
    section: "Writing",
    step: stepWith((t) => /\b(i|me|my)\b/.test(t)),
    label: "Resume voice (no I / me / my)",
    level: firstPerson === 0 ? "pass" : firstPerson <= 3 ? "warn" : "fail",
    detail:
      firstPerson === 0
        ? "Written in crisp resume voice."
        : `Found ${firstPerson} first-person pronoun${firstPerson > 1 ? "s" : ""}. Drop them: "I led…" → "Led…".`,
  });

  // Education & skills
  add({
    id: "education",
    section: "Education",
    label: "Education included",
    level: (data?.education ?? []).length > 0 ? "pass" : "warn",
    detail:
      (data?.education ?? []).length > 0
        ? "Education section present."
        : "Most ATS filters expect an education entry.",
  });

  const skillCount = (data?.skills ?? []).filter((s: any) => s?.name).length;
  add({
    id: "skills",
    section: "Skills",
    label: "Skill count",
    level: skillCount >= 6 && skillCount <= 20 ? "pass" : skillCount === 0 ? "fail" : "warn",
    detail:
      skillCount === 0
        ? "No skills listed — ATS scanners rely heavily on this section."
        : skillCount < 6
        ? `${skillCount} skills. Aim for 6–20 relevant ones.`
        : skillCount > 20
        ? `${skillCount} skills may dilute focus. Keep the most relevant 20.`
        : `${skillCount} skills — a solid range.`,
  });

  add({
    id: "links",
    section: "Links",
    label: "Online presence",
    level: (data?.socialProfiles ?? []).some((p: any) => p?.url) ? "pass" : "warn",
    detail: (data?.socialProfiles ?? []).some((p: any) => p?.url)
      ? "Profiles linked."
      : "Add LinkedIn, GitHub or a portfolio link.",
  });

  add({
    id: "length",
    section: "Overall",
    label: "Overall length",
    level: words >= 250 && words <= 900 ? "pass" : words < 120 ? "fail" : "warn",
    detail:
      words < 250
        ? `${words} words — feels thin. Most strong resumes have 300–800.`
        : words > 900
        ? `${words} words — likely spills past 2 pages. Tighten it.`
        : `${words} words — ideal for 1–2 pages.`,
  });

  const weights: Record<CheckLevel, number> = { pass: 1, warn: 0.5, fail: 0 };
  const score = Math.round(
    (checks.reduce((s, c) => s + weights[c.level], 0) / checks.length) * 100
  );
  const grade =
    score >= 90 ? "A+" : score >= 80 ? "A" : score >= 70 ? "B" : score >= 55 ? "C" : score >= 40 ? "D" : "E";

  return {
    score,
    grade,
    checks,
    stats: {
      words,
      bullets: allBullets.length,
      quantified: quantified.length,
      actionVerbs: actionStarts.length,
    },
  };
}
