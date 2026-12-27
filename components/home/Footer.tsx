"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next-nprogress-bar";
import { ArrowRight, Plus } from "lucide-react";
import Logo from "@/components/common/Logo";
import { saveSignUpEmail } from "@/lib/signUpEmail";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "Form editor", href: "/templates" },
      { label: "LaTeX editor", href: "/templates?kind=latex" },
      { label: "Job match", href: "/#features" },
      { label: "Career Studio", href: "/dashboard" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Template gallery", href: "/templates" },
      { label: "How it works", href: "/#how" },
      { label: "Open-source AI", href: "/#open" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Log in", href: "/sign-in" },
      { label: "Create account", href: "/sign-up" },
      { label: "My resumes", href: "/dashboard" },
    ],
  },
];

export default function Footer() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  return (
    <footer className="border-t border-slate-200 bg-cream text-slate-900">
      <div className="mx-auto max-w-[1440px] px-6 pt-16 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.2fr_2fr]">
          <div>
            <Link href="/" className="mb-8 inline-flex" aria-label="SkillMatch home">
              <Logo />
            </Link>
            <p className="text-[24px] leading-snug tracking-[-0.02em]">
              Built for people moving their careers forward.
              <br />
              <span className="text-slate-500">Start with your email.</span>
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!valid) return;
                saveSignUpEmail(email);
                router.push("/sign-up");
              }}
              className="mt-6 flex max-w-sm items-center rounded-full border border-slate-300 bg-white py-1 pl-5 pr-1 transition-colors focus-within:border-slate-900"
            >
              <label htmlFor="footer-email" className="sr-only">
                Email
              </label>
              <input
                id="footer-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="min-w-0 flex-1 bg-transparent py-2 text-[14px] placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!valid}
                aria-label="Create account with this email"
                className="flex size-9 items-center justify-center rounded-full transition-colors enabled:bg-slate-900 enabled:text-cream disabled:text-slate-400"
              >
                {valid ? <ArrowRight className="size-4" /> : <Plus className="size-4" />}
              </button>
            </form>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {COLUMNS.map((c) => (
              <div key={c.title}>
                <p className="text-[14px] text-slate-500">{c.title}</p>
                <ul className="mt-4 space-y-3">
                  {c.links.map((l) => (
                    <li key={l.label}>
                      <Link href={l.href} className="text-[15px] transition-colors hover:text-sky-700">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-16 border-t border-slate-200 py-6 text-[12px] leading-relaxed text-slate-500">
          SkillMatch drafts resume content with open-weight AI models. AI suggestions can be wrong — always review your
          resume, cover letter and interview answers before you send them. Keyword matching and the resume health score
          run in your browser.
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pb-8 text-[12px] text-slate-500">
          <span>© {new Date().getFullYear()} SkillMatch. All rights reserved.</span>
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1">
            <span className="size-1.5 rounded-full bg-sky-500" /> Open source · MIT licence
          </span>
        </div>
      </div>
    </footer>
  );
}
