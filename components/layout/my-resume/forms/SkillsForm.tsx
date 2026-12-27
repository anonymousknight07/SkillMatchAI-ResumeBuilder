"use client";

import React, { useState } from "react";
import { Plus, Sparkles, X } from "lucide-react";
import { useFormContext, useListField } from "@/lib/context/FormProvider";
import { SortableList } from "@/components/common/SortableList";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { suggestSkills, SkillSuggestion } from "@/lib/actions/ai.actions";
import { useToast } from "@/components/ui/use-toast";
import { AiButton } from "@/components/common/AiSuggestions";
import { resumeToPlainText } from "@/lib/resume/format";
import { cn } from "@/lib/utils";
import { FormCard } from "../FormParts";

const LEVELS = ["Beginner", "Basic", "Good", "Strong", "Expert"];

function Level({ value, onChange, name }: { value: number; onChange: (v: number) => void; name: string }) {
  return (
    <div role="radiogroup" aria-label={`${name || "Skill"} level`} className="flex shrink-0 items-center">
      {LEVELS.map((label, i) => (
        <button
          key={label}
          type="button"
          role="radio"
          aria-checked={value === i + 1}
          aria-label={label}
          title={label}
          onClick={() => onChange(i + 1)}
          className="group/dot p-1"
        >
          <span
            className={cn(
              "block size-2.5 rounded-full transition-all group-hover/dot:scale-125",
              i < value ? "bg-slate-900" : "bg-slate-200"
            )}
          />
        </button>
      ))}
    </div>
  );
}

const SkillsForm = () => {
  const { formData } = useFormContext();
  const field = useListField("skills", () => ({ name: "", rating: 3 }));
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [suggested, setSuggested] = useState<SkillSuggestion[]>([]);
  const { toast } = useToast();

  const skills = field.isBlank ? [] : field.list;
  const existing = new Set(skills.map((s) => String(s.name ?? "").trim().toLowerCase()));

  /** Adds one or more comma-separated skills, skipping ones already listed. */
  const addMany = (text: string) => {
    const names = Array.from(new Set(text.split(/[,\n;]/).map((n) => n.trim()).filter(Boolean)));
    const fresh = names.filter((n) => !existing.has(n.toLowerCase()));
    if (fresh.length) field.addMany(fresh.map((name) => ({ name })));
    setDraft("");
  };

  const suggest = async () => {
    setBusy(true);
    const r = await suggestSkills({
      jobTitle: formData?.jobTitle,
      existing: skills.map((s) => s.name).filter(Boolean),
      jobDescription: formData?.targetJobDescription,
      resumeText: resumeToPlainText(formData),
    });
    setBusy(false);
    if (!r.success) {
      toast({ title: "AI unavailable", description: r.error, variant: "destructive" });
      return;
    }
    setSuggested(r.data);
  };

  return (
    <FormCard
      title="Skills"
      hint="Aim for 6 to 20, strongest first. Use the words job posts use."
      action={
        <AiButton loading={busy} onClick={suggest}>
          Suggest skills
        </AiButton>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          addMany(draft);
        }}
        className="flex gap-2"
      >
        <Input
          value={draft}
          onChange={(e) => (/[,\n;]$/.test(e.target.value) ? addMany(e.target.value) : setDraft(e.target.value))}
          placeholder="Type a skill and press Enter, or paste a list with commas"
          aria-label="Add a skill"
        />
        <Button type="submit" variant="outline" disabled={!draft.trim()}>
          <Plus className="size-4" /> Add
        </Button>
      </form>

      {suggested.length > 0 && (
        <div className="mt-4 rounded-xl bg-sky-50 p-4 animate-fade-up">
          <p className="mb-2.5 flex items-center gap-1.5 text-xs text-sky-700">
            <Sparkles className="size-3.5" /> Suggested for {formData?.jobTitle || "your profile"}. Add only what you can back up.
          </p>
          <div className="flex flex-wrap gap-1.5">
            {suggested.map((s) => {
              const on = existing.has(s.name.toLowerCase());
              return (
                <button
                  key={s.name}
                  type="button"
                  title={s.reason}
                  disabled={on}
                  onClick={() => addMany(s.name)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs transition-colors",
                    on ? "border-transparent bg-white/60 text-slate-400" : "border-sky-200 bg-white text-slate-900 hover:border-slate-900"
                  )}
                >
                  {on ? "✓" : "+"} {s.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {skills.length === 0 ? (
        <p className="mt-5 rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500">
          No skills yet. Add your first one above.
        </p>
      ) : (
        <SortableList items={skills} getId={(s) => s._id} onReorder={field.replace} className="mt-4 space-y-1.5">
          {(item, _i, handle) => (
            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white py-1 pl-1 pr-1.5">
              {handle}
              <input
                value={item.name ?? ""}
                aria-label="Skill name"
                onChange={(e) => field.update(item._id, "name", e.target.value)}
                className="min-w-0 flex-1 rounded bg-transparent px-1.5 py-1.5 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20"
              />
              <span className="hidden w-16 text-right text-xs text-slate-500 sm:block">{LEVELS[(item.rating || 3) - 1]}</span>
              <Level name={item.name} value={item.rating || 3} onChange={(v) => field.update(item._id, "rating", v)} />
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-8 shrink-0 text-slate-400 hover:text-red-600"
                onClick={() => field.remove(item._id)}
                aria-label={`Delete ${item.name || "skill"}`}
              >
                <X className="size-4" />
              </Button>
            </div>
          )}
        </SortableList>
      )}
    </FormCard>
  );
};

export default SkillsForm;
