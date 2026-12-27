"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { v4 as uuidv4 } from "uuid";
import { connectToDB } from "../mongoose";
import Resume from "../models/resume.model";
import Experience from "../models/experience.model";
import Education from "../models/education.model";
import Skill from "../models/skill.model";
import CustomSection from "../models/custom-section.model";
import SocialProfile from "../models/social-profile.model";
import ResumeVersion from "../models/resume-version.model";
import Application from "../models/application.model";
import { isObjectId } from "../id";
import { cleanItem, cleanResume } from "../sanitize";
import { getHiddenSections, getSectionOrder, visibleData } from "../resume/sections";
import { maybeAutoVersion } from "../resume/versioning";

const POPULATE = [
  "experience",
  "education",
  "skills",
  "customSections",
  "socialProfiles",
];

/** Top-level fields a client is allowed to change via updateResume. */
const EDITABLE_FIELDS = [
  "title",
  "firstName",
  "lastName",
  "jobTitle",
  "address",
  "phone",
  "email",
  "summary",
  "profilePhoto",
  "photoPosition",
  "themeColor",
  "template",
  "fontFamily",
  "targetJobDescription",
  "latexSource",
  "latexTemplate",
  "sectionOrder",
  "hiddenSections",
] as const;

function currentUserId() {
  const { userId } = auth();
  if (!userId) throw new Error("You must be signed in.");
  return userId;
}

/** Loads a resume document only if it belongs to the signed-in user. */
async function loadOwnedResume(resumeId: string) {
  const userId = currentUserId();
  await connectToDB();
  const resume = await Resume.findOne({ resumeId, userId });
  if (!resume) throw new Error("Resume not found");
  return resume;
}

function pickEditable(updates: Record<string, any>) {
  const out: Record<string, any> = {};
  for (const key of EDITABLE_FIELDS) {
    if (updates?.[key] !== undefined) out[key] = updates[key];
  }
  if (out.sectionOrder) out.sectionOrder = getSectionOrder(out);
  if (out.hiddenSections) out.hiddenSections = getHiddenSections(out);
  if (typeof out.title === "string") {
    const title = out.title.trim().slice(0, 120);
    if (title) out.title = title;
    else delete out.title;
  }
  return cleanResume(out);
}

/** Throws when the list can't be read, so an outage never looks like an empty account. */
export async function fetchUserResumes() {
  try {
    const { userId } = auth();
    if (!userId) return JSON.stringify([]);
    await connectToDB();

    const resumes = await Resume.find({ userId })
      .sort({ updatedAt: -1 })
      .populate(POPULATE)
      .lean();

    return JSON.stringify((resumes ?? []).map(cleanResume));
  } catch (error: any) {
    console.error("Error fetching user resumes:", error);
    throw new Error("Couldn't load your resumes.");
  }
}

/**
 * Public: resumes are viewable by link (sharing feature).
 * Visitors get only what the finished resume shows. Hidden sections, the
 * target job and the LaTeX source are for the owner.
 */
export async function fetchResume(resumeId: string) {
  try {
    await connectToDB();

    const resume: any = await Resume.findOne({ resumeId }).populate(POPULATE).lean();

    if (!resume) {
      throw new Error("Resume not found");
    }

    const { userId } = auth();
    if (userId && userId === resume.userId) return JSON.stringify(cleanResume(resume));

    const { userId: _owner, targetJobDescription, latexSource, hiddenSections, title, ...shared } =
      visibleData(resume);
    return JSON.stringify(cleanResume(shared));
  } catch (error: any) {
    console.error("Error fetching resume:", error);
    throw new Error(`Failed to fetch resume: ${error.message}`);
  }
}

export async function createResume({
  resumeId,
  title,
  kind = "visual",
  template,
  latexSource,
}: {
  resumeId: string;
  userId?: string;
  title: string;
  kind?: "visual" | "latex";
  /** Visual template id, or LaTeX template id when kind is "latex". */
  template?: string;
  latexSource?: string;
}) {
  try {
    const userId = currentUserId();
    await connectToDB();

    const savedResume = await new Resume({
      resumeId,
      userId,
      title,
      kind,
      ...(kind === "latex"
        ? { latexTemplate: template, latexSource: String(latexSource ?? "").slice(0, 200_000) }
        : template
        ? { template }
        : {}),
    }).save();

    return { success: true, data: JSON.stringify(savedResume) };
  } catch (error: any) {
    console.error("Error creating resume:", error);
    return { success: false, error: error?.message };
  }
}

const CHILD_MODELS: Record<string, any> = {
  experience: Experience,
  education: Education,
  skills: Skill,
  customSections: CustomSection,
  socialProfiles: SocialProfile,
};

/** Entries the schemas would reject or that hold nothing yet. */
const CHILD_FILTER: Record<string, (i: any) => boolean> = {
  experience: (e) => Object.entries(e).some(([k, v]) => k !== "_id" && k !== "__v" && !!v),
  education: (e) => Object.entries(e).some(([k, v]) => k !== "_id" && k !== "__v" && !!v),
  skills: (s) => !!String(s.name ?? "").trim(),
  customSections: (s) => !!s.title && !!s.content,
  socialProfiles: (p) => !!p.platform && !!p.url,
};

/**
 * Writes a list of entries for one section and returns their ids in order.
 * Entries carry ids made in the browser, so repeating a save is harmless.
 */
async function syncChildren(resume: any, field: string, items: any[]) {
  const Model = CHILD_MODELS[field];
  const owned = new Set<string>((resume[field] ?? []).map((id: any) => String(id)));
  const list = items
    .filter((i) => i && typeof i === "object" && CHILD_FILTER[field](i))
    .slice(0, 100);

  // An id we don't own may belong to someone else's resume: never write to it.
  const unknown = list.map((i) => i._id).filter((id) => isObjectId(id) && !owned.has(id));
  const taken = new Set<string>(
    unknown.length
      ? (await Model.find({ _id: { $in: unknown } }, { _id: 1 }).lean()).map((d: any) => String(d._id))
      : []
  );

  const seen = new Set<string>();
  const ids: any[] = [];
  const ops: any[] = [];
  for (const item of list) {
    const { _id, __v, ...data } = cleanItem(field, item);
    const usable = isObjectId(_id) && !taken.has(_id) && !seen.has(_id);
    const doc = new Model({ ...data, ...(usable ? { _id } : {}) });
    const id = String(doc._id);
    seen.add(id);
    ids.push(doc._id);
    const { _id: _drop, __v: _v, ...fields } = doc.toObject();
    ops.push({ replaceOne: { filter: { _id: doc._id }, replacement: fields, upsert: true } });
  }
  if (ops.length) await Model.bulkWrite(ops);

  const orphaned = Array.from(owned).filter((id) => !seen.has(id));
  resume[field] = ids;
  return async () => {
    // Runs after the resume points at the new list, so a failure never leaves dangling ids.
    if (orphaned.length) await Model.deleteMany({ _id: { $in: orphaned } });
  };
}

/**
 * Saves any part of a resume in one request: plain fields and/or whole
 * sections. Used by the editor's autosave.
 */
export async function saveResume(resumeId: string, patch: Record<string, any>) {
  try {
    const resume = await loadOwnedResume(resumeId);
    await maybeAutoVersion(resume, patch);

    Object.assign(resume, pickEditable(patch));
    const cleanups = [];
    for (const field of Object.keys(CHILD_MODELS)) {
      if (Array.isArray(patch?.[field])) cleanups.push(await syncChildren(resume, field, patch[field]));
    }
    resume.updatedAt = new Date();
    await resume.save();
    await Promise.all(cleanups.map((run) => run()));

    return { success: true as const, savedAt: resume.updatedAt.toISOString() as string };
  } catch (error: any) {
    console.error("Error saving resume:", error);
    return { success: false as const, error: String(error?.message ?? "Could not save") };
  }
}

export async function updateResume({
  resumeId,
  updates,
}: {
  resumeId: string;
  updates: any;
}): Promise<{ success: boolean; error?: string }> {
  return saveResume(resumeId, pickEditable(updates ?? {}));
}

export async function deleteResume(resumeId: string, path: string) {
  try {
    const resume = await loadOwnedResume(resumeId);

    await Promise.all([
      Experience.deleteMany({ _id: { $in: resume.experience } }),
      Education.deleteMany({ _id: { $in: resume.education } }),
      Skill.deleteMany({ _id: { $in: resume.skills } }),
      CustomSection.deleteMany({ _id: { $in: resume.customSections } }),
      SocialProfile.deleteMany({ _id: { $in: resume.socialProfiles } }),
    ]);

    await Resume.deleteOne({ _id: resume._id });
    await Promise.all([
      ResumeVersion.deleteMany({ resumeId }),
      Application.updateMany({ userId: resume.userId, resumeId }, { $set: { resumeId: "" } }),
    ]);

    revalidatePath(path);

    return { success: true };
  } catch (error: any) {
    console.error("Error deleting resume:", error);
    return { success: false, error: error?.message };
  }
}

/**
 * Creates a full resume (with all sections) for the signed-in user.
 * Used by "Duplicate", JSON Resume import and AI import.
 */
export async function createResumeFromData({
  title,
  data,
}: {
  title: string;
  data: any;
}) {
  try {
    const userId = currentUserId();
    await connectToDB();
    data = cleanResume(data);

    const strip = (arr: any[] | undefined) =>
      (Array.isArray(arr) ? arr : []).map(({ _id, __v, id, ...rest }: any) => rest);

    const [experience, education, skills, customSections, socialProfiles] =
      await Promise.all([
        Experience.insertMany(strip(data?.experience)),
        Education.insertMany(strip(data?.education)),
        Skill.insertMany(strip(data?.skills).filter((s) => s?.name)),
        CustomSection.insertMany(strip(data?.customSections).filter((s) => s?.title && s?.content)),
        SocialProfile.insertMany(strip(data?.socialProfiles).filter((p) => p?.platform && p?.url)),
      ]);

    const resume = await new Resume({
      ...pickEditable(data ?? {}),
      title: String(title || data?.title || "Imported resume").slice(0, 120),
      resumeId: uuidv4(),
      userId,
      kind: data?.kind === "latex" ? "latex" : "visual",
      experience: experience.map((d) => d._id),
      education: education.map((d) => d._id),
      skills: skills.map((d) => d._id),
      customSections: customSections.map((d) => d._id),
      socialProfiles: socialProfiles.map((d) => d._id),
    }).save();

    return { success: true, data: JSON.stringify({ resumeId: resume.resumeId }) };
  } catch (error: any) {
    console.error("Error creating resume from data:", error);
    return { success: false, error: error?.message };
  }
}

export async function duplicateResume(resumeId: string, newTitle?: string) {
  try {
    const original = await loadOwnedResume(resumeId);
    await original.populate(POPULATE);
    const data = original.toObject();
    return await createResumeFromData({
      title: newTitle || `${data.title} (copy)`,
      data,
    });
  } catch (error: any) {
    console.error("Error duplicating resume:", error);
    return { success: false, error: error?.message };
  }
}

/** Throws if the database can't be reached: "we can't tell" is not "not yours". */
export async function checkResumeOwnership(
  userId: string,
  resumeId: string
): Promise<boolean> {
  if (!userId) return false;
  await connectToDB();
  return !!(await Resume.findOne({ resumeId, userId }).lean());
}
