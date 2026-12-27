"use client";

import React, { useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

const PROVIDERS = [
  {
    id: "groq",
    name: "Groq",
    model: "Llama 3.3 70B",
    note: "Free tier, very fast.",
    env: "GROQ_API_KEY=your_key\n# GROQ_MODEL=llama-3.3-70b-versatile",
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    model: "Llama 3.3 70B :free",
    note: "Many open models with free variants.",
    env: "OPENROUTER_API_KEY=your_key\n# OPENROUTER_MODEL=meta-llama/llama-3.3-70b-instruct:free",
  },
  {
    id: "hf",
    name: "Hugging Face",
    model: "Qwen 2.5 72B",
    note: "Open-weight models via Inference Providers.",
    env: "HF_TOKEN=your_token\n# HF_MODEL=Qwen/Qwen2.5-72B-Instruct",
  },
  {
    id: "ollama",
    name: "Ollama",
    model: "Qwen 2.5 7B, local",
    note: "100% on your machine. Nothing leaves it.",
    env: "# ollama pull qwen2.5:7b\nOLLAMA_BASE_URL=http://localhost:11434",
  },
];

export default function OpenModels() {
  const [active, setActive] = useState(PROVIDERS[3].id);
  const [copied, setCopied] = useState(false);
  const p = PROVIDERS.find((x) => x.id === active)!;

  return (
    <section id="open" className="mx-auto max-w-[1440px] scroll-mt-20 px-6 py-24 lg:px-8 lg:py-28">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:items-center">
        <div>
          <h2 className="heading text-[36px] leading-[1.15] md:text-[44px]">
            Runs on open models.
            <br />
            <span className="accent">Even on your own machine.</span>
          </h2>
          <p className="mt-6 max-w-md text-[15px] leading-relaxed text-slate-500">
            No vendor lock-in and no paid API required. Pick a free provider, or run everything locally with Ollama.
            If one provider is busy, the next one takes over automatically.
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div role="tablist" aria-label="AI providers" className="flex overflow-x-auto border-b border-slate-200 no-scrollbar">
            {PROVIDERS.map((x) => (
              <button
                key={x.id}
                role="tab"
                aria-selected={active === x.id}
                type="button"
                onClick={() => {
                  setActive(x.id);
                  setCopied(false);
                }}
                className={cn(
                  "relative shrink-0 px-5 py-3.5 text-[14px] transition-colors",
                  active === x.id ? "text-slate-900" : "text-slate-500 hover:text-slate-900"
                )}
              >
                {x.name}
                <span
                  className={cn(
                    "absolute inset-x-5 -bottom-px h-px bg-slate-900 transition-transform duration-300",
                    active === x.id ? "scale-x-100" : "scale-x-0"
                  )}
                />
              </button>
            ))}
          </div>
          <div key={p.id} className="p-6 animate-fade-up">
            <div className="flex items-baseline justify-between gap-4">
              <p className="text-[17px] text-slate-900">{p.model}</p>
              <p className="text-[13px] text-slate-500">{p.note}</p>
            </div>
            <div className="relative mt-4 rounded-xl bg-slate-900 p-4">
              <p className="eyebrow mb-2 !text-slate-400">.env.local</p>
              <pre className="whitespace-pre-wrap font-mono text-[12.5px] leading-relaxed text-cream">{p.env}</pre>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(p.env);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
                className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-cream transition-colors hover:bg-white/20"
              >
                {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
