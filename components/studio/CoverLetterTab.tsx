"use client";

import React, { useState } from "react";
import { FileText, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import { generateCoverLetter } from "@/lib/actions/ai.actions";
import { fullName, resumeToPlainText } from "@/lib/resume/format";
import { useFormContext } from "@/lib/context/FormProvider";
import { useAiStatus } from "@/lib/useAiStatus";
import { cn } from "@/lib/utils";
import { AiOffNote, Card, CopyButton, DownloadButton, EmptyState, Skeleton } from "./shared";
import { useStudio, useStudioState } from "./StudioContext";

const TONES = ["professional", "enthusiastic", "concise", "storytelling"] as const;

const CoverLetterTab = () => {
  const { formData } = useFormContext();
  const { job, setJob } = useStudio();
  const { off } = useAiStatus();
  const { toast } = useToast();
  const [tone, setTone] = useState<(typeof TONES)[number]>("professional");
  const [letter, setLetter] = useStudioState("letter", "");
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    if (job.jd.trim().length < 60) {
      toast({ title: "Paste the job post first", description: "The letter is written for that job.", variant: "destructive" });
      return;
    }
    setLoading(true);
    const r = await generateCoverLetter({
      resumeText: resumeToPlainText(formData),
      jobDescription: job.jd,
      company: job.company,
      tone,
    });
    setLoading(false);
    if (r.success) setLetter(r.data);
    else toast({ title: "No letter this time", description: r.error, variant: "destructive" });
  };

  const words = letter.split(/\s+/).filter(Boolean).length;
  const fileName = `Cover Letter - ${fullName(formData) || "Me"}${job.company ? ` - ${job.company}` : ""}.txt`;

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,400px)_1fr]">
      <Card title="The job">
        <div className="space-y-4">
          <Input placeholder="Company" aria-label="Company" value={job.company} onChange={(e) => setJob({ company: e.target.value })} />
          <Textarea
            value={job.jd}
            onChange={(e) => setJob({ jd: e.target.value })}
            aria-label="Job post"
            placeholder="Paste the whole job post here"
            className="min-h-[200px] leading-relaxed"
          />
          <div role="group" aria-label="Tone" className="flex flex-wrap gap-1.5">
            {TONES.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={tone === t}
                onClick={() => setTone(t)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-[13px] capitalize transition-colors",
                  tone === t ? "border-slate-900 bg-slate-900 text-slate-50" : "border-slate-200 text-slate-600 hover:border-slate-900 hover:text-slate-900"
                )}
              >
                {t}
              </button>
            ))}
          </div>
          <Button onClick={generate} disabled={loading || off} className="w-full">
            {loading && <Loader2 className="size-4 animate-spin" />}
            {letter ? "Write it again" : "Write my letter"}
          </Button>
        </div>
      </Card>

      <div className="min-w-0">
        {loading ? (
          <Card>
            <Skeleton lines={8} />
          </Card>
        ) : letter ? (
          <Card
            title="Your letter"
            action={
              <div className="flex items-center gap-2">
                <span className="mr-1 text-xs tabular-nums text-slate-500">{words} words</span>
                <CopyButton text={letter} />
                <DownloadButton filename={fileName} content={letter} />
              </div>
            }
          >
            <Textarea
              value={letter}
              onChange={(e) => setLetter(e.target.value)}
              aria-label="Cover letter"
              className="min-h-[520px] bg-slate-50 p-6 font-resume-serif text-[15px] leading-relaxed"
            />
            <p className="mt-3 text-xs text-slate-500">
              Edit it here. Check every fact before you send it, and download it to keep it: it&apos;s gone once you close this browser tab.
            </p>
          </Card>
        ) : off ? (
          <AiOffNote />
        ) : (
          <EmptyState
            icon={<FileText className="size-6" strokeWidth={1.5} />}
            title="A first draft in seconds"
            text="Built from what's in your resume and aimed at what the job asks for."
          />
        )}
      </div>
    </div>
  );
};

export default CoverLetterTab;
