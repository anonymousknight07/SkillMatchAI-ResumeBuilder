import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { summariseLog } from "@/lib/latex/log";

/**
 * Compiles LaTeX to PDF through a LaTeX-on-HTTP server
 * (https://github.com/YtoTech/latex-on-http — open source, full TeX Live).
 *
 * Defaults to the public instance; set LATEX_COMPILE_URL to a self-hosted one
 * (see the project README for its Docker image) so resumes never leave your servers.
 */
const COMPILE_URL =
  process.env.LATEX_COMPILE_URL?.trim() || "https://latex.ytotech.com/builds/sync";

const MAX_SOURCE = 200_000;
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = Number(process.env.LATEX_RATE_LIMIT_PER_MINUTE ?? 20);
const hits = new Map<string, number[]>();

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const { userId } = auth();
  if (!userId) return NextResponse.json({ error: "Sign in to compile." }, { status: 401 });

  const now = Date.now();
  const recent = (hits.get(userId) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    return NextResponse.json({ error: "Too many compiles — wait a few seconds." }, { status: 429 });
  }
  recent.push(now);
  hits.set(userId, recent);

  let source = "";
  let compiler = "pdflatex";
  try {
    const body = await req.json();
    source = String(body?.source ?? "");
    if (["pdflatex", "xelatex", "lualatex"].includes(body?.compiler)) compiler = body.compiler;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!source.trim()) return NextResponse.json({ error: "Nothing to compile." }, { status: 400 });
  if (source.length > MAX_SOURCE) {
    return NextResponse.json({ error: "Document is too large." }, { status: 413 });
  }

  let res: Response;
  try {
    res = await fetch(COMPILE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ compiler, resources: [{ main: true, content: source }] }),
      signal: AbortSignal.timeout(Number(process.env.LATEX_TIMEOUT_MS ?? 60_000)),
      cache: "no-store",
    });
  } catch (e) {
    console.error("[latex] compile service unreachable", e);
    return NextResponse.json(
      { error: "The LaTeX compiler is unreachable right now. Try again shortly." },
      { status: 502 }
    );
  }

  if (res.ok && res.headers.get("content-type")?.includes("pdf")) {
    const pdf = await res.arrayBuffer();
    return new NextResponse(pdf, {
      status: 200,
      headers: { "Content-Type": "application/pdf", "Cache-Control": "no-store" },
    });
  }

  // Compilation error → return a readable summary + the full log.
  const text = await res.text();
  let log = text;
  try {
    const json = JSON.parse(text);
    log = Object.values(json?.log_files ?? {}).join("\n") || json?.error || text;
  } catch {
    /* not JSON */
  }
  return NextResponse.json(
    { error: "Compilation failed", errors: summariseLog(log), log: log.slice(-20_000) },
    { status: 422 }
  );
}
