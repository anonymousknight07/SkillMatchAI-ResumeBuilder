"use server";

import { auth } from "@clerk/nextjs/server";
import { connectToDB } from "../mongoose";
import Application from "../models/application.model";
import { APPLICATION_STATUSES, ApplicationStatus, JobApplication } from "../applications";
import { isObjectId } from "../id";

type Result<T> = { success: true; data: T } | { success: false; error: string };

async function run<T>(fn: (userId: string) => Promise<T>): Promise<Result<T>> {
  try {
    const { userId } = auth();
    if (!userId) return { success: false, error: "You must be signed in." };
    await connectToDB();
    return { success: true, data: await fn(userId) };
  } catch (e: any) {
    console.error("[applications]", e);
    return { success: false, error: String(e?.message ?? "Something went wrong") };
  }
}

const LIMITS: Record<string, number> = {
  company: 120, role: 160, location: 120, salary: 80, notes: 10_000, jobDescription: 20_000, resumeId: 64,
};
const isDate = (v: any) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v);

/** Accepts only known fields, trimmed and within limits. */
function clean(input: any) {
  const out: Record<string, any> = {};
  for (const [key, max] of Object.entries(LIMITS)) {
    if (typeof input?.[key] === "string") out[key] = input[key].trim().slice(0, max);
  }
  if (typeof input?.url === "string") {
    const raw = input.url.trim().slice(0, 1000);
    const url = raw && !/^[a-z][a-z0-9+.-]*:/i.test(raw) ? `https://${raw}` : raw;
    if (url && !/^https?:\/\//i.test(url)) throw new Error("The job link must start with http:// or https://.");
    out.url = url;
  }
  for (const key of ["appliedAt", "followUpAt"]) if (isDate(input?.[key])) out[key] = input[key];
  if (input?.matchScore === null) out.matchScore = null;
  else if (Number.isFinite(input?.matchScore)) out.matchScore = Math.max(0, Math.min(100, Math.round(input.matchScore)));
  if (Number.isFinite(input?.order)) out.order = input.order;
  if (APPLICATION_STATUSES.includes(input?.status)) out.status = input.status;
  return out;
}

const plain = (doc: any): JobApplication => JSON.parse(JSON.stringify(doc.toObject ? doc.toObject() : doc));

export async function listApplications() {
  return run(async (userId) =>
    (await Application.find({ userId }).sort({ order: 1, createdAt: 1 }).lean()).map(plain)
  );
}

export async function createApplication(input: Partial<JobApplication>) {
  return run(async (userId) => {
    const data = clean(input);
    if (!data.company || !data.role) throw new Error("Add a company and a role.");
    const status: ApplicationStatus = data.status ?? "saved";
    if (data.order === undefined) {
      const first: any = await Application.findOne({ userId, status }).sort({ order: 1 }).lean();
      data.order = first ? first.order - 1 : 0;
    }
    return plain(await Application.create({ ...data, status, userId, history: [{ status, at: new Date() }] }));
  });
}

export async function updateApplication(id: string, input: Partial<JobApplication>) {
  return run(async (userId) => {
    const doc: any = isObjectId(id) ? await Application.findOne({ _id: id, userId }) : null;
    if (!doc) throw new Error("Application not found");
    const data = clean(input);
    if (data.company === "" || data.role === "") throw new Error("Company and role can't be empty.");
    if (data.status && data.status !== doc.status) doc.history.push({ status: data.status, at: new Date() });
    Object.assign(doc, data, { updatedAt: new Date() });
    await doc.save();
    return plain(doc);
  });
}

export async function deleteApplication(id: string) {
  return run(async (userId) => {
    if (isObjectId(id)) await Application.deleteOne({ _id: id, userId });
    return true;
  });
}
