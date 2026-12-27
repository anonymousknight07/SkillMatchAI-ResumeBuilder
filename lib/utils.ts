import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Keeps decorative previews out of the tab order and screen readers (React 18 has no `inert` prop). */
export const INERT = { inert: "" } as Record<string, string>;

/**
 * Print-safe accent colours. Every colour passes WCAG AA contrast on white,
 * so headings stay readable on paper (the old pastel yellows did not).
 */
export const themeColors = [
  "#2563EB", // Royal Blue
  "#1E293B", // Slate Ink
  "#0F766E", // Deep Teal
  "#4338CA", // Indigo
  "#7C3AED", // Violet
  "#BE185D", // Raspberry
  "#B91C1C", // Crimson
  "#C2410C", // Burnt Orange
  "#A16207", // Ochre
  "#15803D", // Forest
  "#0E7490", // Ocean
  "#57534E", // Warm Grey
  "#9F1239", // Wine
  "#1D4ED8", // Cobalt
  "#065F46", // Emerald
];

export const resumeTemplates = [
  {
    id: "classic",
    name: "Classic",
    description: "Centered headings, timeless single column. ATS-perfect.",
  },
  {
    id: "modern",
    name: "Modern",
    description: "Tinted sidebar for contact & skills, bold header.",
  },
  {
    id: "minimal",
    name: "Minimal",
    description: "Airy, left-aligned, lots of white space.",
  },
  {
    id: "executive",
    name: "Executive",
    description: "Colour banner header and elegant section rules.",
  },
] as const;

export type ResumeTemplateId = (typeof resumeTemplates)[number]["id"];

export const resumeFonts = [
  { id: "sans", name: "Sans", className: "font-resume-sans" },
  { id: "serif", name: "Serif", className: "font-resume-serif" },
  { id: "mono", name: "Mono", className: "font-resume-mono" },
] as const;

/**
 * Changes the address bar without a router navigation. Passing the existing
 * history state keeps Next.js out of it; otherwise it treats the change as a
 * navigation and drops server actions that are still running.
 */
export const replaceUrl = (url: string) => window.history.replaceState(window.history.state, "", url);
