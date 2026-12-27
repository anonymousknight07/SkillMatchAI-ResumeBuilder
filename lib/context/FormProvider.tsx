"use client";

import {
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { fetchResume } from "../actions/resume.actions";
import { patchResume } from "../resume/save";
import { newId } from "../id";
import { themeColors } from "../utils";

export type SaveState = "saved" | "dirty" | "saving" | "error";

/** Everything the editor saves on its own. */
const SAVED_FIELDS = [
  "title", "firstName", "lastName", "jobTitle", "address", "phone", "email", "summary",
  "profilePhoto", "photoPosition", "themeColor", "template", "fontFamily",
  "sectionOrder", "hiddenSections", "targetJobDescription",
  "experience", "education", "skills", "customSections", "socialProfiles",
] as const;

/** What a field is stored as when undo takes it back to "never set". */
const EMPTY_VALUE: Record<string, any> = {
  photoPosition: "right", themeColor: themeColors[0], template: "classic", fontFamily: "sans",
  sectionOrder: [], hiddenSections: [],
  experience: [], education: [], skills: [], customSections: [], socialProfiles: [],
};

const SAVE_DELAY = 900;
const RETRY_DELAYS = [3_000, 8_000, 20_000, 60_000];
const MERGE_WINDOW = 1_000;
const MAX_HISTORY = 100;

interface FormContextValue {
  formData: any;
  isLoaded: boolean;
  loadError: string | null;
  handleInputChange: (e: { target: { name: string; value: any } }, mergeKey?: string) => void;
  setFields: (fields: Record<string, any>, mergeKey?: string) => void;
  reload: () => Promise<void>;
  saveState: SaveState;
  saveError: string | null;
  /** Saves anything pending now. Resolves to false if it could not be saved. */
  flush: () => Promise<boolean>;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

const FormContext = createContext({} as FormContextValue);

/**
 * Holds the resume being viewed or edited.
 * With `autosave`, edits are saved in the background and can be undone.
 */
export const FormProvider = ({
  params,
  children,
  autosave = false,
}: {
  params: { id: string };
  children: ReactNode;
  autosave?: boolean;
}) => {
  const [formData, setFormData] = useState<any>({});
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [depth, setDepth] = useState({ past: 0, future: 0 });

  // Refs hold the live values so timers and shortcuts never see stale state.
  const current = useRef<any>({});
  const saved = useRef<any>({});
  const past = useRef<any[]>([]);
  const future = useRef<any[]>([]);
  const lastEdit = useRef({ key: "", at: 0 });
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const inFlight = useRef<Promise<boolean> | null>(null);
  const failures = useRef(0);

  const reload = useCallback(async () => {
    try {
      const data = JSON.parse(await fetchResume(params.id));
      current.current = data;
      saved.current = data;
      past.current = [];
      future.current = [];
      setDepth({ past: 0, future: 0 });
      setFormData(data);
      setLoadError(null);
    } catch (error: any) {
      console.error("Error fetching resume:", error);
      setLoadError("We couldn't load this resume. Check your connection and try again.");
    } finally {
      setIsLoaded(true);
    }
  }, [params.id]);

  useEffect(() => {
    reload();
  }, [reload]);

  /* ---------------------------------------------------------------- saving */

  const pendingPatch = useCallback(() => {
    const patch: Record<string, any> = {};
    for (const f of SAVED_FIELDS) {
      if (current.current[f] !== saved.current[f]) patch[f] = current.current[f] ?? EMPTY_VALUE[f] ?? "";
    }
    return patch;
  }, []);

  // One request at a time, looping until nothing is left to save.
  const flush = useCallback((): Promise<boolean> => {
    clearTimeout(timer.current);
    if (inFlight.current) return inFlight.current;

    const work = async (): Promise<boolean> => {
      for (;;) {
        const patch = pendingPatch();
        const sent = current.current;
        if (!Object.keys(patch).length) {
          setSaveState("saved");
          return true;
        }
        setSaveState("saving");
        let error = "";
        try {
          const r = await patchResume(params.id, patch);
          if (!r.success) error = r.error;
        } catch {
          error = "You seem to be offline.";
        }
        if (error) {
          setSaveError(error);
          setSaveState("error");
          const wait = RETRY_DELAYS[Math.min(failures.current++, RETRY_DELAYS.length - 1)];
          timer.current = setTimeout(() => flushRef.current(), wait);
          return false;
        }
        failures.current = 0;
        setSaveError(null);
        for (const f of Object.keys(patch)) saved.current = { ...saved.current, [f]: sent[f] };
        // Typing continued meanwhile: pause briefly instead of saving every keystroke.
        await new Promise((r) => setTimeout(r, 400));
      }
    };
    const p = work().finally(() => {
      inFlight.current = null;
    });
    inFlight.current = p;
    return p;
  }, [params.id, pendingPatch]);

  const flushRef = useRef(flush);
  flushRef.current = flush;

  const scheduleSave = useCallback(() => {
    if (!autosave) return;
    if (!inFlight.current) setSaveState("dirty");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => flushRef.current(), SAVE_DELAY);
  }, [autosave]);

  useEffect(() => {
    if (!autosave) return;
    const isDirty = () => Object.keys(pendingPatch()).length > 0;
    const onHide = () => document.visibilityState === "hidden" && isDirty() && flushRef.current();
    const onOnline = () => isDirty() && flushRef.current();
    const onLeave = (e: BeforeUnloadEvent) => {
      if (!isDirty()) return;
      flushRef.current();
      e.preventDefault();
      e.returnValue = "";
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("online", onOnline);
    window.addEventListener("beforeunload", onLeave);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("beforeunload", onLeave);
      clearTimeout(timer.current);
      if (isDirty()) flushRef.current(); // moving to another page inside the app
    };
  }, [autosave, pendingPatch]);

  /* --------------------------------------------------------------- editing */

  const apply = useCallback((next: any) => {
    current.current = next;
    setFormData(next);
    setDepth({ past: past.current.length, future: future.current.length });
  }, []);

  const setFields = useCallback(
    (fields: Record<string, any>, mergeKey?: string) => {
      const key = mergeKey ?? Object.keys(fields).join();
      const now = Date.now();
      // Quick edits to the same field collapse into a single undo step.
      const merge =
        key === lastEdit.current.key && now - lastEdit.current.at < MERGE_WINDOW && past.current.length > 0;
      if (!merge) past.current = [...past.current.slice(1 - MAX_HISTORY), current.current];
      future.current = [];
      lastEdit.current = { key, at: now };
      apply({ ...current.current, ...fields });
      scheduleSave();
    },
    [apply, scheduleSave]
  );

  const handleInputChange = useCallback(
    (e: { target: { name: string; value: any } }, mergeKey?: string) =>
      setFields({ [e.target.name]: e.target.value }, mergeKey),
    [setFields]
  );

  const undo = useCallback(() => {
    const prev = past.current.pop();
    if (!prev) return;
    future.current.push(current.current);
    lastEdit.current = { key: "", at: 0 };
    apply(prev);
    scheduleSave();
  }, [apply, scheduleSave]);

  const redo = useCallback(() => {
    const next = future.current.pop();
    if (!next) return;
    past.current.push(current.current);
    lastEdit.current = { key: "", at: 0 };
    apply(next);
    scheduleSave();
  }, [apply, scheduleSave]);

  const value = useMemo(
    () => ({
      formData, isLoaded, loadError, handleInputChange, setFields, reload,
      saveState, saveError, flush, undo, redo,
      canUndo: depth.past > 0,
      canRedo: depth.future > 0,
    }),
    [formData, isLoaded, loadError, handleInputChange, setFields, reload, saveState, saveError, flush, undo, redo, depth]
  );

  return <FormContext.Provider value={value}>{children}</FormContext.Provider>;
};

export const useFormContext = () => useContext(FormContext);

/**
 * Editing helpers for a list section (positions, skills, links…).
 * An empty list shows one blank entry that is only stored once it's edited.
 */
export function useListField<T extends Record<string, any>>(name: string, makeEmpty: () => T) {
  const { formData, handleInputChange } = useFormContext();
  const blank = useRef<any>(null);
  if (!blank.current) blank.current = { _id: newId(), ...makeEmpty() };

  const stored: any[] = formData?.[name] ?? [];
  const list: any[] = stored.length ? stored : [blank.current];

  const commit = (next: any[], mergeKey?: string) =>
    handleInputChange({ target: { name, value: next } }, mergeKey ?? `${name}:${newId()}`);

  return {
    list,
    isBlank: stored.length === 0,
    update: (id: string, field: string, value: any) =>
      commit(list.map((i) => (i._id === id ? { ...i, [field]: value } : i)), `${name}:${id}:${field}`),
    /** Changes several fields of one entry; edits with the same key merge into one undo step. */
    set: (id: string, values: Partial<T>, key: string) =>
      commit(list.map((i) => (i._id === id ? { ...i, ...values } : i)), `${name}:${id}:${key}`),
    /** Appends entries without storing the blank one. Returns their ids. */
    addMany: (values: Partial<T>[]): string[] => {
      const items = values.map((v) => ({ _id: newId(), ...makeEmpty(), ...v }));
      commit([...stored, ...items]);
      return items.map((i) => i._id);
    },
    add: (values: Partial<T> = {}) => {
      const item = { _id: newId(), ...makeEmpty(), ...values };
      commit([...list, item]);
      return item._id;
    },
    replace: (next: any[]) => commit(next),
    remove: (id: string) => {
      const index = list.findIndex((i) => i._id === id);
      const next = list.filter((i) => i._id !== id);
      if (!next.length) blank.current = { _id: newId(), ...makeEmpty() };
      commit(next);
      return { item: list[index], index };
    },
  };
}
