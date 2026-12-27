import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { connectToDB } from "@/lib/mongoose";
import Resume from "@/lib/models/resume.model";

/**
 * Public PDF for a LaTeX resume (powers the shareable /view link).
 * Only the *stored* source is compiled — no arbitrary input — and results are
 * cached by content hash so repeat views don't hit the compiler.
 */
const COMPILE_URL =
  process.env.LATEX_COMPILE_URL?.trim() || "https://latex.ytotech.com/builds/sync";

const cache = new Map<string, ArrayBuffer>();
const MAX_CACHE = 50;

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: { id: string } }) {
  await connectToDB();
  const resume: any = await Resume.findOne({ resumeId: params.id }, { latexSource: 1, kind: 1, title: 1 }).lean();
  if (!resume || resume.kind !== "latex" || !resume.latexSource) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const key = createHash("sha256").update(resume.latexSource).digest("hex");
  let pdf = cache.get(key);

  if (!pdf) {
    const res = await fetch(COMPILE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ compiler: "pdflatex", resources: [{ main: true, content: resume.latexSource }] }),
      signal: AbortSignal.timeout(60_000),
      cache: "no-store",
    }).catch(() => null);

    if (!res?.ok || !res.headers.get("content-type")?.includes("pdf")) {
      return NextResponse.json({ error: "This resume could not be compiled." }, { status: 502 });
    }
    pdf = await res.arrayBuffer();
    if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value as string);
    cache.set(key, pdf);
  }

  const download = new URL(req.url).searchParams.has("download");
  const filename = `${String(resume.title || "resume").replace(/[^\w-]+/g, "_")}.pdf`;
  return new NextResponse(pdf, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${filename}"`,
      "Cache-Control": "private, max-age=60",
    },
  });
}
