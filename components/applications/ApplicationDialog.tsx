"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CopyPlus, ExternalLink, Loader2, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import { Field } from "@/components/layout/my-resume/FormParts";
import { duplicateResume, updateResume } from "@/lib/actions/resume.actions";
import {
  APPLICATION_STATUSES,
  ApplicationStatus,
  JobApplication,
  STATUS_META,
  today,
} from "@/lib/applications";
import { analyzeKeywords } from "@/lib/resume/analyzer";
import { cn } from "@/lib/utils";

type Draft = Omit<JobApplication, "_id" | "order" | "history" | "createdAt" | "updatedAt">;

const BLANK: Draft = {
  company: "", role: "", status: "saved", url: "", location: "", salary: "", notes: "",
  jobDescription: "", resumeId: "", matchScore: null, appliedAt: "", followUpAt: "",
};

const selectClass =
  "h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus-visible:border-slate-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-900/[0.06]";

export default function ApplicationDialog({
  open,
  onOpenChange,
  application,
  initialStatus = "saved",
  resumes,
  onSave,
  onDelete,
  onResumesChanged,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  /** Editing this one, or null to add a new job. */
  application: JobApplication | null;
  initialStatus?: ApplicationStatus;
  resumes: any[];
  /** Resolves to an error message, or null when saved. */
  onSave: (draft: Draft) => Promise<string | null>;
  onDelete: (app: JobApplication) => void;
  onResumesChanged: () => Promise<void>;
}) {
  const { toast } = useToast();
  const [d, setD] = useState<Draft>(BLANK);
  const [busy, setBusy] = useState<"save" | "tailor" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setBusy(null);
    if (application) {
      setD(Object.fromEntries(Object.keys(BLANK).map((k) => [k, (application as any)[k] ?? (BLANK as any)[k]])) as Draft);
    } else {
      setD({ ...BLANK, status: initialStatus, appliedAt: initialStatus === "applied" ? today() : "" });
    }
  }, [open, application, initialStatus]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setD((p) => ({ ...p, [key]: value }));

  const resume = resumes.find((r) => r.resumeId === d.resumeId);
  const match = useMemo(
    () =>
      resume && resume.kind !== "latex" && d.jobDescription.trim().length > 80
        ? analyzeKeywords(resume, d.jobDescription)
        : null,
    [resume, d.jobDescription]
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!d.company.trim() || !d.role.trim()) return setError("Add a company and a role.");
    setBusy("save");
    const problem = await onSave({ ...d, matchScore: match?.score ?? null });
    setBusy(null);
    if (problem) setError(problem);
    else onOpenChange(false);
  };

  /** Copies the chosen resume for this job and links the copy. */
  const tailor = async () => {
    if (!resume) return;
    setBusy("tailor");
    const r = await duplicateResume(resume.resumeId, `${d.role || resume.title} — ${d.company || "Tailored"}`);
    if (!r.success) {
      setBusy(null);
      toast({ title: "Couldn't copy that resume", description: r.error, variant: "destructive" });
      return;
    }
    const { resumeId } = JSON.parse(r.data!);
    if (d.jobDescription) await updateResume({ resumeId, updates: { targetJobDescription: d.jobDescription } });
    await onResumesChanged();
    set("resumeId", resumeId);
    setBusy(null);
    toast({ title: "Copy made and linked", description: "Save this job, then open the copy to tailor it." });
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !busy && onOpenChange(v)}>
      <DialogContent className="flex max-h-[92vh] w-[calc(100vw-2rem)] max-w-3xl flex-col gap-0 p-0">
        <DialogHeader className="border-b border-slate-200 px-6 py-5">
          <DialogTitle className="text-xl font-normal tracking-[-0.02em]">
            {application ? `${application.role} at ${application.company}` : "Add a job"}
          </DialogTitle>
          <DialogDescription>
            {application
              ? `Added ${new Date(application.createdAt).toLocaleDateString([], { day: "numeric", month: "long" })}`
              : "Only the company and role are needed. Fill in the rest as you go."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-5">
            <div role="radiogroup" aria-label="Stage" className="flex flex-wrap gap-1.5">
              {APPLICATION_STATUSES.map((s) => (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={d.status === s}
                  onClick={() =>
                    setD((p) => ({ ...p, status: s, appliedAt: p.appliedAt || (s === "applied" ? today() : "") }))
                  }
                  className={cn(
                    "flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm transition-colors",
                    d.status === s
                      ? "border-slate-900 bg-slate-900 text-slate-50"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-400"
                  )}
                >
                  <span className={cn("size-2 rounded-full", STATUS_META[s].dot)} /> {STATUS_META[s].label}
                </button>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Company">
                {(id) => <Input id={id} autoFocus={!application} value={d.company} onChange={(e) => set("company", e.target.value)} />}
              </Field>
              <Field label="Role">{(id) => <Input id={id} value={d.role} onChange={(e) => set("role", e.target.value)} />}</Field>
              <Field label="Job link" className="sm:col-span-2">
                {(id) => (
                  <div className="flex gap-2">
                    <Input id={id} inputMode="url" placeholder="https://…" value={d.url} onChange={(e) => set("url", e.target.value)} />
                    {/^https?:\/\//i.test(d.url) && (
                      <Button asChild variant="outline" size="icon" className="shrink-0">
                        <a href={d.url} target="_blank" rel="noopener noreferrer" aria-label="Open job post">
                          <ExternalLink className="size-4" />
                        </a>
                      </Button>
                    )}
                  </div>
                )}
              </Field>
              <Field label="Location">{(id) => <Input id={id} value={d.location} onChange={(e) => set("location", e.target.value)} />}</Field>
              <Field label="Salary">{(id) => <Input id={id} value={d.salary} onChange={(e) => set("salary", e.target.value)} />}</Field>
              <Field label="Applied on">
                {(id) => <Input id={id} type="date" value={d.appliedAt} onChange={(e) => set("appliedAt", e.target.value)} />}
              </Field>
              <Field label="Follow up on">
                {(id) => <Input id={id} type="date" value={d.followUpAt} onChange={(e) => set("followUpAt", e.target.value)} />}
              </Field>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
                <Field label="Resume you're using">
                  {(id) => (
                    <select id={id} value={d.resumeId} onChange={(e) => set("resumeId", e.target.value)} className={selectClass}>
                      <option value="">Not chosen yet</option>
                      {resumes.map((r) => (
                        <option key={r.resumeId} value={r.resumeId}>
                          {r.title}
                          {r.kind === "latex" ? " (LaTeX)" : ""}
                        </option>
                      ))}
                    </select>
                  )}
                </Field>
                {resume && (
                  <div className="flex gap-2">
                    <Button type="button" variant="outline" onClick={tailor} disabled={!!busy}>
                      {busy === "tailor" ? <Loader2 className="size-4 animate-spin" /> : <CopyPlus className="size-4" />}
                      Copy to tailor
                    </Button>
                    <Button asChild variant="ghost">
                      <Link href={`/my-resume/${resume.resumeId}/${resume.kind === "latex" ? "latex" : "edit"}`}>
                        Open <ArrowUpRight className="size-4" />
                      </Link>
                    </Button>
                  </div>
                )}
              </div>
              <Field label="Job description" className="mt-4">
                {(id) => (
                  <Textarea
                    id={id}
                    className="min-h-[120px]"
                    placeholder="Paste the job post. You'll see how well your resume matches it."
                    value={d.jobDescription}
                    onChange={(e) => set("jobDescription", e.target.value)}
                  />
                )}
              </Field>
              {match && (
                <div className="mt-4 animate-fade-up">
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl tabular-nums tracking-tight">{match.score}%</span>
                    <span className="text-sm text-slate-500">keyword match with &ldquo;{resume.title}&rdquo;</span>
                  </div>
                  {match.missing.length > 0 && (
                    <p className="mt-2 text-sm text-slate-600">
                      Not in your resume: {match.missing.slice(0, 8).map((k) => k.keyword).join(", ")}
                    </p>
                  )}
                </div>
              )}
            </div>

            <Field label="Notes">
              {(id) => (
                <Textarea
                  id={id}
                  className="min-h-[100px]"
                  placeholder="People you spoke to, questions they asked, what to mention next time…"
                  value={d.notes}
                  onChange={(e) => set("notes", e.target.value)}
                />
              )}
            </Field>

            {application && application.history?.length > 1 && (
              <div>
                <p className="text-sm font-medium text-slate-700">Timeline</p>
                <ol className="mt-2 space-y-1.5 text-sm text-slate-600">
                  {application.history.map((h, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <span className={cn("size-2 rounded-full", STATUS_META[h.status]?.dot)} />
                      {STATUS_META[h.status]?.label}
                      <span className="text-slate-400">
                        {new Date(h.at).toLocaleDateString([], { day: "numeric", month: "short" })}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-slate-200 px-6 py-4">
            {application ? (
              <Button
                type="button"
                variant="ghost"
                className="text-slate-500 hover:text-red-600"
                onClick={() => {
                  onDelete(application);
                  onOpenChange(false);
                }}
              >
                <Trash2 className="size-4" /> Delete
              </Button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-3">
              {error && (
                <p role="alert" className="text-sm text-red-600">
                  {error}
                </p>
              )}
              <Button type="submit" disabled={!!busy}>
                {busy === "save" && <Loader2 className="size-4 animate-spin" />}
                {application ? "Save changes" : "Add job"}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
