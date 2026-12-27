"use client";

import { useEffect, useState } from "react";
import { getAiStatus } from "@/lib/actions/ai.actions";

type AiStatus = Awaited<ReturnType<typeof getAiStatus>>;

// Asked once per visit and shared by every button and tab.
let request: Promise<AiStatus | null> | null = null;

/** `off` is true only when we know that no AI provider is set up. */
export function useAiStatus() {
  const [status, setStatus] = useState<AiStatus | null>(null);
  useEffect(() => {
    let live = true;
    request ??= getAiStatus().catch(() => {
      request = null;
      return null;
    });
    request.then((s) => live && setStatus(s));
    return () => {
      live = false;
    };
  }, []);
  return { status, off: status?.configured === false };
}

/** Whoever runs the app locally gets the fix; visitors of a live site get plain words. */
export const AI_OFF = {
  title: "AI writing is off",
  description:
    process.env.NODE_ENV === "production"
      ? "It isn't switched on for this site yet. Everything else works."
      : "Add a free Groq key as GROQ_API_KEY in .env.local, then restart the app.",
};
