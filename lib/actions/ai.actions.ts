"use server";

import { auth } from "@clerk/nextjs/server";
import { askJson, AIError, describeAiSetup } from "../ai/client";
import { cleanHtml } from "../sanitize";
import { stripHtml } from "../resume/format";

/* ------------------------------------------------------------------------ */
/* Plumbing                                                                  */
/* ------------------------------------------------------------------------ */

export type AIResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

// Tiny in-memory limiter so a single user can't drain the free-tier quota.
const WINDOW_MS = 60_000;
const MAX_CALLS = Number(process.env.AI_RATE_LIMIT_PER_MINUTE ?? 15);
const calls = new Map<string, number[]>();

function rateLimit(userId: string) {
  const now = Date.now();
  const recent = (calls.get(userId) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_CALLS) {
    throw new AIError("You're going a bit fast — please wait a few seconds and try again.");
  }
  recent.push(now);
  calls.set(userId, recent);
}

async function run<T>(fn: () => Promise<T>): Promise<AIResult<T>> {
  try {
    const { userId } = auth();
    if (!userId) return { success: false, error: "Please sign in to use AI features." };
    rateLimit(userId);
    return { success: true, data: await fn() };
  } catch (e: any) {
    console.error("[ai.actions]", e);
    return {
      success: false,
      error: e instanceof AIError ? e.message : "AI request failed. Please try again.",
    };
  }
}

const clip = (s: string | undefined, max = 6000) => (s ?? "").slice(0, max);

const asArray = <T>(v: any, key: string): T[] =>
  Array.isArray(v) ? v : Array.isArray(v?.[key]) ? v[key] : [];

export async function getAiStatus() {
  const chain = describeAiSetup();
  return { configured: chain.length > 0, chain };
}

/* ------------------------------------------------------------------------ */
/* Section writers                                                           */
/* ------------------------------------------------------------------------ */

export type SummaryOption = { experience_level: string; summary: string };

export async function generateSummary(input: {
  jobTitle?: string;
  resumeText?: string;
}) {
  return run(async () => {
    const context = input.resumeText
      ? `\nHere is the rest of my resume for context — reuse real facts from it, never invent employers:\n"""${clip(input.resumeText, 4000)}"""`
      : "";
    const prompt = input.jobTitle
      ? `Write three alternative professional resume summaries for the role "${input.jobTitle}": one for a Senior, one for a Mid Level and one for an Entry Level (fresher) candidate. Each must be 2-4 sentences (40-80 words), written in resume voice (no "I"), specific to the role, and end with what value the candidate brings. Never state years of experience, employers, tools or numbers that are not in the resume below.${context}

Return JSON: {"items":[{"experience_level":"Senior","summary":"..."},{"experience_level":"Mid Level","summary":"..."},{"experience_level":"Entry Level","summary":"..."}]}`
      : `Write three alternative short professional resume summaries (40-80 words each) with different tones: Confident, Balanced and Friendly. Use resume voice (no "I"). Never state years of experience, employers, tools or numbers that are not in the resume below.${context}

Return JSON: {"items":[{"experience_level":"Confident","summary":"..."},{"experience_level":"Balanced","summary":"..."},{"experience_level":"Friendly","summary":"..."}]}`;

    return asArray<SummaryOption>(await askJson(prompt), "items");
  });
}

/** Tells the model which facts it may use. */
const knownFacts = (notes?: string) => {
  const text = clip(stripHtml(notes), 2000).trim();
  return text
    ? `The candidate's own notes. Every specific fact must come from here:\n"""${text}"""`
    : "The candidate gave no other details, so keep every statement general.";
};

export type DescriptionOption = { activity_level: string; description: string };

export async function generateEducationDescription(input: { entry: string; notes?: string }) {
  return run(async () => {
    const prompt = `Write three alternative descriptions for this education entry on a resume: ${clip(input.entry, 500)}.
${knownFacts(input.notes)}
Variants: "Academic focus" (subjects this degree normally covers), "Hands-on" (the kind of practical work it involves) and "Skills gained" (what a graduate can do). Each 1-2 sentences, resume voice (no "I"). Never claim grades, awards, rankings, theses, clubs or named projects unless they are in the notes.

Return JSON: {"items":[{"activity_level":"Academic focus","description":"..."},{"activity_level":"Hands-on","description":"..."},{"activity_level":"Skills gained","description":"..."}]}`;
    return asArray<DescriptionOption>(await askJson(prompt, { temperature: 0.5 }), "items");
  });
}

export async function generateExperienceDescription(input: {
  role: string;
  company: string;
  targetJobTitle?: string;
  /** What the user has already written for this role. */
  notes?: string;
}) {
  return run(async () => {
    const prompt = `Write three alternative achievement-focused descriptions for the position "${clip(input.role, 200)}" at "${clip(input.company, 200)}"${
      input.targetJobTitle ? `, tailored for someone now applying as a ${clip(input.targetJobTitle, 200)}` : ""
    }.
${knownFacts(input.notes)}
Variants: "Impact-driven" (outcomes and who benefited), "Technical depth" (tools, systems, methods) and "Leadership & collaboration".
Each variant is an HTML bullet list: "<ul><li>...</li></ul>" with 3-5 bullets. Every bullet starts with a strong past-tense action verb and follows Action + Context + Result. Describe work that is typical for this role. Do not write any number, percentage, amount, team size, client or product name that is not in the notes: say what improved in words, so the candidate can add the real figure. No placeholders.

Return JSON: {"items":[{"activity_level":"Impact-driven","description":"<ul><li>...</li></ul>"},{"activity_level":"Technical depth","description":"..."},{"activity_level":"Leadership & collaboration","description":"..."}]}`;
    return asArray<DescriptionOption>(await askJson(prompt, { temperature: 0.6 }), "items").map((i) => ({
      ...i,
      description: cleanHtml(i?.description),
    }));
  });
}

/* ------------------------------------------------------------------------ */
/* Bullet enhancer                                                           */
/* ------------------------------------------------------------------------ */

export type EnhancedBullets = { improved: string; changes: string[] };

export async function enhanceBullets(input: {
  html: string;
  role?: string;
  targetJobTitle?: string;
}) {
  return run(async () => {
    const prompt = `Rewrite the following resume bullet points to be stronger for ${
      input.targetJobTitle ? `a ${clip(input.targetJobTitle, 120)} application` : "recruiters and ATS scanners"
    }${input.role ? ` (role held: ${clip(input.role, 120)})` : ""}.
Rules: keep every fact the user wrote, do NOT invent employers, products or exact numbers. Where a metric would help but is unknown, phrase the impact qualitatively instead of fabricating it. Start each bullet with a strong action verb, remove filler ("responsible for", "helped"), keep each bullet under 30 words, and output an HTML list "<ul><li>...</li></ul>".

Original:
"""${clip(input.html, 4000)}"""

Return JSON: {"improved":"<ul><li>...</li></ul>","changes":["short note on what you improved", "..."]}`;
    const res = await askJson<EnhancedBullets>(prompt, { temperature: 0.5 });
    return { improved: cleanHtml(res?.improved), changes: asArray<string>(res?.changes, "changes") };
  });
}

/* ------------------------------------------------------------------------ */
/* Skills                                                                    */
/* ------------------------------------------------------------------------ */

export type SkillSuggestion = { name: string; category: string; reason: string };

export async function suggestSkills(input: {
  jobTitle?: string;
  existing?: string[];
  jobDescription?: string;
  resumeText?: string;
}) {
  return run(async () => {
    const prompt = `Suggest 12 resume skills for ${
      input.jobTitle ? `a "${clip(input.jobTitle, 120)}"` : "this candidate"
    }. Mix hard skills, tools and 2-3 transferable skills. Exclude anything already listed: ${JSON.stringify(
      (input.existing ?? []).slice(0, 50)
    )}.
${input.jobDescription ? `Prioritise skills the job description asks for:\n"""${clip(input.jobDescription, 3000)}"""` : ""}
${input.resumeText ? `Prefer skills evidenced by this resume:\n"""${clip(input.resumeText, 2500)}"""` : ""}
Use the industry-standard spelling for each skill (e.g. "TypeScript", "PostgreSQL").

Return JSON: {"skills":[{"name":"...","category":"Hard skill|Tool|Soft skill","reason":"max 12 words"}]}`;
    return asArray<SkillSuggestion>(await askJson(prompt, { temperature: 0.5 }), "skills");
  });
}

/* ------------------------------------------------------------------------ */
/* Career Studio: job match, cover letter, interview prep, pitch             */
/* ------------------------------------------------------------------------ */

export type JobMatchReport = {
  score: number;
  verdict: string;
  strengths: string[];
  gaps: string[];
  suggestions: { section: string; advice: string }[];
  tailoredSummary: string;
};

export async function analyzeJobMatch(input: {
  resumeText: string;
  jobDescription: string;
}) {
  return run(async () => {
    const prompt = `Act as a senior technical recruiter and an ATS. Compare the resume to the job description.

RESUME:
"""${clip(input.resumeText, 6000)}"""

JOB DESCRIPTION:
"""${clip(input.jobDescription, 5000)}"""

Score the fit 0-100 (be honest: 85+ means interview-ready). Give 3-5 concrete strengths, 3-5 gaps, and 4-6 specific, actionable edits referencing resume sections. Also write a 50-70 word tailored summary the candidate could paste into their resume, using only facts from the resume.

Return JSON: {"score":0,"verdict":"one sentence","strengths":["..."],"gaps":["..."],"suggestions":[{"section":"Experience","advice":"..."}],"tailoredSummary":"..."}`;
    const r = await askJson<JobMatchReport>(prompt, { temperature: 0.3, maxTokens: 2500 });
    return {
      score: Math.max(0, Math.min(100, Number(r?.score) || 0)),
      verdict: r?.verdict ?? "",
      strengths: asArray<string>(r?.strengths, "strengths"),
      gaps: asArray<string>(r?.gaps, "gaps"),
      suggestions: asArray<{ section: string; advice: string }>(r?.suggestions, "suggestions"),
      tailoredSummary: r?.tailoredSummary ?? "",
    } satisfies JobMatchReport;
  });
}

export async function generateCoverLetter(input: {
  resumeText: string;
  jobDescription: string;
  company?: string;
  tone?: "professional" | "enthusiastic" | "concise" | "storytelling";
}) {
  return run(async () => {
    const tone = input.tone ?? "professional";
    const prompt = `Write a cover letter (${tone === "concise" ? "150-200" : "250-330"} words, ${tone} tone) for the job below${
      input.company ? ` at ${clip(input.company, 120)}` : ""
    }, using ONLY real facts from the resume. Structure: hook that names the role, 1-2 paragraphs mapping 2-3 concrete achievements to the job's top needs, a line on why this company, confident call to action. Plain text with blank lines between paragraphs, start with "Dear Hiring Manager," and end with "Sincerely," and the candidate's name. No placeholders like [Address].

RESUME:
"""${clip(input.resumeText, 5000)}"""

JOB DESCRIPTION:
"""${clip(input.jobDescription, 4000)}"""

Return JSON: {"letter":"..."}`;
    const r = await askJson<{ letter: string }>(prompt, { temperature: 0.7, maxTokens: 1500 });
    return r?.letter ?? "";
  });
}

export type InterviewQuestion = {
  question: string;
  category: string;
  why: string;
  answerHint: string;
};

export async function generateInterviewPrep(input: {
  resumeText: string;
  jobDescription?: string;
}) {
  return run(async () => {
    const prompt = `Prepare a candidate for interviews. Based on the resume${
      input.jobDescription ? " and job description" : ""
    }, generate 8 likely interview questions: 3 behavioural, 3 technical/role-specific and 2 that probe weak spots or gaps in the resume.
For each give: why the interviewer asks it (1 sentence) and an answer hint that points to a specific experience from the resume using the STAR method (2-3 sentences).

RESUME:
"""${clip(input.resumeText, 5000)}"""
${input.jobDescription ? `JOB DESCRIPTION:\n"""${clip(input.jobDescription, 3500)}"""` : ""}

Return JSON: {"questions":[{"question":"...","category":"Behavioural|Technical|Gap probe","why":"...","answerHint":"..."}]}`;
    return asArray<InterviewQuestion>(
      await askJson(prompt, { temperature: 0.6, maxTokens: 3000 }),
      "questions"
    );
  });
}

export type PersonalPitch = {
  headlines: string[];
  elevatorPitch: string;
  linkedinAbout: string;
};

export async function generatePitch(input: { resumeText: string; targetRole?: string }) {
  return run(async () => {
    const prompt = `From this resume, write personal-branding copy${
      input.targetRole ? ` for someone targeting "${clip(input.targetRole, 120)}" roles` : ""
    }:
1) 4 LinkedIn headline options (max 120 chars each, use "|" separators, include role + specialty + proof point).
2) A 30-second elevator pitch (70-90 words, first person, conversational).
3) A LinkedIn "About" section (120-180 words, first person, 2-3 short paragraphs).
Use only facts from the resume.

RESUME:
"""${clip(input.resumeText, 5000)}"""

Return JSON: {"headlines":["..."],"elevatorPitch":"...","linkedinAbout":"..."}`;
    const r = await askJson<PersonalPitch>(prompt, { temperature: 0.8, maxTokens: 1500 });
    return {
      headlines: asArray<string>(r?.headlines, "headlines"),
      elevatorPitch: r?.elevatorPitch ?? "",
      linkedinAbout: r?.linkedinAbout ?? "",
    };
  });
}

/* ------------------------------------------------------------------------ */
/* Import: turn a pasted old resume into structured data                    */
/* ------------------------------------------------------------------------ */

export async function parseResumeText(text: string) {
  return run(async () => {
    const prompt = `Extract structured data from this resume text. Copy facts exactly; do not invent or embellish. Dates as "YYYY-MM" when month is known, else "YYYY"; leave endDate "" for current roles. workSummary is an HTML bullet list "<ul><li>...</li></ul>" with the original achievements. rating is 1-5 estimated from context (default 3).

RESUME TEXT:
"""${clip(text, 12000)}"""

Return JSON: {"firstName":"","lastName":"","jobTitle":"","email":"","phone":"","address":"","summary":"",
"experience":[{"title":"","companyName":"","city":"","state":"","startDate":"","endDate":"","workSummary":""}],
"education":[{"universityName":"","degree":"","major":"","startDate":"","endDate":"","description":""}],
"skills":[{"name":"","rating":3}],
"socialProfiles":[{"platform":"github|linkedin|twitter|leetcode|codechef|hackerrank|portfolio","url":""}],
"customSections":[{"title":"","content":"<ul><li>...</li></ul>"}]}`;
    return await askJson<any>(prompt, { temperature: 0.1, maxTokens: 4000 });
  });
}

/* ------------------------------------------------------------------------ */
/* LaTeX: fix compile errors                                                 */
/* ------------------------------------------------------------------------ */

export async function fixLatexErrors(input: { source: string; errors: string[] }) {
  return run(async () => {
    const prompt = `This LaTeX resume fails to compile with pdflatex (TeX Live). Fix ONLY what is needed to make it compile; keep all content, layout and packages otherwise identical. Common causes: unescaped & % $ # _ { }, missing \\end{...}, undefined commands, missing packages.

ERRORS:
${input.errors.slice(0, 10).map((e) => `- ${clip(e, 300)}`).join("\n")}

SOURCE:
"""${clip(input.source, 30000)}"""

Return JSON: {"source":"<the full corrected LaTeX document>","explanation":"one or two sentences on what you changed"}`;
    const r = await askJson<{ source: string; explanation: string }>(prompt, {
      temperature: 0.1,
      maxTokens: 8000,
    });
    if (!r?.source || !r.source.includes("\\begin{document}")) {
      throw new AIError("The AI couldn't produce a valid fix. Try correcting the highlighted line manually.");
    }
    return { source: r.source, explanation: r.explanation ?? "" };
  });
}
