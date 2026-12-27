"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";

/** Small "dots on dashed rails" glyph. Dots re-arrange on hover and periodically when visible. */
function DotGlyph({ seed }: { seed: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const make = useCallback(
    (s: number) => Array.from({ length: 6 }, (_, i) => Math.round(((Math.sin(s * 9.1 + i * 2.7) + 1) / 2) * 44)),
    []
  );
  const [ys, setYs] = useState(() => make(seed));
  const [visible, setVisible] = useState(false);
  const tick = useRef(seed);

  const shuffle = useCallback(() => {
    tick.current += 1.37;
    setYs(make(tick.current));
  }, [make]);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.4 });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(shuffle, 2400 + seed * 300);
    return () => clearInterval(id);
  }, [visible, shuffle, seed]);

  return (
    <div ref={ref} onMouseEnter={shuffle} className="flex h-16 gap-3" aria-hidden>
      {ys.map((y, i) => (
        <div key={i} className="relative w-px border-l border-dashed border-slate-400/70">
          <span
            className="absolute -left-[3.5px] size-[7px] bg-slate-900 transition-[top] duration-700 ease-soft"
            style={{ top: y }}
          />
        </div>
      ))}
    </div>
  );
}

const PILLARS = [
  {
    label: "Match",
    lead: "Fit the job, not a guess.",
    text: "Paste a job post and see the keywords you hit and miss, plus a recruiter-style fit score.",
  },
  {
    label: "Write",
    lead: "Words that sound like you, sharper.",
    text: "AI drafts summaries and bullet points from your real experience, and never invents numbers.",
  },
  {
    label: "Prepare",
    lead: "Walk in ready.",
    text: "Cover letters in your tone, likely interview questions and LinkedIn copy, all from one resume.",
  },
];

export default function Pillars() {
  return (
    <section id="features" className="mx-auto max-w-[1440px] scroll-mt-20 px-6 py-24 lg:px-8 lg:py-32">
      <h2 className="heading max-w-3xl text-[36px] leading-[1.15] md:text-[44px]">
        Your next job is specific.
        <br />
        <span className="accent">Your resume should be too.</span>
      </h2>

      <div className="mt-16 grid md:grid-cols-3">
        {PILLARS.map((p, i) => (
          <article
            key={p.label}
            className="group border-l border-slate-200 px-6 py-8 transition-colors hover:bg-white/60 md:min-h-[260px]"
          >
            <DotGlyph seed={i + 1} />
            <p className="eyebrow mt-12">{p.label}</p>
            <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-slate-500">
              <span className="text-slate-900">{p.lead}</span> {p.text}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
