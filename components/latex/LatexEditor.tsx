"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CloudOff,
  Download,
  FileCode2,
  History,
  Loader2,
  Play,
  Sparkles,
  Wand2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import { FormProvider, useFormContext } from "@/lib/context/FormProvider";
import { fetchUserResumes, updateResume } from "@/lib/actions/resume.actions";
import { fixLatexErrors } from "@/lib/actions/ai.actions";
import { BLANK_LATEX, LATEX_TEMPLATES, SAMPLE_RESUME, getLatexTemplate } from "@/lib/latex/templates";
import { downloadFile } from "@/components/studio/shared";
import { visibleData } from "@/lib/resume/sections";
import { cn } from "@/lib/utils";
import type { CodeEditorHandle } from "./CodeEditor";
import { patchResume } from "@/lib/resume/save";
import VersionHistory from "@/components/versions/VersionHistory";
import LoadError from "@/components/common/LoadError";
import { AI_OFF, useAiStatus } from "@/lib/useAiStatus";

const CodeEditor = dynamic(() => import("./CodeEditor"), {
  ssr: false,
  loading: () => <div className="h-full skeleton" />,
});

type CompileError = { line: number | null; message: string };
type Status = "idle" | "compiling" | "ok" | "error";

export async function compileLatex(source: string) {
  const res = await fetch("/api/latex/compile", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ source }),
  });
  if (res.ok) return { pdf: await res.blob() } as const;
  const j = await res.json().catch(() => ({}));
  return {
    error: (j?.error as string) ?? "Compilation failed",
    errors: (j?.errors as CompileError[]) ?? [],
    log: (j?.log as string) ?? "",
  } as const;
}

function Inner({ resumeId }: { resumeId: string }) {
  const { formData, isLoaded, loadError, reload, setFields } = useFormContext();
  // Without the saved document there is nothing to edit, and nothing may be saved over it.
  const ready = isLoaded && !loadError;
  const { off: aiOff } = useAiStatus();
  const { toast } = useToast();
  const editorRef = useRef<CodeEditorHandle>(null);

  const [source, setSource] = useState<string>("");
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<CompileError[]>([]);
  const [log, setLog] = useState("");
  const [showLog, setShowLog] = useState(false);
  const [autoCompile, setAutoCompile] = useState(true);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "dirty" | "error">("saved");
  const [fixing, setFixing] = useState(false);
  const [fillOpen, setFillOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  /** Small screens show one side at a time. */
  const [pane, setPane] = useState<"code" | "pdf">("code");

  const lastCompiled = useRef("");
  const pdfBlob = useRef<Blob | null>(null);

  // Load initial source once the resume arrives.
  useEffect(() => {
    if (!ready) return;
    const hasData = formData?.firstName || formData?.experience?.length;
    setSource(
      formData?.latexSource ||
        getLatexTemplate(formData?.latexTemplate).build(hasData ? visibleData(formData) : SAMPLE_RESUME)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const compile = useCallback(
    async (src: string) => {
      if (!src.trim()) return;
      lastCompiled.current = src;
      setStatus("compiling");
      const r = await compileLatex(src);
      if ("pdf" in r && r.pdf) {
        pdfBlob.current = r.pdf;
        setPdfUrl((old) => {
          if (old) URL.revokeObjectURL(old);
          return URL.createObjectURL(r.pdf);
        });
        setErrors([]);
        setLog("");
        setStatus("ok");
      } else if ("error" in r) {
        setErrors(r.errors.length ? r.errors : [{ line: null, message: r.error ?? "Compilation failed" }]);
        setLog(r.log);
        setStatus("error");
      }
    },
    []
  );

  const save = useCallback(
    async (src: string) => {
      setSaveState("saving");
      const r = await patchResume(resumeId, { latexSource: src }).catch(() => ({ success: false as const, error: "Offline" }));
      setSaveState(r.success ? "saved" : "error");
      if (r.success) setFields({ latexSource: src });
      return r.success;
    },
    [resumeId, setFields]
  );

  // First compile.
  useEffect(() => {
    if (source && !lastCompiled.current) compile(source);
  }, [source, compile]);

  // Debounced autosave + auto-compile.
  useEffect(() => {
    if (!source || !ready) return;
    if (source === (formData?.latexSource ?? "")) return;
    setSaveState("dirty");
    const s = setTimeout(() => save(source), 1500);
    const c = autoCompile && source !== lastCompiled.current ? setTimeout(() => compile(source), 2500) : null;
    return () => {
      clearTimeout(s);
      if (c) clearTimeout(c);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, autoCompile]);

  // Leaving within the 1.5s autosave delay must not lose the last edits.
  const live = useRef({ source, saved: "" });
  live.current = { source, saved: formData?.latexSource ?? "" };
  useEffect(() => {
    const dirty = () => !!live.current.source && live.current.source !== live.current.saved;
    const warn = (e: BeforeUnloadEvent) => {
      if (!dirty()) return;
      save(live.current.source);
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      if (dirty()) patchResume(resumeId, { latexSource: live.current.source }).catch(() => {});
    };
  }, [resumeId, save]);

  const saveAndCompile = () => {
    save(source);
    compile(source);
  };

  const aiFix = async () => {
    if (aiOff) return void toast(AI_OFF);
    setFixing(true);
    const r = await fixLatexErrors({ source, errors: errors.map((e) => (e.line ? `line ${e.line}: ` : "") + e.message) });
    setFixing(false);
    if (!r.success) {
      toast({ title: "AI fix unavailable", description: r.error, variant: "destructive" });
      return;
    }
    setSource(r.data.source);
    compile(r.data.source);
    toast({ title: "Applied AI fix", description: r.data.explanation || "Press Ctrl+Z in the editor to undo." });
  };

  const baseName = (formData?.title || "resume").replace(/[^\w-]+/g, "_");

  if (!isLoaded) {
    return <div className="mx-6 h-[75vh] rounded-2xl skeleton" />;
  }
  if (loadError) {
    return <LoadError title="We couldn't load your document." text="Your LaTeX is safe and unchanged. Check your connection and try again." onRetry={reload} />;
  }

  return (
    <div className="flex h-[calc(100dvh-64px)] flex-col">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-y border-slate-200 bg-white px-4 py-2.5 backdrop-blur-xl">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/dashboard" className="text-slate-500 hover:text-slate-900" aria-label="Back to dashboard">
            <ArrowLeft className="size-4" />
          </Link>
          <FileCode2 className="size-4 text-sky-600" />
          <span className="truncate text-sm font-medium text-slate-900">{formData?.title}</span>
          <span className="chip">LaTeX</span>
          {saveState === "error" ? (
            <button
              type="button"
              onClick={() => save(source)}
              className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-red-50 px-2.5 py-1 text-xs text-red-700 hover:bg-red-100"
            >
              <CloudOff className="size-3.5" /> Not saved. Retry
            </button>
          ) : (
            <span role="status" className="whitespace-nowrap text-xs text-slate-500">
              {saveState === "saved" ? "Saved" : "Saving…"}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => setFillOpen(true)}>
            <Wand2 className="size-4" /> Templates & data
          </Button>
          <Button size="icon" variant="ghost" className="size-9" onClick={() => setHistoryOpen(true)} aria-label="Version history" title="Version history">
            <History className="size-4" />
          </Button>
          <label className="flex cursor-pointer items-center gap-2 px-2 text-xs text-slate-600 max-sm:hidden">
            <input
              type="checkbox"
              checked={autoCompile}
              onChange={(e) => setAutoCompile(e.target.checked)}
              className="accent-sky-600"
            />
            Auto-compile
          </label>
          <Button size="sm" onClick={saveAndCompile} disabled={status === "compiling"} title="Ctrl/Cmd + S">
            {status === "compiling" ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />}
            Recompile
          </Button>
          <Button size="sm" variant="outline" onClick={() => downloadFile(`${baseName}.tex`, source, "application/x-tex")}>
            <Download className="size-4" /> .tex
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!pdfBlob.current}
            onClick={() => {
              if (!pdfBlob.current) return;
              const a = document.createElement("a");
              a.href = URL.createObjectURL(pdfBlob.current);
              a.download = `${baseName}.pdf`;
              a.click();
              URL.revokeObjectURL(a.href);
            }}
          >
            <Download className="size-4" /> PDF
          </Button>
        </div>
      </div>

      <div role="group" aria-label="Switch view" className="flex gap-1 border-b border-slate-200 bg-white p-1.5 lg:hidden">
        {(
          [
            ["code", "Code"],
            ["pdf", "PDF"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={pane === id}
            onClick={() => setPane(id)}
            className={cn(
              "flex flex-1 items-center justify-center gap-1.5 rounded-full py-1.5 text-[13px] transition-colors",
              pane === id ? "bg-slate-900 text-slate-50" : "text-slate-600"
            )}
          >
            {label}
            {id === "code" && status === "error" && <span className="size-1.5 rounded-full bg-red-500" aria-label="has errors" />}
          </button>
        ))}
      </div>

      {/* Split view */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-2">
        <div className={cn("flex min-h-0 min-w-0 flex-col border-r border-slate-200/80", pane === "pdf" && "max-lg:hidden")}>
          <div className="min-h-0 flex-1">
            <CodeEditor ref={editorRef} value={source} onChange={setSource} onSave={saveAndCompile} />
          </div>

          {status === "error" && (
            <div className="max-h-[38%] overflow-auto border-t border-red-200 bg-red-50/90 p-3 text-sm backdrop-blur-md">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="flex items-center gap-2 font-medium text-red-700">
                  <AlertTriangle className="size-4" /> {errors.length} compile error{errors.length === 1 ? "" : "s"}
                </p>
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" onClick={() => setShowLog(!showLog)}>
                    {showLog ? "Hide" : "Raw"} log
                  </Button>
                  <Button size="sm" onClick={aiFix} disabled={fixing}>
                    {fixing ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
                    Fix with AI
                  </Button>
                </div>
              </div>
              <ul className="space-y-1 font-resume-mono text-xs">
                {errors.map((e, i) => (
                  <li key={i}>
                    <button
                      type="button"
                      disabled={!e.line}
                      onClick={() => e.line && editorRef.current?.goToLine(e.line)}
                      className="text-left text-red-800 hover:text-red-950 disabled:cursor-default"
                    >
                      {e.line && <span className="mr-2 font-semibold text-red-600 underline">line {e.line}</span>}
                      {e.message}
                    </button>
                  </li>
                ))}
              </ul>
              {showLog && (
                <pre className="mt-3 max-h-60 overflow-auto whitespace-pre-wrap rounded-lg bg-white/80 p-2 text-[11px] text-slate-700">{log}</pre>
              )}
            </div>
          )}
        </div>

        <div className={cn("relative min-h-0 bg-slate-200/60", pane === "code" && "max-lg:hidden")}>
          {pdfUrl ? (
            <iframe
              key={pdfUrl}
              src={`${pdfUrl}#toolbar=0&navpanes=0&view=FitH`}
              title="Compiled resume PDF"
              className="size-full"
            />
          ) : (
            <div className="flex size-full items-center justify-center text-sm text-slate-500">
              {status === "error" ? "Fix the errors to see your PDF." : "Compiling your first preview…"}
            </div>
          )}
          <span
            className={cn(
              "absolute right-3 top-3 flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold",
              status === "compiling" && "bg-white/85 text-slate-800",
              status === "ok" && "bg-emerald-50/90 text-emerald-700 border border-emerald-200",
              status === "error" && "bg-red-50/90 text-red-700 border border-red-200",
              status === "idle" && "hidden"
            )}
          >
            {status === "compiling" ? (
              <>
                <Loader2 className="size-3 animate-spin" /> Compiling
              </>
            ) : status === "ok" ? (
              <>
                <Check className="size-3" /> Up to date
              </>
            ) : (
              "Errors"
            )}
          </span>
        </div>
      </div>

      <VersionHistory
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        resumeId={resumeId}
        current={{ ...formData, latexSource: source }}
        latex
        flush={() => save(source)}
        onRestore={(fields) => {
          setSource(fields.latexSource);
          compile(fields.latexSource);
        }}
      />

      <TemplateDataDialog
        open={fillOpen}
        onOpenChange={setFillOpen}
        currentTemplate={formData?.latexTemplate}
        onApply={(src, templateId) => {
          setSource(src);
          setFields({ latexTemplate: templateId });
          updateResume({ resumeId, updates: { latexTemplate: templateId } });
          compile(src);
        }}
      />
    </div>
  );
}

/** Regenerate the LaTeX from a template using data from one of your resumes. */
function TemplateDataDialog({
  open,
  onOpenChange,
  currentTemplate,
  onApply,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  currentTemplate?: string;
  onApply: (source: string, templateId: string) => void;
}) {
  const [resumes, setResumes] = useState<any[] | null>(null);
  const [templateId, setTemplateId] = useState(currentTemplate ?? LATEX_TEMPLATES[0].id);
  const [sourceId, setSourceId] = useState<string>("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open || resumes) return;
    fetchUserResumes()
      .then((r) => {
        const list = JSON.parse(r).filter((x: any) => x.kind !== "latex" && (x.firstName || x.experience?.length));
        setResumes(list);
        setFailed(false);
        if (list[0]) setSourceId(list[0].resumeId);
      })
      .catch(() => setFailed(true)); // Reopening the dialog tries again.
  }, [open, resumes]);

  const source = resumes?.find((r) => r.resumeId === sourceId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Templates & data</DialogTitle>
          <DialogDescription className="text-slate-600">
            Rebuild this document from a template, filled with the content of one of your resumes. This replaces the
            current code (you can undo with Ctrl+Z).
          </DialogDescription>
        </DialogHeader>

        <p className="eyebrow mt-2">Template</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {LATEX_TEMPLATES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTemplateId(t.id)}
              className={cn(
                "rounded-xl border p-2 text-left transition",
                templateId === t.id ? "border-sky-500 bg-sky-50/80 ring-1 ring-sky-500/30" : "border-slate-200/80 bg-white/60 hover:border-slate-300"
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/templates/latex-${t.id}.png`} alt="" className="mb-2 aspect-[1/1.2] w-full rounded-lg bg-white object-cover object-top" />
              <span className="text-sm text-slate-900">{t.name}</span>
            </button>
          ))}
        </div>

        <p className="eyebrow mt-4">Fill with content from</p>
        {failed ? (
          <p className="text-sm text-red-700">
            We couldn&apos;t load your resumes. Close this and open it again to retry, or continue with sample content.
          </p>
        ) : resumes === null ? (
          <div className="h-10 rounded-xl skeleton" />
        ) : resumes.length === 0 ? (
          <p className="text-sm text-slate-500">
            No form-based resumes yet — the template will use sample content you can edit.
          </p>
        ) : (
          <select
            value={sourceId}
            onChange={(e) => setSourceId(e.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200/80 bg-white/80 px-3 text-sm text-slate-900 backdrop-blur-md"
          >
            {resumes.map((r) => (
              <option key={r.resumeId} value={r.resumeId}>
                {r.title}
              </option>
            ))}
            <option value="">— Sample content —</option>
          </select>
        )}

        <div className="mt-4 flex justify-between gap-2">
          <Button variant="ghost" onClick={() => { onApply(BLANK_LATEX, "blank"); onOpenChange(false); }}>
            Start blank
          </Button>
          <Button
            onClick={() => {
              const tpl = getLatexTemplate(templateId);
              onApply(tpl.build(source ? visibleData(source) : SAMPLE_RESUME), tpl.id);
              onOpenChange(false);
            }}
          >
            Generate LaTeX
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

const LatexEditor = ({ resumeId }: { resumeId: string }) => (
  <FormProvider params={{ id: resumeId }}>
    <Inner resumeId={resumeId} />
  </FormProvider>
);

export default LatexEditor;
