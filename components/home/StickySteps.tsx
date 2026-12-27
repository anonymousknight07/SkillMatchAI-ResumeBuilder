"use client";

import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const STEPS = [
  { title: "Checked.", text: "A live score reviews every section as you write — contact details, numbers, verbs, length." },
  { title: "Matched.", text: "Each application is compared to its job post, with missing keywords and a tailored summary." },
  { title: "Prepared.", text: "Interview questions, a cover letter and LinkedIn copy come from the same resume." },
];

const LAYERS = [
  "linear-gradient(160deg, #b07a3d 0%, #5c3d22 70%)",
  "linear-gradient(160deg, #c69256 0%, #774e28 60%, #2a1c10 100%)",
  "radial-gradient(90% 80% at 75% 20%, #efe4d2 0%, transparent 60%), linear-gradient(160deg, #a77f55 0%, #4a3220 70%, #1e140c 100%)",
];

const frost = "rounded-2xl border border-white/50 bg-[#f7f4ef]/90 text-slate-900 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.6)] backdrop-blur-md";

function StepMock({ step, progress }: { step: number; progress: number }) {
  if (step === 0) {
    const rows = ["Contact details", "Summary length", "Quantified impact", "Action verbs"];
    const done = Math.floor(progress * (rows.length + 1));
    return (
      <div className={cn(frost, "w-[320px] p-4")}>
        <p className="text-[12px] text-slate-500">Resume health</p>
        <p className="text-[22px] tracking-tight">Checking your resume</p>
        <ul className="mt-3 space-y-2 border-l border-dashed border-slate-300 pl-4">
          {rows.map((r, i) => (
            <li key={r} className="flex items-center justify-between rounded-full bg-white px-3 py-1.5 text-[12px]">
              {r}
              <span className={i < done ? "text-slate-900" : "text-slate-400"}>{i < done ? "✓ Passed" : "Checking…"}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  if (step === 1) {
    const kws = ["Figma", "Prototyping", "User research", "Design systems", "A/B testing", "Accessibility"];
    const shown = Math.ceil(progress * kws.length);
    return (
      <div className={cn(frost, "w-[320px] p-4")}>
        <p className="text-[12px] text-slate-500">Job match · Product Designer</p>
        <p className="text-[22px] tracking-tight tabular-nums">{Math.round(52 + progress * 35)}% fit</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {kws.map((k, i) => (
            <span
              key={k}
              className={cn(
                "rounded-full border px-2 py-0.5 text-[11px] transition-all duration-300",
                i < shown ? "border-slate-300 bg-white" : "border-dashed border-slate-300 text-slate-400"
              )}
            >
              {i < shown ? "✓ " : "+ "}
              {k}
            </span>
          ))}
        </div>
      </div>
    );
  }
  const qs = ["Tell me about a design you shipped that failed.", "How do you prioritise research?", "Walk me through your portfolio."];
  return (
    <div className={cn(frost, "w-[320px] p-4")}>
      <p className="text-[12px] text-slate-500">Interview prep</p>
      <p className="text-[22px] tracking-tight">8 likely questions</p>
      <ul className="mt-3 space-y-2">
        {qs.map((q, i) => (
          <li
            key={q}
            className={cn(
              "rounded-xl bg-white px-3 py-2 text-[12px] transition-all duration-300",
              progress * 3 > i ? "opacity-100" : "translate-y-1 opacity-30"
            )}
          >
            {q}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Dark band that pins while you scroll through three steps (like a scroll-driven story).
 * Steps are also clickable; the indicator dots on the left reflect progress.
 */
export default function StickySteps() {
  const wrap = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(0); // 0..1 across the whole pinned section

  useEffect(() => {
    const onScroll = () => {
      const el = wrap.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      setP(Math.min(1, Math.max(0, -r.top / Math.max(1, total))));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const step = Math.min(STEPS.length - 1, Math.floor(p * STEPS.length));
  const local = p * STEPS.length - step;

  const goTo = (i: number) => {
    const el = wrap.current;
    if (!el) return;
    const total = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: el.offsetTop + (total * (i + 0.15)) / STEPS.length, behavior: "smooth" });
  };

  return (
    <section id="how" className="on-dark bg-slate-900 text-cream">
      <div className="mx-auto max-w-[1440px] px-6 pt-24 lg:px-8 lg:pt-28">
        <h2 className="heading !text-cream text-[36px] leading-[1.15] md:text-[44px]">
          Every resume checked.
          <br />
          <span className="accent">Every application ready.</span>
        </h2>
      </div>

      <div ref={wrap} className="relative h-[260vh]">
        <div className="sticky top-0 flex h-screen items-center">
          <div className="mx-auto grid w-full max-w-[1440px] items-center gap-12 px-6 lg:grid-cols-[1.4fr_1fr] lg:px-8">
            {/* Stacked cards */}
            <div className="relative flex items-center gap-6">
              <div className="hidden flex-col gap-2 lg:flex" aria-hidden>
                {STEPS.map((_, i) => (
                  <span
                    key={i}
                    className={cn("size-1.5 rounded-full transition-colors", i === step ? "bg-cream" : "bg-cream/25")}
                  />
                ))}
              </div>
              <div className="relative aspect-[1.6/1] w-full max-w-[680px]">
                {LAYERS.map((bg, i) => {
                  const depth = i - step; // >0 behind, <0 already passed
                  return (
                    <div
                      key={i}
                      className="absolute inset-0 overflow-hidden rounded-2xl transition-all duration-700 ease-soft"
                      style={{
                        background: bg,
                        transform:
                          depth < 0
                            ? "translate(-6%, -10%) scale(0.92)"
                            : `translate(${depth * 4}%, ${-depth * 6}%) scale(${1 - depth * 0.04})`,
                        opacity: depth < -1 ? 0 : depth < 0 ? 0.35 : 1,
                        zIndex: 10 - Math.abs(depth),
                      }}
                    >
                      {i === step && (
                        <div className="flex size-full items-center justify-center">
                          <StepMock step={step} progress={local} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Steps */}
            <ol className="space-y-10">
              {STEPS.map((s, i) => (
                <li key={s.title}>
                  <button type="button" onClick={() => goTo(i)} className="w-full text-left">
                    <p className={cn("text-[28px] tracking-tight transition-colors", i === step ? "text-cream" : "text-cream/40")}>
                      {s.title}
                    </p>
                    <p className={cn("mt-2 max-w-md text-[15px] leading-relaxed transition-colors", i === step ? "text-cream/75" : "text-cream/35")}>
                      {s.text}
                    </p>
                    <div className="mt-4 h-px max-w-md bg-cream/15">
                      <div
                        className="h-px bg-cream transition-[width] duration-150"
                        style={{ width: i < step ? "100%" : i === step ? `${local * 100}%` : "0%" }}
                      />
                    </div>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      <p className="mx-auto max-w-xl px-6 pb-24 text-center text-[15px] leading-relaxed text-cream/60">
        Live checks, keyword matching and interview prep on every resume, so you send each application with confidence.
      </p>
    </section>
  );
}
