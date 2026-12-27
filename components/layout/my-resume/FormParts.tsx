"use client";

import React, { useId, useState } from "react";
import { ChevronDown, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ToastAction } from "@/components/ui/toast";
import { useToast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";
import { useEntryFocus } from "./EditorUI";

export function FormCard({
  title,
  hint,
  action,
  children,
}: {
  title: string;
  hint: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="panel p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl tracking-[-0.02em] text-slate-900">{title}</h2>
          <p className="mt-1 text-sm text-slate-500">{hint}</p>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Label wired to its control through a generated id. */
export function Field({
  label,
  hint,
  className,
  children,
}: {
  label: string;
  hint?: string;
  className?: string;
  children: (id: string) => React.ReactNode;
}) {
  const id = useId();
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium text-slate-700">
        {label}
      </label>
      {children(id)}
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

/** One collapsible entry with a drag handle, summary line and delete button. */
export function EntryCard({
  id,
  handle,
  title,
  subtitle,
  placeholder,
  defaultOpen,
  onRemove,
  children,
}: {
  id: string;
  handle: React.ReactNode;
  title?: string;
  subtitle?: string;
  placeholder: string;
  defaultOpen: boolean;
  onRemove: () => void;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const { ref, flash } = useEntryFocus(id, () => setOpen(true));

  return (
    <div
      ref={ref}
      className={cn(
        "rounded-xl border bg-white transition-[border-color,box-shadow] duration-500",
        flash ? "border-sky-500 ring-4 ring-sky-500/15" : "border-slate-200"
      )}
    >
      <div className="flex items-center gap-1 p-2 pl-1.5">
        {handle}
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-1.5 py-1.5 text-left"
        >
          <span className="min-w-0 flex-1 truncate text-sm">
            <span className={title ? "font-medium text-slate-900" : "text-slate-400"}>{title || placeholder}</span>
            {subtitle && <span className="text-slate-500"> · {subtitle}</span>}
          </span>
          <ChevronDown className={cn("size-4 shrink-0 text-slate-400 transition-transform", open && "rotate-180")} />
        </button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="size-8 shrink-0 text-slate-400 hover:text-red-600"
          onClick={onRemove}
          aria-label={`Delete ${title || placeholder}`}
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
      {open && <div className="border-t border-slate-100 p-4">{children}</div>}
    </div>
  );
}

/** Deletes an entry and offers to put it back where it was. */
export function useRemoveWithUndo(list: {
  remove: (id: string) => { item: any; index: number };
}, restore: (item: any, index: number) => void) {
  const { toast } = useToast();
  return (id: string, label: string) => {
    const { item, index } = list.remove(id);
    const t = toast({
      title: `${label} deleted`,
      action: (
        <ToastAction
          altText="Undo"
          onClick={() => {
            restore(item, index);
            t.dismiss();
          }}
        >
          Undo
        </ToastAction>
      ),
    });
  };
}
