import "server-only";
import Resume from "../models/resume.model";
import ResumeVersion from "../models/resume-version.model";
import { VERSIONED_FIELDS } from "./version-fields";

const CHILDREN = ["experience", "education", "skills", "customSections", "socialProfiles"];
const AUTO_EVERY_MS = 10 * 60_000;
const KEEP_AUTO = 30;

/** Copy of a resume's content as it is stored right now. */
export async function takeSnapshot(resumeDbId: any) {
  const doc: any = await Resume.findById(resumeDbId).populate(CHILDREN).lean();
  const data: Record<string, any> = {};
  for (const f of VERSIONED_FIELDS) if (doc?.[f] !== undefined) data[f] = doc[f];
  return JSON.parse(JSON.stringify(data));
}

const hasContent = (d: any) =>
  !!(d.firstName || d.summary || d.latexSource || CHILDREN.some((c) => d[c]?.length));

/**
 * Keeps the state from before an editing session: at most one automatic
 * version every ten minutes, and only when content is about to change.
 */
export async function maybeAutoVersion(resume: any, patch: Record<string, any>) {
  if (!VERSIONED_FIELDS.some((f) => patch?.[f] !== undefined)) return;
  try {
    const last: any = await ResumeVersion.findOne({ resumeId: resume.resumeId })
      .sort({ createdAt: -1 })
      .lean();
    if (last && Date.now() - new Date(last.createdAt).getTime() < AUTO_EVERY_MS) return;

    const data = await takeSnapshot(resume._id);
    if (!hasContent(data)) return;
    if (last && JSON.stringify(last.data) === JSON.stringify(data)) return;

    await ResumeVersion.create({ resumeId: resume.resumeId, userId: resume.userId, kind: "auto", data });
    const old = await ResumeVersion.find({ resumeId: resume.resumeId, kind: { $ne: "manual" } }, { _id: 1 })
      .sort({ createdAt: -1 })
      .skip(KEEP_AUTO)
      .lean();
    if (old.length) await ResumeVersion.deleteMany({ _id: { $in: old.map((o: any) => o._id) } });
  } catch (e) {
    // History is a safety net; it must never block saving.
    console.error("[versions] auto snapshot failed", e);
  }
}
