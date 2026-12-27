"use client";

import { useEffect, useSyncExternalStore } from "react";

export interface AppCommand {
  id: string;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  /** Extra words that should find this command. */
  keywords?: string;
  shortcut?: string;
  run: () => void;
}

/** Pages add their own commands to the Ctrl+K menu while they are open. */
let groups: { heading: string; commands: AppCommand[] }[] = [];
const listeners = new Set<() => void>();
const NONE: typeof groups = [];
const emit = () => listeners.forEach((l) => l());

export function useCommands(heading: string, commands: AppCommand[]) {
  useEffect(() => {
    const group = { heading, commands };
    groups = [...groups, group];
    emit();
    return () => {
      groups = groups.filter((g) => g !== group);
      emit();
    };
  }, [heading, commands]);
}

export const useCommandGroups = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => groups,
    () => NONE
  );

export const OPEN_EVENT = "skillmatch:command-menu";
export const openCommandMenu = () => window.dispatchEvent(new Event(OPEN_EVENT));
