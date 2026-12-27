"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next-nprogress-bar";
import { useUser } from "@clerk/nextjs";
import { ArrowRight } from "lucide-react";
import GrainShader from "./GrainShader";
import { saveTargetRole } from "@/lib/targetRole";

const ROLES = [
  "Product Designer",
  "Data Analyst",
  "Software Engineer",
  "Marketing Manager",
  "Nurse Practitioner",
  "Financial Analyst",
];

export default function Hero() {
  const router = useRouter();
  const user = useUser();
  const [role, setRole] = useState("");
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  const [focused, setFocused] = useState(false);

  // Rotate example roles in the placeholder while the field is empty.
  useEffect(() => {
    if (role || focused) return;
    const id = setInterval(() => setPlaceholderIdx((i) => (i + 1) % ROLES.length), 2600);
    return () => clearInterval(id);
  }, [role, focused]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    saveTargetRole(role);
    const next = `/templates${role.trim() ? `?role=${encodeURIComponent(role.trim())}` : ""}`;
    router.push(user?.isSignedIn ? next : `/sign-up?redirect_url=${encodeURIComponent(next)}`);
  };

  return (
    <section className="relative isolate flex min-h-[100svh] items-end overflow-hidden bg-[#2a1a10] text-[#f7f6f3] md:min-h-[92vh]">
      <GrainShader className="absolute inset-0 -z-10" />
      {/* Bottom scrim so text stays legible over bright areas. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-2/3 bg-gradient-to-t from-black/45 to-transparent" />

      <div className="mx-auto grid w-full max-w-[1440px] gap-8 px-6 pb-12 lg:grid-cols-[1fr_auto] lg:items-end lg:px-8 lg:pb-14">
        <div className="max-w-2xl animate-fade-up">
          <h1 className="text-[40px] font-normal leading-[1.12] tracking-[-0.025em] md:text-[56px]">
            Built for <span className="text-[#f7f6f3]/60">the job you want</span>
          </h1>
          <p className="mt-4 max-w-xl text-[19px] leading-[1.45] tracking-[-0.01em] text-[#f7f6f3]/90 md:text-[24px]">
            Resumes written with open-source AI, matched to real job posts, and ready to send in minutes.
          </p>
        </div>

        <form
          onSubmit={submit}
          className="flex w-full items-center gap-2 rounded-full border border-white/15 bg-black/30 p-1.5 pl-5 backdrop-blur-md transition-colors focus-within:border-white/40 focus-within:bg-black/40 lg:w-[460px] animate-fade-up [animation-delay:150ms]"
        >
          <label htmlFor="hero-role" className="sr-only">
            What role are you applying for?
          </label>
          <input
            id="hero-role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder={focused ? "What role are you applying for?" : `e.g. ${ROLES[placeholderIdx]}`}
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent text-[15px] text-[#f7f6f3] placeholder:text-[#f7f6f3]/55 focus:outline-none"
          />
          <button
            type="submit"
            className="group inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[#e8e2d8] px-4 text-[14px] font-medium text-slate-900 transition-colors hover:bg-white"
          >
            Build my resume
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </button>
        </form>
      </div>

      <a
        href="#features"
        className="absolute bottom-5 left-1/2 hidden -translate-x-1/2 font-mono text-[11px] uppercase tracking-[0.1em] text-[#f7f6f3]/60 transition-colors hover:text-[#f7f6f3] lg:block"
      >
        Scroll
      </a>
    </section>
  );
}
