"use client";

import React, { useRef, useState } from "react";
import { Plus, Wand2 } from "lucide-react";
import RichTextEditor from "@/components/common/RichTextEditor";
import AiSuggestions, { AiButton, Suggestion } from "@/components/common/AiSuggestions";
import { SortableList } from "@/components/common/SortableList";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { enhanceBullets, generateExperienceDescription } from "@/lib/actions/ai.actions";
import { useFormContext, useListField } from "@/lib/context/FormProvider";
import { formatDateRange, stripHtml } from "@/lib/resume/format";
import { EntryCard, Field, FormCard, useRemoveWithUndo } from "../FormParts";

const empty = () => ({
  title: "",
  companyName: "",
  city: "",
  state: "",
  startDate: "",
  endDate: "",
  workSummary: "",
});

const ExperienceForm = () => {
  const listRef = useRef<HTMLDivElement>(null);
  const { formData } = useFormContext();
  const field = useListField("experience", empty);
  const remove = useRemoveWithUndo(field, (item, i) => {
    const now = (fieldRef.current.isBlank ? [] : fieldRef.current.list).slice();
    now.splice(i, 0, item);
    fieldRef.current.replace(now);
  });
  const fieldRef = useRef(field);
  fieldRef.current = field;

  const [added, setAdded] = useState<string | null>(null);
  const [busy, setBusy] = useState<{ id: string; kind: "generate" | "enhance" } | null>(null);
  const [result, setResult] = useState<{ id: string; title: string; items: Suggestion[] } | null>(null);
  const { toast } = useToast();

  const show = (id: string, title: string, items: Suggestion[]) => {
    setResult({ id, title, items });
    setTimeout(() => listRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 100);
  };
  const fail = (title: string, description: string) => toast({ title, description, variant: "destructive" });

  const generate = async (exp: any) => {
    if (!exp.title || !exp.companyName) return fail("Two details first", "Add the job title and company, then generate.");
    setBusy({ id: exp._id, kind: "generate" });
    const r = await generateExperienceDescription({
      role: exp.title,
      company: exp.companyName,
      targetJobTitle: formData?.jobTitle,
      notes: exp.workSummary,
    });
    setBusy(null);
    if (!r.success) return fail("AI unavailable", r.error);
    show(exp._id, `Ideas for ${exp.title}. Keep only what you really did`, r.data.map((d) => ({ label: d.activity_level, content: d.description, html: true })));
  };

  const enhance = async (exp: any) => {
    if (stripHtml(exp.workSummary).length < 15) return fail("Nothing to improve yet", "Write a bullet point or two first.");
    setBusy({ id: exp._id, kind: "enhance" });
    const r = await enhanceBullets({ html: exp.workSummary, role: exp.title, targetJobTitle: formData?.jobTitle });
    setBusy(null);
    if (!r.success) return fail("AI unavailable", r.error);
    show(exp._id, "Sharper version", [
      { label: r.data.changes.slice(0, 2).join(" · ") || "Stronger wording", content: r.data.improved, html: true },
    ]);
  };

  return (
    <div>
      <FormCard title="Experience" hint="Most recent first. Start each bullet with a verb and end with a result.">
        <SortableList items={field.list} getId={(e) => e._id} onReorder={field.replace} className="space-y-3">
          {(item, index, handle) => (
            <EntryCard
              id={item._id}
              handle={handle}
              title={item.title || item.companyName}
              subtitle={[item.title && item.companyName, formatDateRange(item.startDate, item.endDate)].filter(Boolean).join(" · ")}
              placeholder="New position"
              defaultOpen={index === 0 || item._id === added}
              onRemove={() => remove(item._id, "Position")}
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {[
                  ["title", "Job title"],
                  ["companyName", "Company"],
                  ["city", "City"],
                  ["state", "State or country"],
                ].map(([name, label]) => (
                  <Field key={name} label={label}>
                    {(id) => <Input id={id} value={item[name] ?? ""} onChange={(e) => field.update(item._id, name, e.target.value)} />}
                  </Field>
                ))}
                <Field label="Start">
                  {(id) => (
                    <Input id={id} type="month" value={(item.startDate ?? "").slice(0, 7)} onChange={(e) => field.update(item._id, "startDate", e.target.value)} />
                  )}
                </Field>
                <Field label="End" hint="Leave empty if you still work here.">
                  {(id) => (
                    <Input id={id} type="month" value={(item.endDate ?? "").slice(0, 7)} onChange={(e) => field.update(item._id, "endDate", e.target.value)} />
                  )}
                </Field>
                <div className="space-y-2 sm:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-medium text-slate-700">Achievements</span>
                    <div className="flex gap-2">
                      <AiButton icon={<Wand2 className="size-3.5" />} loading={busy?.id === item._id && busy?.kind === "enhance"} disabled={!!busy} onClick={() => enhance(item)}>
                        Improve mine
                      </AiButton>
                      <AiButton loading={busy?.id === item._id && busy?.kind === "generate"} disabled={!!busy} onClick={() => generate(item)}>
                        Suggest
                      </AiButton>
                    </div>
                  </div>
                  <RichTextEditor label="Achievements" value={item.workSummary || ""} onChange={(html) => field.update(item._id, "workSummary", html)} />
                </div>
              </div>
            </EntryCard>
          )}
        </SortableList>
        <Button variant="outline" size="sm" className="mt-4" onClick={() => setAdded(field.add())}>
          <Plus className="size-4" /> Add position
        </Button>
      </FormCard>

      <AiSuggestions
        ref={listRef}
        title={result?.title}
        items={result?.items ?? []}
        onPick={(s) => {
          field.update(result!.id, "workSummary", s.content);
          setResult(null);
        }}
        onClose={() => setResult(null)}
      />
    </div>
  );
};

export default ExperienceForm;
