import { NextResponse } from "next/server";
import { saveResume } from "@/lib/actions/resume.actions";

/**
 * Autosave endpoint. A plain request is used rather than a server action
 * because Next.js drops queued actions when the user moves to another page.
 */
export const dynamic = "force-dynamic";

const MAX_BYTES = 4 * 1024 * 1024;

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  // JSON only: browsers can't send this from another site without permission.
  if (!req.headers.get("content-type")?.includes("application/json")) {
    return NextResponse.json({ success: false, error: "Expected JSON." }, { status: 415 });
  }
  const body = await req.text();
  if (body.length > MAX_BYTES) {
    return NextResponse.json({ success: false, error: "This resume is too large to save. Try a smaller photo." }, { status: 413 });
  }
  let patch: any;
  try {
    patch = JSON.parse(body);
  } catch {
    patch = null;
  }
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) {
    return NextResponse.json({ success: false, error: "Invalid request." }, { status: 400 });
  }
  const result = await saveResume(params.id, patch);
  return NextResponse.json(result, { status: result.success ? 200 : 400 });
}
