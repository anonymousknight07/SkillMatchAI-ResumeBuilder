"use client";

import React, { useState } from "react";
import { Loader2, Megaphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { generatePitch, PersonalPitch } from "@/lib/actions/ai.actions";
import { resumeToPlainText } from "@/lib/resume/format";
import { useFormContext } from "@/lib/context/FormProvider";
import { useAiStatus } from "@/lib/useAiStatus";
import { AiOffNote, Card, CopyButton, EmptyState, Skeleton } from "./shared";
import { useStudio, useStudioState } from "./StudioContext";

const BrandTab = () => {
  const { formData } = useFormContext();
  const { job, setJob } = useStudio();
  const { off } = useAiStatus();
  const { toast } = useToast();
  const [pitch, setPitch] = useStudioState<PersonalPitch | null>("pitch", null);
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    setLoading(true);
    const r = await generatePitch({ resumeText: resumeToPlainText(formData), targetRole: job.role });
    setLoading(false);
    if (r.success) setPitch(r.data);
    else toast({ title: "Nothing written this time", description: r.error, variant: "destructive" });
  };

  return (
    <div className="space-y-5">
      <Card className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-lg tracking-[-0.02em] text-slate-900">LinkedIn and your introduction</h2>
          <p className="mt-1 text-sm text-slate-600">Headlines, an About section and a 30-second pitch, from your resume.</p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            generate();
          }}
          className="flex w-full gap-2 sm:w-auto"
        >
          <Input value={job.role} onChange={(e) => setJob({ role: e.target.value })} placeholder="Role you want" aria-label="Role you want" className="sm:w-60" />
          <Button type="submit" disabled={loading || off}>
            {loading && <Loader2 className="size-4 animate-spin" />}
            {pitch ? "Write again" : "Write it"}
          </Button>
        </form>
      </Card>

      {loading ? (
        <Card>
          <Skeleton lines={8} />
        </Card>
      ) : !pitch ? (
        off ? (
          <AiOffNote />
        ) : (
          <EmptyState
            icon={<Megaphone className="size-6" strokeWidth={1.5} />}
            title="Recruiters will look you up"
            text="Give your LinkedIn page and your first sentence the same care as your resume."
          />
        )
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <Card title="LinkedIn headlines" className="lg:col-span-2">
            <ul className="-my-3 divide-y divide-slate-200">
              {pitch.headlines.map((h, i) => (
                <li key={i} className="flex items-center justify-between gap-3 py-3 text-sm text-slate-900">
                  <span>{h}</span>
                  <CopyButton text={h} className="shrink-0" />
                </li>
              ))}
            </ul>
          </Card>
          <Card title="Your 30-second pitch" action={<CopyButton text={pitch.elevatorPitch} />}>
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{pitch.elevatorPitch}</p>
          </Card>
          <Card title="LinkedIn About" action={<CopyButton text={pitch.linkedinAbout} />}>
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{pitch.linkedinAbout}</p>
          </Card>
        </div>
      )}
    </div>
  );
};

export default BrandTab;
