"use client";

import React, { createContext, useCallback, useContext, useMemo } from "react";
import { useRouter } from "next-nprogress-bar";
import { useToast } from "@/components/ui/use-toast";
import { useFormContext } from "@/lib/context/FormProvider";
import type { EditorStep } from "@/lib/resume/analyzer";
import { useSessionState } from "@/lib/useSessionState";

export const TAB_IDS = ["match", "health", "cover", "interview", "brand"] as const;
export type TabId = (typeof TAB_IDS)[number];

/** The job being worked on. Typed once, used by every tool. */
export interface Job {
  company: string;
  role: string;
  jd: string;
}

interface Studio {
  resumeId: string;
  job: Job;
  setJob: (patch: Partial<Job>) => void;
  openTab: (tab: TabId) => void;
  /** Saves, then opens the editor at the section that needs work. */
  openEditor: (step?: EditorStep) => Promise<void>;
}

const Ctx = createContext({} as Studio);
export const useStudio = () => useContext(Ctx);

/** Keeps generated text for this resume while the browser tab is open. */
export const useStudioState = <T,>(name: string, initial: T) =>
  useSessionState<T>(`skillmatch:studio:${useStudio().resumeId}:${name}`, initial);

export function StudioProvider({
  resumeId,
  openTab,
  children,
}: {
  resumeId: string;
  openTab: (tab: TabId) => void;
  children: React.ReactNode;
}) {
  const { formData, flush } = useFormContext();
  const { toast } = useToast();
  const router = useRouter();
  const [job, setAll] = useSessionState<Job>(`skillmatch:studio:${resumeId}:job`, {
    company: "",
    role: formData?.jobTitle ?? "",
    jd: formData?.targetJobDescription ?? "",
  });

  const setJob = useCallback((patch: Partial<Job>) => setAll((j) => ({ ...j, ...patch })), [setAll]);
  const openEditor = useCallback(
    async (step?: EditorStep) => {
      if (await flush()) router.push(`/my-resume/${resumeId}/edit${step ? `?step=${step}` : ""}`);
      else toast({ title: "Your last change isn't saved yet", description: "Check your connection and try again.", variant: "destructive" });
    },
    [flush, resumeId, router, toast]
  );

  const value = useMemo(
    () => ({ resumeId, job, setJob, openTab, openEditor }),
    [resumeId, job, setJob, openTab, openEditor]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
