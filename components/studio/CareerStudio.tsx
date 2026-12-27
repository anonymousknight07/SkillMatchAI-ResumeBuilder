"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, FileText, HeartPulse, Megaphone, MessagesSquare, Target } from "lucide-react";
import { FormProvider, useFormContext } from "@/lib/context/FormProvider";
import { useAiStatus } from "@/lib/useAiStatus";
import { cn, replaceUrl } from "@/lib/utils";
import ScaledResume from "@/components/resume/ScaledResume";
import LoadError from "@/components/common/LoadError";
import { StudioProvider, TAB_IDS, TabId, useStudio } from "./StudioContext";
import HealthTab from "./HealthTab";
import JobMatchTab from "./JobMatchTab";
import CoverLetterTab from "./CoverLetterTab";
import InterviewTab from "./InterviewTab";
import BrandTab from "./BrandTab";

const TABS: Record<TabId, { label: string; icon: any; Tool: React.ComponentType }> = {
  match: { label: "Job match", icon: Target, Tool: JobMatchTab },
  health: { label: "Resume health", icon: HeartPulse, Tool: HealthTab },
  cover: { label: "Cover letter", icon: FileText, Tool: CoverLetterTab },
  interview: { label: "Interview prep", icon: MessagesSquare, Tool: InterviewTab },
  brand: { label: "Personal brand", icon: Megaphone, Tool: BrandTab },
};

function AiStatusPill() {
  const { status, off } = useAiStatus();
  if (!status) return null;
  return (
    <span
      className="inline-flex items-center gap-2 text-xs text-slate-500"
      title={status.chain.map((c) => `${c.provider}: ${c.model}`).join("\n") || undefined}
    >
      <span className={cn("size-1.5 rounded-full", off ? "bg-amber-500" : "bg-emerald-600")} />
      {off
        ? "AI is off. Scores and keywords still work."
        : `${status.chain[0].model}${status.chain.length > 1 ? ` +${status.chain.length - 1} fallback` : ""}`}
    </span>
  );
}

function Tools({ tab, openTab }: { tab: TabId; openTab: (t: TabId) => void }) {
  const { formData } = useFormContext();
  const { openEditor } = useStudio();
  // A tool stays mounted once opened, so switching tabs never drops work or a running request.
  const [opened, setOpened] = useState<TabId[]>([tab]);
  useEffect(() => setOpened((o) => (o.includes(tab) ? o : [...o, tab])), [tab]);

  const active = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const strip = active.current?.closest("nav");
    if (strip) strip.scrollTo({ left: active.current!.offsetLeft - strip.clientWidth / 3, behavior: "smooth" });
  }, [tab]);

  return (
    <div className="grid gap-10 2xl:grid-cols-[1fr_340px]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => openEditor()}
            className="inline-flex min-w-0 items-center gap-1.5 text-sm text-slate-600 transition-colors hover:text-slate-900"
          >
            <ArrowLeft className="size-4 shrink-0" /> <span className="truncate">{formData?.title || "Back to editor"}</span>
          </button>
          <AiStatusPill />
        </div>

        <h1 className="heading mt-6 text-4xl leading-[1.1] md:text-[44px]">
          Match the job. <span className="accent">Own the interview.</span>
        </h1>

        <nav className="relative mt-7 overflow-x-auto no-scrollbar" aria-label="Studio tools">
          <div className="flex gap-1 max-sm:min-w-max sm:flex-wrap">
            {TAB_IDS.map((id) => {
              const { label, icon: Icon } = TABS[id];
              return (
                <button
                  key={id}
                  type="button"
                  ref={tab === id ? active : undefined}
                  aria-current={tab === id ? "page" : undefined}
                  onClick={() => openTab(id)}
                  className={cn(
                    "flex items-center gap-2 rounded-full px-4 py-2 text-sm transition-colors",
                    tab === id ? "bg-slate-900 text-slate-50" : "text-slate-600 hover:bg-slate-900/[0.05] hover:text-slate-900"
                  )}
                >
                  <Icon className="size-4" strokeWidth={1.75} /> {label}
                </button>
              );
            })}
          </div>
        </nav>

        <div className="mt-6">
          {opened.map((id) => {
            const { Tool } = TABS[id];
            return (
              <div key={id} hidden={tab !== id} className="animate-fade-up">
                <Tool />
              </div>
            );
          })}
        </div>
      </div>

      <aside className="hidden 2xl:block">
        <div className="sticky top-24">
          <p className="eyebrow mb-3">Your resume</p>
          <ScaledResume data={formData} />
        </div>
      </aside>
    </div>
  );
}

function StudioInner({ resumeId }: { resumeId: string }) {
  const { isLoaded, loadError, reload } = useFormContext();
  const asked = useSearchParams().get("tab") as TabId;
  const [tab, setTab] = useState<TabId>(TAB_IDS.includes(asked) ? asked : "match");

  const openTab = useCallback((id: TabId) => {
    setTab(id);
    replaceUrl(`?tab=${id}`);
  }, []);

  if (!isLoaded) {
    return (
      <div className="space-y-4">
        <div className="h-12 rounded-xl skeleton" />
        <div className="h-96 rounded-2xl skeleton" />
      </div>
    );
  }
  if (loadError) return <LoadError title="We couldn't load this resume." onRetry={reload} />;

  return (
    <StudioProvider resumeId={resumeId} openTab={openTab}>
      <Tools tab={tab} openTab={openTab} />
    </StudioProvider>
  );
}

const CareerStudio = ({ resumeId }: { resumeId: string }) => (
  <FormProvider params={{ id: resumeId }} autosave>
    <StudioInner resumeId={resumeId} />
  </FormProvider>
);

export default CareerStudio;
