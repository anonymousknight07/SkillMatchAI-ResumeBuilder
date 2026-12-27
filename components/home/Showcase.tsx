"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next-nprogress-bar";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import ResumeDocument from "@/components/resume/ResumeDocument";
import { SAMPLE_RESUME } from "@/lib/latex/templates";
import { cn } from "@/lib/utils";

/** Warm, photographic-feeling backdrops built from gradients (no stock photos). */
const BACKDROPS = [
  "radial-gradient(90% 70% at 20% 15%, #d79a64 0%, transparent 60%), linear-gradient(150deg, #a8582e 0%, #6b2f17 55%, #2b130a 100%)",
  "radial-gradient(80% 70% at 85% 20%, #f1e2c8 0%, transparent 55%), linear-gradient(200deg, #8a6a45 0%, #3b2a1b 60%, #15100b 100%)",
  "radial-gradient(90% 80% at 40% 30%, #f3dcb0 0%, transparent 60%), linear-gradient(170deg, #c79a52 0%, #8c6230 50%, #3c2712 100%)",
  "radial-gradient(90% 70% at 25% 85%, #e2b884 0%, transparent 60%), linear-gradient(20deg, #9a6a3c 0%, #54351d 55%, #1f130b 100%)",
  "radial-gradient(80% 70% at 70% 80%, #e7c9a0 0%, transparent 60%), linear-gradient(130deg, #5a4633 0%, #2e2419 60%, #120e0a 100%)",
];

const frost = "rounded-2xl border border-white/50 bg-[#f7f4ef]/85 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.5)] backdrop-blur-md";

function useInView<T extends Element>(threshold = 0.35) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setInView(true), { threshold });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, inView] as const;
}

function MatchMock() {
  const [ref, inView] = useInView<HTMLDivElement>();
  const [score, setScore] = useState(0);
  useEffect(() => {
    if (!inView) return;
    let n = 0;
    const id = setInterval(() => {
      n += 3;
      setScore(Math.min(87, n));
      if (n >= 87) clearInterval(id);
    }, 22);
    return () => clearInterval(id);
  }, [inView]);
  const kw = [
    ["Figma", true],
    ["Design systems", true],
    ["User research", true],
    ["A/B testing", false],
    ["Accessibility", true],
    ["SQL", false],
  ] as const;
  return (
    <div ref={ref} className={cn(frost, "w-[78%] p-4 text-slate-900")}>
      <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">Job match · Product Designer</p>
      <div className="mt-2 flex items-end gap-2">
        <span className="text-[40px] leading-none tracking-tight tabular-nums">{score}</span>
        <span className="pb-1 text-sm text-slate-500">% keyword fit</span>
      </div>
      <div className="mt-2 h-1.5 rounded-full bg-slate-200">
        <div className="h-1.5 rounded-full bg-slate-900 transition-[width] duration-300" style={{ width: `${score}%` }} />
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {kw.map(([k, hit], i) => (
          <span
            key={k}
            className={cn(
              "rounded-full border px-2 py-0.5 text-[11px] transition-all duration-500",
              hit ? "border-slate-300 bg-white" : "border-dashed border-slate-400 text-slate-500",
              inView ? "opacity-100" : "translate-y-1 opacity-0"
            )}
            style={{ transitionDelay: `${300 + i * 90}ms` }}
          >
            {hit ? "✓ " : "+ "}
            {k}
          </span>
        ))}
      </div>
    </div>
  );
}

function LatexMock() {
  const [state, setState] = useState<"idle" | "compiling" | "done">("done");
  const run = () => {
    setState("compiling");
    setTimeout(() => setState("done"), 1100);
  };
  return (
    <div className={cn(frost, "w-[80%] overflow-hidden text-slate-900")}>
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5">
        <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">resume.tex</span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            run();
          }}
          className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2.5 py-1 text-[11px] text-cream transition-colors hover:bg-slate-700"
        >
          {state === "compiling" ? <Loader2 className="size-3 animate-spin" /> : <Check className="size-3" />}
          {state === "compiling" ? "Compiling" : "Recompile"}
        </button>
      </div>
      <pre className="px-4 py-3 font-mono text-[11px] leading-[1.7] text-slate-600">
        <span className="text-sky-700">\section</span>{"{Experience}\n"}
        <span className="text-sky-700">\textbf</span>{"{Senior Designer}"} <span className="text-slate-400">\hfill</span>{" 2021--Now\n"}
        <span className="text-sky-700">\begin</span>{"{itemize}\n  "}
        <span className="text-sky-700">\item</span>{" Lifted conversion by 18\\%\n"}
        <span className="text-sky-700">\end</span>{"{itemize}"}
      </pre>
      <div className="border-t border-slate-200 px-4 py-2 text-[11px] text-slate-500">
        {state === "compiling" ? "Running pdfLaTeX…" : "PDF up to date · 1 page"}
      </div>
    </div>
  );
}

function TemplatesMock() {
  const ids = ["minimal", "classic", "modern"];
  return (
    <div className="relative h-[78%] w-[70%]">
      {ids.map((t, i) => (
        <div
          key={t}
          className="absolute top-0 h-full w-[62%] overflow-hidden rounded-lg bg-white shadow-[0_20px_40px_-15px_rgba(0,0,0,0.6)] transition-transform duration-500 ease-soft group-hover:[transform:var(--spread)]"
          style={
            {
              left: `${i * 19}%`,
              zIndex: i,
              transform: `rotate(${(i - 1) * 4}deg)`,
              "--spread": `rotate(${(i - 1) * 8}deg) translateX(${(i - 1) * 18}px) translateY(${i === 1 ? -10 : 0}px)`,
            } as React.CSSProperties
          }
        >
          <div className="resume-thumb absolute left-0 top-0" style={{ transform: "scale(0.24)" }}>
            <ResumeDocument
              data={{ ...SAMPLE_RESUME, template: t, themeColor: ["#57534E", "#774E28", "#0F766E"][i] }}
              className="shadow-none"
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function HealthMock() {
  const rows = [
    ["Contact details complete", true],
    ["Every role has achievements", true],
    ["Quantified impact", true],
    ["Starts with action verbs", false],
  ] as const;
  return (
    <div className={cn(frost, "w-[74%] p-4 text-slate-900")}>
      <div className="flex items-center justify-between">
        <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">Resume health</p>
        <span className="rounded-full bg-slate-900 px-2 py-0.5 text-[11px] text-cream">A · 92</span>
      </div>
      <ul className="mt-3 space-y-2">
        {rows.map(([r, ok]) => (
          <li key={r} className="flex items-center justify-between rounded-lg bg-white/80 px-3 py-2 text-[12px]">
            {r}
            <span className={ok ? "text-slate-900" : "text-sky-700"}>{ok ? "✓" : "1 tip"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TrackerMock() {
  const [stage, setStage] = useState(1);
  const stages = ["Saved", "Applied", "Interview", "Offer"];
  return (
    <div className={cn(frost, "w-[80%] p-4 text-slate-900")}>
      <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">Applications</p>
      <div className="mt-3 rounded-lg bg-white px-3 py-2.5">
        <p className="text-[13px]">Product Designer</p>
        <p className="text-[12px] text-slate-500">Northwind · 87% match</p>
      </div>
      <div className="mt-3 flex gap-1">
        {stages.map((s, i) => (
          <button
            key={s}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setStage(i);
            }}
            className="flex-1 text-left"
          >
            <span className={cn("block h-1 rounded-full transition-colors duration-500", i <= stage ? "bg-slate-900" : "bg-slate-300")} />
            <span className={cn("mt-1.5 block text-[11px]", i === stage ? "text-slate-900" : "text-slate-500")}>{s}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

const CARDS = [
  {
    title: "Match any job post in seconds.",
    text: "Keyword coverage is checked in your browser; an open model adds a recruiter's view and a tailored summary.",
    mock: <MatchMock />,
    href: "/sign-up",
  },
  {
    title: "Write LaTeX. See the PDF.",
    text: "A code editor next to a real PDF that recompiles as you type, with errors you can click and fix with AI.",
    mock: <LatexMock />,
    href: "/templates?kind=latex",
  },
  {
    title: "Nine designs, one click away.",
    text: "Form-based templates with any accent colour, or LaTeX classics. Switch any time — your content stays put.",
    mock: <TemplatesMock />,
    href: "/templates",
  },
  {
    title: "From saved to offer, on one board.",
    text: "Track every job, the resume you sent and when to follow up. Drag it along as things move.",
    mock: <TrackerMock />,
    href: "/applications",
  },
  {
    title: "A second pair of eyes, always on.",
    text: "A live score flags weak verbs, missing numbers and clichés while you write. No AI needed, nothing sent.",
    mock: <HealthMock />,
    href: "/sign-up",
  },
];

export default function Showcase() {
  const router = useRouter();
  const rail = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  const update = () => {
    const el = rail.current;
    if (!el) return;
    setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
  };

  const scrollBy = (dir: 1 | -1) => {
    const el = rail.current;
    if (!el) return;
    const card = el.querySelector("article") as HTMLElement | null;
    el.scrollBy({ left: dir * ((card?.offsetWidth ?? 400) + 32), behavior: "smooth" });
  };

  return (
    <section className="py-24 lg:py-32">
      <div className="mx-auto flex max-w-[1440px] items-end justify-between gap-6 px-6 lg:px-8">
        <h2 className="heading text-[36px] leading-[1.15] md:text-[44px]">
          Write it faster.
          <br />
          <span className="accent">Tailor it in one place.</span>
        </h2>
        <div className="hidden gap-2 md:flex">
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            disabled={edge.start}
            aria-label="Previous"
            className="flex size-11 items-center justify-center rounded-full border border-slate-300 transition-colors hover:border-slate-900 disabled:opacity-30"
          >
            <ArrowLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            disabled={edge.end}
            aria-label="Next"
            className="flex size-11 items-center justify-center rounded-full border border-slate-300 transition-colors hover:border-slate-900 disabled:opacity-30"
          >
            <ArrowRight className="size-4" />
          </button>
        </div>
      </div>

      <div
        ref={rail}
        onScroll={update}
        className="no-scrollbar mt-14 flex snap-x snap-mandatory gap-8 overflow-x-auto scroll-smooth px-6 pb-4 scroll-pl-6 lg:px-[max(2rem,calc((100vw_-_1440px)/2_+_2rem))] lg:scroll-pl-[max(2rem,calc((100vw_-_1440px)/2_+_2rem))]"
      >
        {CARDS.map((c, i) => (
          <article key={c.title} className="group w-[82vw] shrink-0 snap-start sm:w-[420px] lg:w-[440px]">
            <div
              onClick={() => router.push(c.href)}
              className="block cursor-pointer"
              aria-hidden
            >
              <div
                className="relative flex aspect-[1/0.92] items-center justify-center overflow-hidden rounded-xl transition-transform duration-500 group-hover:scale-[0.985]"
                style={{ background: BACKDROPS[i] }}
              >
                <div className="pointer-events-none absolute inset-0 opacity-[0.18] mix-blend-overlay [background-image:url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22120%22 height=%22120%22><filter id=%22n%22><feTurbulence type=%22fractalNoise%22 baseFrequency=%220.9%22 numOctaves=%222%22/></filter><rect width=%22120%22 height=%22120%22 filter=%22url(%23n)%22/></svg>')]" />
                <div className="relative flex size-full items-center justify-center" aria-hidden={i !== 1 && i !== 3}>{c.mock}</div>
              </div>
            </div>
            <h3 className="mt-5 text-[17px] text-slate-900">
              <Link href={c.href} className="hover:underline underline-offset-4">
                {c.title}
              </Link>
            </h3>
            <p className="mt-1.5 max-w-[400px] text-[14px] leading-relaxed text-slate-500">{c.text}</p>
          </article>
        ))}
        <div className="w-px shrink-0" aria-hidden />
      </div>
    </section>
  );
}
