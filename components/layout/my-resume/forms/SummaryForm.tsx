"use client";

import React, { useRef, useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import { generateSummary } from "@/lib/actions/ai.actions";
import { useFormContext } from "@/lib/context/FormProvider";
import { resumeToPlainText } from "@/lib/resume/format";
import AiSuggestions, { AiButton, Suggestion } from "@/components/common/AiSuggestions";
import { Field, FormCard } from "../FormParts";

const SummaryForm = () => {
  const listRef = useRef<HTMLDivElement>(null);
  const { formData, setFields } = useFormContext();
  const [busy, setBusy] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const { toast } = useToast();

  const summary: string = formData?.summary || "";
  const words = summary.split(/\s+/).filter(Boolean).length;
  const good = words >= 30 && words <= 90;

  const generate = async () => {
    setBusy(true);
    const result = await generateSummary({
      jobTitle: formData?.jobTitle,
      resumeText: resumeToPlainText({ ...formData, summary: "" }),
    });
    setBusy(false);
    if (!result.success) {
      toast({ title: "AI unavailable", description: result.error, variant: "destructive" });
      return;
    }
    setSuggestions(result.data.map((s) => ({ label: s.experience_level, content: s.summary })));
    setTimeout(() => listRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 100);
  };

  return (
    <div>
      <FormCard
        title="Summary"
        hint="Two to four sentences: who you are, what you do best, what you bring."
        action={<AiButton loading={busy} onClick={generate} />}
      >
        <Field label="Your summary">
          {(id) => (
            <Textarea
              id={id}
              className="min-h-[11em] leading-relaxed"
              value={summary}
              onChange={(e) => setFields({ summary: e.target.value })}
              placeholder="Full-stack engineer with 5 years building fintech products…"
            />
          )}
        </Field>
        <div className="mt-3 flex items-center gap-3">
          <div className="relative h-1 flex-1 rounded-full bg-slate-100">
            {/* Shaded range marks the ideal 30–90 words on a 0–120 scale. */}
            <span className="absolute inset-y-0 left-1/4 w-1/2 rounded-full bg-slate-200" />
            <span
              className={`absolute inset-y-0 left-0 rounded-full transition-[width] ${good ? "bg-emerald-600" : "bg-amber-500"}`}
              style={{ width: `${Math.min(100, (words / 120) * 100)}%` }}
            />
          </div>
          <span className="text-xs tabular-nums text-slate-500">
            {words} words {good ? "· good length" : "· aim for 30–90"}
          </span>
        </div>
      </FormCard>

      <AiSuggestions
        ref={listRef}
        items={suggestions}
        disabled={busy}
        onPick={(s) => setFields({ summary: s.content }, "summary:ai")}
        onClose={() => setSuggestions([])}
      />
    </div>
  );
};

export default SummaryForm;
