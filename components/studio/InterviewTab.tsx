"use client";

import React, { useState } from "react";
import { ChevronDown, Loader2, MessagesSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { generateInterviewPrep, InterviewQuestion } from "@/lib/actions/ai.actions";
import { resumeToPlainText } from "@/lib/resume/format";
import { useFormContext } from "@/lib/context/FormProvider";
import { useAiStatus } from "@/lib/useAiStatus";
import { cn } from "@/lib/utils";
import { AiOffNote, Card, EmptyState, Skeleton } from "./shared";
import { useStudio, useStudioState } from "./StudioContext";

const InterviewTab = () => {
  const { formData } = useFormContext();
  const { job } = useStudio();
  const { off } = useAiStatus();
  const { toast } = useToast();
  const [questions, setQuestions] = useStudioState<InterviewQuestion[]>("questions", []);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState<number | null>(0);
  const [practice, setPractice] = useState(false);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());

  const generate = async () => {
    setLoading(true);
    const r = await generateInterviewPrep({ resumeText: resumeToPlainText(formData), jobDescription: job.jd });
    setLoading(false);
    if (r.success) {
      setQuestions(r.data);
      setOpen(0);
      setRevealed(new Set());
    } else toast({ title: "No questions this time", description: r.error, variant: "destructive" });
  };

  return (
    <div className="space-y-5">
      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg tracking-[-0.02em] text-slate-900">Questions you&apos;re likely to get</h2>
          <p className="mt-1 text-sm text-slate-600">
            {job.jd.trim() ? "Based on your resume and the job you pasted." : "Based on your resume. Paste a job post in Job match to aim them at one job."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {questions.length > 0 && (
            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={practice} onChange={(e) => setPractice(e.target.checked)} className="size-4 accent-slate-900" />
              Hide the hints
            </label>
          )}
          <Button onClick={generate} disabled={loading || off}>
            {loading && <Loader2 className="size-4 animate-spin" />}
            {questions.length ? "New questions" : "Get questions"}
          </Button>
        </div>
      </Card>

      {loading ? (
        <Card>
          <Skeleton lines={8} />
        </Card>
      ) : questions.length === 0 ? (
        off ? (
          <AiOffNote />
        ) : (
          <EmptyState
            icon={<MessagesSquare className="size-6" strokeWidth={1.5} />}
            title="Walk in prepared"
            text="Eight questions: behavioural, technical, and the awkward ones about gaps in your resume."
          />
        )
      ) : (
        <ol className="panel divide-y divide-slate-200 overflow-hidden">
          {questions.map((q, i) => {
            const isOpen = open === i;
            return (
              <li key={i}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : i)}
                  className="flex w-full items-start gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50 sm:px-6"
                >
                  <span className="mt-0.5 w-5 shrink-0 text-sm tabular-nums text-slate-500">{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] text-slate-900">{q.question}</span>
                    <span className="mt-1 block text-xs text-slate-500">{q.category}</span>
                  </span>
                  <ChevronDown className={cn("mt-1 size-4 shrink-0 text-slate-500 transition-transform", isOpen && "rotate-180")} />
                </button>
                {isOpen && (
                  <div className="space-y-3 px-5 pb-5 text-sm leading-relaxed sm:pl-[60px] sm:pr-6">
                    <p className="text-slate-600">
                      <span className="text-slate-900">Why they ask. </span>
                      {q.why}
                    </p>
                    {!practice || revealed.has(i) ? (
                      <p className="rounded-xl bg-sky-50 p-4 text-slate-700">
                        <span className="text-slate-900">How to answer. </span>
                        {q.answerHint}
                      </p>
                    ) : (
                      <Button size="sm" variant="outline" onClick={() => setRevealed(new Set(revealed).add(i))}>
                        I&apos;ve answered out loud. Show the hint
                      </Button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
};

export default InterviewTab;
