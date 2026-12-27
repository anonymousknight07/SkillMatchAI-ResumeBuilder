"use client";

import React, { useRef, useState } from "react";
import { Plus } from "lucide-react";
import AiSuggestions, { AiButton, Suggestion } from "@/components/common/AiSuggestions";
import { SortableList } from "@/components/common/SortableList";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import { generateEducationDescription } from "@/lib/actions/ai.actions";
import { useListField } from "@/lib/context/FormProvider";
import { formatDateRange, stripHtml } from "@/lib/resume/format";
import { EntryCard, Field, FormCard, useRemoveWithUndo } from "../FormParts";

const empty = () => ({ universityName: "", degree: "", major: "", startDate: "", endDate: "", description: "" });

const EducationForm = () => {
  const listRef = useRef<HTMLDivElement>(null);
  const field = useListField("education", empty);
  const fieldRef = useRef(field);
  fieldRef.current = field;
  const remove = useRemoveWithUndo(field, (item, i) => {
    const now = (fieldRef.current.isBlank ? [] : fieldRef.current.list).slice();
    now.splice(i, 0, item);
    fieldRef.current.replace(now);
  });
  const [added, setAdded] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [result, setResult] = useState<{ id: string; items: Suggestion[] } | null>(null);
  const { toast } = useToast();

  const generate = async (edu: any) => {
    if (!edu.universityName || !edu.degree) {
      toast({ title: "Two details first", description: "Add the school and degree, then generate.", variant: "destructive" });
      return;
    }
    setBusyId(edu._id);
    const r = await generateEducationDescription({
      entry: `${edu.degree}${edu.major ? ` in ${edu.major}` : ""} at ${edu.universityName}`,
      notes: edu.description,
    });
    setBusyId(null);
    if (!r.success) {
      toast({ title: "AI unavailable", description: r.error, variant: "destructive" });
      return;
    }
    setResult({ id: edu._id, items: r.data.map((d) => ({ label: d.activity_level, content: stripHtml(d.description) })) });
    setTimeout(() => listRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 100);
  };

  return (
    <div>
      <FormCard title="Education" hint="Degrees, bootcamps and courses that support the job you want.">
        <SortableList items={field.list} getId={(e) => e._id} onReorder={field.replace} className="space-y-3">
          {(item, index, handle) => (
            <EntryCard
              id={item._id}
              handle={handle}
              title={[item.degree, item.major].filter(Boolean).join(" in ") || item.universityName}
              subtitle={[(item.degree || item.major) && item.universityName, formatDateRange(item.startDate, item.endDate)].filter(Boolean).join(" · ")}
              placeholder="New education"
              defaultOpen={index === 0 || item._id === added}
              onRemove={() => remove(item._id, "Education")}
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="School" className="sm:col-span-2">
                  {(id) => <Input id={id} value={item.universityName ?? ""} onChange={(e) => field.update(item._id, "universityName", e.target.value)} />}
                </Field>
                <Field label="Degree">
                  {(id) => <Input id={id} placeholder="B.Tech, MSc…" value={item.degree ?? ""} onChange={(e) => field.update(item._id, "degree", e.target.value)} />}
                </Field>
                <Field label="Subject">
                  {(id) => <Input id={id} value={item.major ?? ""} onChange={(e) => field.update(item._id, "major", e.target.value)} />}
                </Field>
                <Field label="Start">
                  {(id) => <Input id={id} type="month" value={(item.startDate ?? "").slice(0, 7)} onChange={(e) => field.update(item._id, "startDate", e.target.value)} />}
                </Field>
                <Field label="End" hint="Leave empty if you're still studying.">
                  {(id) => <Input id={id} type="month" value={(item.endDate ?? "").slice(0, 7)} onChange={(e) => field.update(item._id, "endDate", e.target.value)} />}
                </Field>
                <div className="space-y-2 sm:col-span-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-slate-700">Details</span>
                    <AiButton loading={busyId === item._id} disabled={!!busyId} onClick={() => generate(item)}>
                      Suggest
                    </AiButton>
                  </div>
                  <Textarea
                    aria-label="Details"
                    value={item.description ?? ""}
                    onChange={(e) => field.update(item._id, "description", e.target.value)}
                    placeholder="Relevant courses, thesis, grades, honours, activities…"
                  />
                </div>
              </div>
            </EntryCard>
          )}
        </SortableList>
        <Button variant="outline" size="sm" className="mt-4" onClick={() => setAdded(field.add())}>
          <Plus className="size-4" /> Add education
        </Button>
      </FormCard>

      <AiSuggestions
        ref={listRef}
        items={result?.items ?? []}
        onPick={(s) => {
          field.update(result!.id, "description", s.content);
          setResult(null);
        }}
        onClose={() => setResult(null)}
      />
    </div>
  );
};

export default EducationForm;
