"use client";

import React, { useMemo, useRef, useState } from "react";
import { Briefcase, Check, CopyPlus, FileText, Loader2, Plus, Target } from "lucide-react";
import { useRouter } from "next-nprogress-bar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ToastAction } from "@/components/ui/toast";
import { useToast } from "@/components/ui/use-toast";
import { analyzeJobMatch, JobMatchReport } from "@/lib/actions/ai.actions";
import { createApplication } from "@/lib/actions/application.actions";
import { duplicateResume, updateResume } from "@/lib/actions/resume.actions";
import { useFormContext } from "@/lib/context/FormProvider";
import { newId } from "@/lib/id";
import { analyzeKeywords, KeywordResult } from "@/lib/resume/analyzer";
import { resumeToPlainText } from "@/lib/resume/format";
import { AI_OFF, useAiStatus } from "@/lib/useAiStatus";
import { Card, CopyButton, EmptyState, Gauge, Skeleton } from "./shared";
import { useStudio, useStudioState } from "./StudioContext";

const MIN_LENGTH = 80;

/** "usability testing" → "Usability testing"; names like "GraphQL" stay as written. */
const asSkill = (label: string) => (label === label.toLowerCase() ? label[0].toUpperCase() + label.slice(1) : label);

const JobMatchTab = () => {
  const { formData, setFields, flush } = useFormContext();
  const { resumeId, job, setJob, openTab } = useStudio();
  const { off: aiOff } = useAiStatus();
  const { toast } = useToast();
  const router = useRouter();

  /** The post the results on screen are about; the text box may have moved on. */
  const [analyzed, setAnalyzed] = useStudioState<string>("analyzed", formData?.targetJobDescription ?? "");
  const [ai, setAi] = useStudioState<JobMatchReport | null>("match", null);
  const [aiLoading, setAiLoading] = useState(false);
  const [busy, setBusy] = useState<"apply" | "copy" | "track" | null>(null);

  const latest = useRef(formData);
  latest.current = formData;

  const keywords = useMemo(
    () => (analyzed.trim().length >= MIN_LENGTH ? analyzeKeywords(formData, analyzed, job.company) : null),
    [formData, analyzed, job.company]
  );
  const fail = (title: string, description?: string) => toast({ title, description, variant: "destructive" });

  const run = async () => {
    const jd = job.jd.trim();
    if (jd.length < MIN_LENGTH) return fail("Paste the full job post", "A few sentences are needed for a useful match.");
    setAnalyzed(jd);
    setAi(null);
    setFields({ targetJobDescription: jd });
    flush();
    if (aiOff) return;

    setAiLoading(true);
    const r = await analyzeJobMatch({ resumeText: resumeToPlainText(formData), jobDescription: jd });
    setAiLoading(false);
    if (r.success) setAi(r.data);
    else fail("No recruiter review this time", `${r.error} Your keyword score is ready.`);
  };

  const addSkill = async (k: KeywordResult) => {
    const skill = { _id: newId(), name: asSkill(k.label), rating: 3 };
    setFields({ skills: [...(latest.current?.skills ?? []), skill] }, `skill:${skill._id}`);
    if (!(await flush())) return fail(`${skill.name} isn't saved yet`, "We'll keep trying. Check your connection.");
    toast({
      title: `${skill.name} added to your skills`,
      description: "Set your level in the editor.",
      action: (
        <ToastAction
          altText={`Remove ${skill.name}`}
          onClick={() => {
            setFields({ skills: (latest.current?.skills ?? []).filter((s: any) => s._id !== skill._id) }, `undo:${skill._id}`);
            flush();
          }}
        >
          Undo
        </ToastAction>
      ),
    });
  };

  const applySummary = async () => {
    if (!ai?.tailoredSummary) return;
    const before = formData?.summary ?? "";
    setBusy("apply");
    setFields({ summary: ai.tailoredSummary }, "summary:tailored");
    const ok = await flush();
    setBusy(null);
    if (!ok) return fail("Your new summary isn't saved yet", "We'll keep trying. Check your connection.");
    toast({
      title: "Summary replaced",
      action: (
        <ToastAction
          altText="Put the old summary back"
          onClick={() => {
            setFields({ summary: before }, "summary:undo");
            flush();
          }}
        >
          Undo
        </ToastAction>
      ),
    });
  };

  /** Saves this job to the applications board, linked to this resume. */
  const track = async () => {
    if (!job.company.trim() || !job.role.trim()) return fail("Add the company and role first");
    setBusy("track");
    const r = await createApplication({
      company: job.company,
      role: job.role,
      status: "saved",
      resumeId,
      jobDescription: analyzed,
      matchScore: keywords?.score ?? null,
    }).catch(() => null);
    setBusy(null);
    if (!r?.success) return fail("Couldn't save that job", r?.error ?? "Check your connection and try again.");
    toast({
      title: `${job.company} saved to your applications`,
      action: (
        <ToastAction altText="Open the board" onClick={() => router.push("/applications")}>
          Open
        </ToastAction>
      ),
    });
  };

  /** Copies the resume for this job, with the tailored summary if there is one. */
  const tailoredCopy = async () => {
    setBusy("copy");
    const title = `${formData?.title ?? "Resume"} – ${job.company.trim() || job.role.trim() || "Tailored"}`;
    const r = (await flush()) ? await duplicateResume(resumeId, title).catch(() => null) : null;
    if (!r?.success) {
      setBusy(null);
      return fail("Couldn't make a copy", r?.error ?? "Check your connection and try again.");
    }
    const { resumeId: copyId } = JSON.parse((r as { data: string }).data);
    await updateResume({
      resumeId: copyId,
      updates: { targetJobDescription: analyzed, ...(ai?.tailoredSummary ? { summary: ai.tailoredSummary } : {}) },
    });
    toast({ title: "You're editing the copy", description: title });
    router.push(`/my-resume/${copyId}/edit`);
  };

  const total = keywords ? keywords.matched.length + keywords.missing.length : 0;

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,400px)_1fr]">
      <Card title="The job">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            run();
          }}
        >
          <div className="grid grid-cols-2 gap-2">
            <Input placeholder="Company" aria-label="Company" value={job.company} onChange={(e) => setJob({ company: e.target.value })} />
            <Input placeholder="Role" aria-label="Role" value={job.role} onChange={(e) => setJob({ role: e.target.value })} />
          </div>
          <Textarea
            value={job.jd}
            onChange={(e) => setJob({ jd: e.target.value })}
            aria-label="Job post"
            placeholder="Paste the whole job post here"
            className="min-h-[220px] leading-relaxed xl:min-h-[320px]"
          />
          <Button type="submit" disabled={aiLoading} className="w-full">
            {aiLoading && <Loader2 className="size-4 animate-spin" />}
            {keywords && analyzed === job.jd.trim() ? "Check again" : "Check my match"}
          </Button>
        </form>
      </Card>

      <div className="min-w-0 space-y-5">
        {!keywords ? (
          <EmptyState
            icon={<Target className="size-6" strokeWidth={1.5} />}
            title="How well do you fit?"
            text="Paste a job post to see which of its key terms your resume already covers, and which are missing."
          />
        ) : (
          <>
            <Card>
              <div className="grid gap-6 md:grid-cols-2 md:divide-x md:divide-slate-200">
                <div className="flex items-center gap-5">
                  <Gauge value={keywords.score} size={92} />
                  <div>
                    <p className="text-[15px] text-slate-900">Keyword coverage</p>
                    <p className="mt-0.5 text-sm text-slate-600">
                      Your resume has {keywords.matched.length} of the {total} key terms.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-5 md:pl-6">
                  {ai ? (
                    <Gauge value={ai.score} size={92} />
                  ) : (
                    <div className="flex size-[92px] shrink-0 items-center justify-center rounded-full border border-dashed border-slate-300 text-slate-400">
                      {aiLoading ? <Loader2 className="size-5 animate-spin" /> : "–"}
                    </div>
                  )}
                  <div>
                    <p className="text-[15px] text-slate-900">Recruiter view</p>
                    <p className="mt-0.5 text-sm text-slate-600">
                      {aiLoading
                        ? "Reading your resume the way a recruiter would…"
                        : ai?.verdict || (aiOff ? `${AI_OFF.title}. ${AI_OFF.description}` : "Check the match to get a second opinion from AI.")}
                    </p>
                  </div>
                </div>
              </div>
              <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-200 pt-5">
                <Button size="sm" onClick={tailoredCopy} disabled={!!busy}>
                  {busy === "copy" ? <Loader2 className="size-3.5 animate-spin" /> : <CopyPlus className="size-3.5" />}
                  Make a copy for this job
                </Button>
                <Button size="sm" variant="outline" onClick={track} disabled={!!busy}>
                  {busy === "track" ? <Loader2 className="size-3.5 animate-spin" /> : <Briefcase className="size-3.5" />}
                  Track this job
                </Button>
                <Button size="sm" variant="outline" onClick={() => openTab("cover")}>
                  <FileText className="size-3.5" /> Write a cover letter
                </Button>
              </div>
            </Card>

            <Card title="Key terms in this post">
              {keywords.missing.length > 0 && (
                <>
                  <p className="text-sm text-slate-600">
                    <span className="text-slate-900">Missing.</span> Click one to add it to your skills, if it&apos;s true for you.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {keywords.missing.map((k) => (
                      <button
                        key={k.keyword}
                        type="button"
                        onClick={() => addSkill(k)}
                        aria-label={`Add ${k.label} to your skills`}
                        className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white py-1 pl-2 pr-3 text-[13px] text-slate-900 transition-colors hover:border-slate-900"
                      >
                        <Plus className="size-3 text-slate-500" /> {k.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {keywords.matched.length > 0 && (
                <>
                  <p className={`text-sm text-slate-900 ${keywords.missing.length ? "mt-6" : ""}`}>Already covered</p>
                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {keywords.matched.map((k) => (
                      <li key={k.keyword} className="inline-flex items-center gap-1 rounded-full bg-emerald-50 py-1 pl-2 pr-3 text-[13px] text-emerald-800">
                        <Check className="size-3" /> {k.label}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </Card>

            {aiLoading && (
              <Card title="Recruiter view">
                <Skeleton lines={6} />
              </Card>
            )}

            {ai && (
              <>
                <div className="grid gap-5 md:grid-cols-2">
                  <Points title="What works" items={ai.strengths} dot="bg-emerald-600" />
                  <Points title="What's missing" items={ai.gaps} dot="bg-amber-500" />
                </div>

                {ai.suggestions.length > 0 && (
                  <Card title="What to change">
                    <ol className="-my-3 divide-y divide-slate-200">
                      {ai.suggestions.map((s, i) => (
                        <li key={i} className="grid gap-1 py-3 text-sm sm:grid-cols-[110px_1fr] sm:gap-4">
                          <span className="text-slate-500">{s.section}</span>
                          <span className="leading-relaxed text-slate-900">{s.advice}</span>
                        </li>
                      ))}
                    </ol>
                  </Card>
                )}

                {ai.tailoredSummary && (
                  <Card title="A summary for this job" action={<CopyButton text={ai.tailoredSummary} />}>
                    <p className="leading-relaxed text-slate-700">{ai.tailoredSummary}</p>
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <Button size="sm" variant="outline" disabled={!!busy || formData?.summary === ai.tailoredSummary} onClick={applySummary}>
                        {busy === "apply" && <Loader2 className="size-3.5 animate-spin" />}
                        {formData?.summary === ai.tailoredSummary ? "In your resume" : "Use in this resume"}
                      </Button>
                      <span className="text-xs text-slate-500">Copies made for this job get it automatically.</span>
                    </div>
                  </Card>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
};

function Points({ title, items, dot }: { title: string; items: string[]; dot: string }) {
  if (!items.length) return null;
  return (
    <Card title={title}>
      <ul className="space-y-2.5 text-sm leading-relaxed text-slate-700">
        {items.map((s, i) => (
          <li key={i} className="flex gap-3">
            <span className={`mt-2 size-1.5 shrink-0 rounded-full ${dot}`} />
            {s}
          </li>
        ))}
      </ul>
    </Card>
  );
}

export default JobMatchTab;
