"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";

export const EDITOR_STEPS = [
  { id: "personal", label: "Personal" },
  { id: "summary", label: "Summary" },
  { id: "experience", label: "Experience" },
  { id: "education", label: "Education" },
  { id: "skills", label: "Skills" },
  { id: "custom", label: "Extras" },
  { id: "links", label: "Links" },
] as const;
export type StepId = (typeof EDITOR_STEPS)[number]["id"];

interface EditorUI {
  step: StepId;
  setStep: (s: StepId) => void;
  /** Opens a section, and scrolls to one of its entries if given. */
  jumpTo: (section: StepId, itemId?: string) => void;
  focus: { itemId: string; n: number } | null;
  pane: "edit" | "preview";
  setPane: (p: "edit" | "preview") => void;
}

const Ctx = createContext({} as EditorUI);
export const useEditorUI = () => useContext(Ctx);

export function EditorUIProvider({ children }: { children: React.ReactNode }) {
  // Links such as a health tip open the section they are about.
  const asked = useSearchParams().get("step");
  const [step, setStepState] = useState<StepId>(EDITOR_STEPS.find((s) => s.id === asked)?.id ?? "personal");
  const [focus, setFocus] = useState<EditorUI["focus"]>(null);
  const [pane, setPane] = useState<EditorUI["pane"]>("edit");

  const jumpTo = useCallback((section: StepId, itemId?: string) => {
    setStepState(section);
    setPane("edit");
    setFocus(itemId ? { itemId, n: Date.now() } : null);
    if (!itemId) {
      requestAnimationFrame(() =>
        document.getElementById("editor-form")?.scrollIntoView({ behavior: "smooth", block: "nearest" })
      );
    }
  }, []);

  const setStep = useCallback((s: StepId) => {
    setStepState(s);
    setFocus(null);
  }, []);

  const value = useMemo(() => ({ step, setStep, jumpTo, focus, pane, setPane }), [step, setStep, jumpTo, focus, pane]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Scrolls an entry into view and flashes it when the preview asks for it. */
export function useEntryFocus(itemId: string, onFocus?: () => void) {
  const { focus } = useEditorUI();
  const ref = useRef<HTMLDivElement>(null);
  const [flash, setFlash] = useState(false);
  const cb = useRef(onFocus);
  cb.current = onFocus;

  useEffect(() => {
    if (focus?.itemId !== itemId) return;
    cb.current?.();
    setFlash(true);
    const scroll = setTimeout(() => ref.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
    const end = setTimeout(() => setFlash(false), 1400);
    return () => {
      clearTimeout(scroll);
      clearTimeout(end);
    };
  }, [focus, itemId]);

  return { ref, flash };
}
