"use server";

import { auth } from "@clerk/nextjs/server";
import { connectToDB } from "../mongoose";
import Resume from "../models/resume.model";
import ResumeVersion from "../models/resume-version.model";
import { takeSnapshot } from "../resume/versioning";
import { cleanResume } from "../sanitize";
import { isObjectId } from "../id";

const MAX_MANUAL = 50;

export interface VersionInfo {
  id: string;
  label: string;
  kind: "auto" | "manual" | "restore";
  createdAt: string;
}

type Result<T> = { success: true; data: T } | { success: false; error: string };

async function run<T>(fn: (userId: string) => Promise<T>): Promise<Result<T>> {
  try {
    const { userId } = auth();
    if (!userId) return { success: false, error: "You must be signed in." };
    await connectToDB();
    return { success: true, data: await fn(userId) };
  } catch (e: any) {
    console.error("[versions]", e);
    return { success: false, error: String(e?.message ?? "Something went wrong") };
  }
}

const info = (v: any): VersionInfo => ({
  id: String(v._id),
  label: v.label ?? "",
  kind: v.kind,
  createdAt: new Date(v.createdAt).toISOString(),
});

export async function listVersions(resumeId: string) {
  return run(async (userId) =>
    (await ResumeVersion.find({ resumeId, userId }, { data: 0 }).sort({ createdAt: -1 }).lean()).map(info)
  );
}

export async function getVersion(id: string) {
  return run(async (userId) => {
    const v: any = isObjectId(id) ? await ResumeVersion.findOne({ _id: id, userId }).lean() : null;
    if (!v) throw new Error("Version not found");
    return JSON.parse(JSON.stringify(cleanResume(v.data))) as Record<string, any>;
  });
}

export async function createVersion(resumeId: string, label: string, kind: "manual" | "restore" = "manual") {
  return run(async (userId) => {
    const resume: any = await Resume.findOne({ resumeId, userId }, { _id: 1 }).lean();
    if (!resume) throw new Error("Resume not found");
    if (kind === "manual" && (await ResumeVersion.countDocuments({ resumeId, kind: "manual" })) >= MAX_MANUAL) {
      throw new Error(`You can keep ${MAX_MANUAL} named versions. Delete one you no longer need first.`);
    }
    const data = await takeSnapshot(resume._id);
    const v = await ResumeVersion.create({
      resumeId,
      userId,
      kind: kind === "restore" ? "restore" : "manual",
      label: String(label ?? "").trim().slice(0, 80),
      data,
    });
    return info(v);
  });
}

export async function deleteVersion(id: string) {
  return run(async (userId) => {
    if (isObjectId(id)) await ResumeVersion.deleteOne({ _id: id, userId });
    return true;
  });
}
