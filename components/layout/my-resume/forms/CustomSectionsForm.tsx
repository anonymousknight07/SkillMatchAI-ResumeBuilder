"use client";

import React, { useRef, useState } from "react";
import { Plus } from "lucide-react";
import RichTextEditor from "@/components/common/RichTextEditor";
import { SortableList } from "@/components/common/SortableList";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useListField } from "@/lib/context/FormProvider";
import { stripHtml } from "@/lib/resume/format";
import { EntryCard, Field, FormCard, useRemoveWithUndo } from "../FormParts";

const IDEAS = ["Projects", "Certifications", "Languages", "Awards", "Volunteering", "Publications"];

const CustomSectionsForm = () => {
  const field = useListField("customSections", () => ({ title: "", content: "" }));
  const fieldRef = useRef(field);
  fieldRef.current = field;
  const remove = useRemoveWithUndo(field, (item, i) => {
    const now = (fieldRef.current.isBlank ? [] : fieldRef.current.list).slice();
    now.splice(i, 0, item);
    fieldRef.current.replace(now);
  });
  const [added, setAdded] = useState<string | null>(null);

  const sections = field.isBlank ? [] : field.list;
  const used = new Set(sections.map((s) => String(s.title ?? "").toLowerCase()));
  const add = (title = "") => setAdded(field.addMany([{ title }])[0]);

  return (
    <FormCard title="Extra sections" hint="Anything else that helps your case. A section shows once it has a title and content.">
      <div className="mb-4 flex flex-wrap gap-1.5">
        {IDEAS.filter((i) => !used.has(i.toLowerCase())).map((i) => (
          <button
            key={i}
            type="button"
            onClick={() => add(i)}
            className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-700 transition-colors hover:border-slate-900 hover:text-slate-900"
          >
            + {i}
          </button>
        ))}
      </div>
      <SortableList items={sections} getId={(s) => s._id} onReorder={field.replace} className="space-y-3">
        {(item, index, handle) => (
          <EntryCard
            id={item._id}
            handle={handle}
            title={item.title}
            subtitle={stripHtml(item.content).split("\n")[0]}
            placeholder="New section"
            defaultOpen={index === 0 || item._id === added}
            onRemove={() => remove(item._id, "Section")}
          >
            <div className="space-y-4">
              <Field label="Section title">
                {(id) => <Input id={id} value={item.title ?? ""} onChange={(e) => field.update(item._id, "title", e.target.value)} />}
              </Field>
              <RichTextEditor label="Section content" value={item.content || ""} onChange={(html) => field.update(item._id, "content", html)} />
            </div>
          </EntryCard>
        )}
      </SortableList>
      <Button variant="outline" size="sm" className="mt-4" onClick={() => add()}>
        <Plus className="size-4" /> Add your own
      </Button>
    </FormCard>
  );
};

export default CustomSectionsForm;
