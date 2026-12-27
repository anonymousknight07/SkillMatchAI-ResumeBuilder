"use client";

import React from "react";
import { Eye, EyeOff, ListOrdered } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { SortableList } from "@/components/common/SortableList";
import { useFormContext } from "@/lib/context/FormProvider";
import { SECTION_LABELS, getHiddenSections, getSectionOrder } from "@/lib/resume/sections";
import { cn } from "@/lib/utils";

/** Reorder resume sections and leave some out without deleting them. */
export default function SectionsPopover() {
  const { formData, setFields } = useFormContext();
  const order = getSectionOrder(formData);
  const hidden = getHiddenSections(formData);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button size="sm" variant="outline">
          <ListOrdered className="size-4" /> Sections
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72" align="start">
        <p className="mb-3 text-xs text-slate-500">
          Drag to change the order. Hidden sections stay in your editor but not on the resume or its link.
        </p>
        <SortableList items={order} getId={(s) => s} onReorder={(next) => setFields({ sectionOrder: next })} className="space-y-1">
          {(id, _i, handle) => {
            const off = hidden.includes(id);
            return (
              <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white py-1 pl-1 pr-1.5">
                {handle}
                <span className={cn("flex-1 text-sm", off ? "text-slate-400 line-through" : "text-slate-900")}>
                  {SECTION_LABELS[id]}
                </span>
                <button
                  type="button"
                  aria-label={`${off ? "Show" : "Hide"} ${SECTION_LABELS[id]}`}
                  onClick={() => setFields({ hiddenSections: off ? hidden.filter((h) => h !== id) : [...hidden, id] })}
                  className="rounded p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                >
                  {off ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            );
          }}
        </SortableList>
        {formData?.template === "modern" && (
          <p className="mt-3 text-xs text-slate-500">The Modern template keeps skills and education in its sidebar.</p>
        )}
      </PopoverContent>
    </Popover>
  );
}
