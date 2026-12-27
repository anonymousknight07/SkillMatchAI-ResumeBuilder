"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next-nprogress-bar";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CloudOff,
  Eye,
  History,
  Loader2,
  Pencil,
  Redo2,
  Sparkles,
  Undo2,
} from "lucide-react";
import { FormProvider, useFormContext } from "@/lib/context/FormProvider";
import { Button } from "@/components/ui/button";
import ScaledResume from "@/components/resume/ScaledResume";
import ThemeColor from "@/components/layout/ThemeColor";
import LoadError from "@/components/common/LoadError";
import VersionHistory from "@/components/versions/VersionHistory";
import { AppCommand, useCommands } from "@/components/command/store";
import { ScoreRing } from "@/components/studio/shared";
import { checkResumeHealth } from "@/lib/resume/analyzer";
import { SAMPLE_RESUME } from "@/lib/latex/templates";
import { INERT, cn, resumeTemplates } from "@/lib/utils";
import { EDITOR_STEPS, EditorUIProvider, StepId, useEditorUI } from "./EditorUI";
import SectionsPopover from "./SectionsPopover";
import PersonalDetailsForm from "./forms/PersonalDetailsForm";
import SummaryForm from "./forms/SummaryForm";
import ExperienceForm from "./forms/ExperienceForm";
import EducationForm from "./forms/EducationForm";
import SkillsForm from "./forms/SkillsForm";
import CustomSectionsForm from "./forms/CustomSectionsForm";
import SocialProfilesForm from "./forms/SocialProfilesForm";

const FORMS: Record<StepId, React.ComponentType> = {
  personal: PersonalDetailsForm,
  summary: SummaryForm,
  experience: ExperienceForm,
  education: EducationForm,
  skills: SkillsForm,
  custom: CustomSectionsForm,
  links: SocialProfilesForm,
};

/** Whether each step has something in it, for the ticks in the stepper. */
const isDone = (d: any): Record<StepId, boolean> => ({
  personal: !!(d?.firstName && d?.email),
  summary: !!d?.summary,
  experience: !!d?.experience?.some((e: any) => e.title || e.companyName),
  education: !!d?.education?.some((e: any) => e.universityName || e.degree),
  skills: !!d?.skills?.some((s: any) => s.name),
  custom: !!d?.customSections?.some((s: any) => s.title && s.content),
  links: !!d?.socialProfiles?.some((p: any) => p.url),
});

export function SaveIndicator() {
  const { saveState, saveError, flush } = useFormContext();
  if (saveState === "error") {
    return (
      <button
        type="button"
        onClick={() => flush()}
        title={saveError ?? undefined}
        className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-red-50 px-2.5 py-1 text-xs text-red-700 hover:bg-red-100"
      >
        <CloudOff className="size-3.5" /> Not saved. Retry
      </button>
    );
  }
  return (
    <span role="status" className="flex items-center gap-1.5 whitespace-nowrap text-xs text-slate-500">
      {saveState === "saved" ? <Check className="size-3.5" /> : <Loader2 className="size-3.5 animate-spin" />}
      {saveState === "saved" ? "Saved" : "Saving…"}
    </span>
  );
}

function Editor({ resumeId }: { resumeId: string }) {
  const router = useRouter();
  const {
    formData, isLoaded, loadError, reload, setFields, flush, undo, redo, canUndo, canRedo,
  } = useFormContext();
  const { step, setStep, jumpTo, pane, setPane } = useEditorUI();
  const [historyOpen, setHistoryOpen] = useState(false);
  const [pages, setPages] = useState(1);

  // On a phone the section tabs scroll sideways: keep the current one in view.
  const activeTab = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const strip = activeTab.current?.closest("nav");
    if (strip) strip.scrollTo({ left: activeTab.current!.offsetLeft - strip.clientWidth / 3, behavior: "smooth" });
  }, [step, isLoaded]);

  const ready = isLoaded && !loadError;
  const health = useMemo(() => (ready ? checkResumeHealth(formData) : null), [formData, ready]);
  const done = useMemo(() => isDone(formData), [formData]);

  /** Saves first, so the next page shows the latest edits. */
  const leaveTo = useCallback(
    async (path: string) => {
      if (await flush()) router.push(path);
    },
    [flush, router]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const key = e.key.toLowerCase();
      const el = e.target as HTMLElement;
      if (key === "s") {
        e.preventDefault();
        flush();
        return;
      }
      // Rich-text fields and open dialogs keep their own undo.
      if (el.closest?.(".ql-editor, [role=dialog]")) return;
      if (key === "z" || key === "y") {
        e.preventDefault();
        if (key === "y" || e.shiftKey) redo();
        else undo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flush, undo, redo]);

  const commands = useMemo<AppCommand[]>(
    () => [
      ...EDITOR_STEPS.map((s) => ({
        id: `step-${s.id}`,
        label: `Edit ${s.label.toLowerCase()}`,
        icon: Pencil,
        run: () => jumpTo(s.id),
      })),
      { id: "undo", label: "Undo", icon: Undo2, shortcut: "Ctrl Z", run: undo },
      { id: "redo", label: "Redo", icon: Redo2, shortcut: "Ctrl Shift Z", run: redo },
      { id: "history", label: "Version history", icon: History, keywords: "restore compare snapshot", run: () => setHistoryOpen(true) },
      { id: "studio", label: "Open Career Studio", icon: Sparkles, keywords: "match cover letter interview", run: () => leaveTo(`/my-resume/${resumeId}/studio`) },
      { id: "view", label: "Preview and download", icon: Eye, keywords: "pdf share print", run: () => leaveTo(`/my-resume/${resumeId}/view`) },
      ...resumeTemplates.map((t) => ({
        id: `template-${t.id}`,
        label: `Use the ${t.name} template`,
        keywords: "design layout",
        run: () => setFields({ template: t.id }),
      })),
    ],
    [jumpTo, undo, redo, leaveTo, resumeId, setFields]
  );
  useCommands("This resume", commands);

  if (loadError) {
    return (
      <LoadError title="We couldn't load this resume." onRetry={reload} />
    );
  }
  if (!isLoaded) {
    return (
      <div className="mx-auto grid max-w-[1500px] gap-10 px-4 py-8 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div className="space-y-4">
          <div className="h-10 rounded-full skeleton" />
          <div className="h-[28rem] rounded-2xl skeleton" />
        </div>
        <div className="hidden aspect-[210/297] rounded-sm skeleton lg:block" />
      </div>
    );
  }

  const index = EDITOR_STEPS.findIndex((s) => s.id === step);
  const next = EDITOR_STEPS[index + 1];
  const prev = EDITOR_STEPS[index - 1];
  const Form = FORMS[step];
  const isEmpty = !formData?.firstName && !formData?.lastName && !formData?.jobTitle && !Object.values(done).some(Boolean);
  const tips = health!.checks.filter((c) => c.level !== "pass").length;

  return (
    <>
      {/* Toolbar */}
      <div className="sticky top-0 z-30 border-b border-slate-200 bg-cream/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 sm:px-6 lg:px-8">
          <Link
            href="/dashboard"
            onClick={(e) => {
              e.preventDefault();
              leaveTo("/dashboard");
            }}
            aria-label="Back to my resumes"
            className="rounded-full p-1.5 text-slate-500 transition-colors hover:bg-slate-900/[0.06] hover:text-slate-900"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <input
            aria-label="Resume title"
            value={formData?.title ?? ""}
            maxLength={120}
            onChange={(e) => setFields({ title: e.target.value })}
            onBlur={(e) => !e.target.value.trim() && setFields({ title: "Untitled resume" }, "title")}
            className="min-w-0 flex-1 truncate sm:max-w-[16rem] rounded-lg bg-transparent px-2 py-1 text-[15px] text-slate-900 transition-colors hover:bg-slate-900/[0.04] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/15 sm:flex-none sm:[field-sizing:content]"
          />
          <SaveIndicator />

          <div className="ml-auto flex items-center">
            <button
              type="button"
              onClick={() => leaveTo(`/my-resume/${resumeId}/studio?tab=health`)}
              title="Resume health. Click for details"
              className="flex shrink-0 items-center gap-2 rounded-full py-0.5 pl-0.5 pr-2.5 transition-colors hover:bg-slate-900/[0.05]"
            >
              <span className="relative inline-flex items-center justify-center">
                <ScoreRing score={health!.score} size={30} />
                <span className="absolute text-[10px] font-medium tabular-nums">{health!.score}</span>
              </span>
              <span className="text-xs text-slate-600 max-sm:hidden">
                {tips ? `${tips} tip${tips === 1 ? "" : "s"}` : "All good"}
              </span>
            </button>
          </div>
          <div className=" flex items-center gap-1">
            <Button size="icon" variant="ghost" className="size-9" onClick={undo} disabled={!canUndo} aria-label="Undo" title="Undo (Ctrl+Z)">
              <Undo2 className="size-4" />
            </Button>
            <Button size="icon" variant="ghost" className="size-9" onClick={redo} disabled={!canRedo} aria-label="Redo" title="Redo (Ctrl+Shift+Z)">
              <Redo2 className="size-4" />
            </Button>
            <Button size="icon" variant="ghost" className="size-9" onClick={() => setHistoryOpen(true)} aria-label="Version history" title="Version history">
              <History className="size-4" />
            </Button>
          </div>
          <div className="flex w-full items-center gap-2 sm:w-auto max-sm:[&_button]:flex-1 max-sm:[&_button]:px-2 max-sm:[&_svg]:hidden">
            <ThemeColor />
            <SectionsPopover />
            <Button size="sm" variant="outline" onClick={() => leaveTo(`/my-resume/${resumeId}/studio`)}>
              <Sparkles className="size-4 text-sky-600" /> Studio
            </Button>
            <Button size="sm" onClick={() => leaveTo(`/my-resume/${resumeId}/view`)}>
              Finish <ArrowRight className="size-4" />
            </Button>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-[1500px] grid-cols-1 items-start gap-8 px-4 pb-28 pt-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:px-8 lg:pb-16 xl:gap-12">
        <div className={cn("min-w-0 space-y-5", pane === "preview" && "max-lg:hidden")}>
          <div>
            <nav aria-label="Resume sections" className="relative overflow-x-auto no-scrollbar">
              <ol className="flex gap-0.5 max-sm:min-w-max sm:flex-wrap">
                {EDITOR_STEPS.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      ref={s.id === step ? activeTab : undefined}
                      onClick={() => setStep(s.id)}
                      aria-current={s.id === step ? "step" : undefined}
                      className={cn(
                        "flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[13px] transition-colors",
                        s.id === step ? "bg-slate-900 text-slate-50" : "text-slate-600 hover:bg-slate-900/[0.06] hover:text-slate-900"
                      )}
                    >
                      {s.label}
                      {done[s.id] && <span role="img" aria-label="filled in" className={cn("ml-0.5 size-1.5 rounded-full", s.id === step ? "bg-slate-400" : "bg-sky-500")} />}
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
          </div>

          <div id="editor-form" key={step} className="scroll-mt-24 animate-fade-up">
            <Form />
          </div>

          <div className="flex justify-between gap-2">
            {prev ? (
              <Button variant="ghost" size="sm" onClick={() => setStep(prev.id)}>
                <ArrowLeft className="size-4" /> {prev.label}
              </Button>
            ) : (
              <span />
            )}
            {next ? (
              <Button size="sm" variant="outline" onClick={() => setStep(next.id)}>
                {next.label} <ArrowRight className="size-4" />
              </Button>
            ) : (
              <Button size="sm" onClick={() => leaveTo(`/my-resume/${resumeId}/view`)}>
                Finish <ArrowRight className="size-4" />
              </Button>
            )}
          </div>
        </div>

        <div className={cn("min-w-0 lg:sticky lg:top-[76px]", pane === "edit" && "max-lg:hidden")}>
          <div className="mb-3 flex items-center justify-between text-xs text-slate-500">
            <span>{isEmpty ? "Your resume" : "Click any part to edit it"}</span>
            <span className="tabular-nums">
              {pages} page{pages === 1 ? "" : "s"}
            </span>
          </div>
          <div className="lg:max-h-[calc(100vh-7.5rem)] lg:overflow-y-auto lg:rounded-sm [scrollbar-width:thin]">
            {isEmpty ? (
              <div className="relative">
                <div className="opacity-35 [mask-image:linear-gradient(#000_40%,transparent)]" {...INERT}>
                  <ScaledResume data={{ ...SAMPLE_RESUME, template: formData?.template, themeColor: formData?.themeColor, fontFamily: formData?.fontFamily }} />
                </div>
                <p className="absolute inset-x-0 top-[38%] mx-auto w-fit rounded-full bg-slate-900 px-5 py-2.5 text-sm text-slate-50">
                  An example. Start typing and it becomes yours.
                </p>
              </div>
            ) : (
              <ScaledResume
                data={formData}
                onPages={setPages}
                onEdit={(section, itemId) => jumpTo(section as StepId, itemId)}
              />
            )}
          </div>
        </div>
      </div>

      {/* Mobile: one pane at a time */}
      <div className="fixed inset-x-0 bottom-5 z-30 flex justify-center lg:hidden">
        <div role="group" aria-label="Switch view" className="flex rounded-full bg-slate-900 p-1 shadow-xl">
          {(["edit", "preview"] as const).map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={pane === p}
              onClick={() => {
                setPane(p);
                window.scrollTo({ top: 0 });
              }}
              className={cn(
                "rounded-full px-5 py-2 text-sm capitalize transition-colors",
                pane === p ? "bg-slate-50 text-slate-900" : "text-slate-300"
              )}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <VersionHistory
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        resumeId={resumeId}
        current={formData}
        flush={flush}
        onRestore={(fields) => setFields(fields, "restore")}
      />
    </>
  );
}

const ResumeEditor = ({ params }: { params: { id: string } }) => (
  <FormProvider params={params} autosave>
    <EditorUIProvider>
      <Editor resumeId={params.id} />
    </EditorUIProvider>
  </FormProvider>
);

export default ResumeEditor;
