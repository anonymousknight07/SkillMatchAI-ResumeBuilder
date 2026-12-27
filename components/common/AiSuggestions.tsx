"use client";

import React, { forwardRef } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { AI_OFF, useAiStatus } from "@/lib/useAiStatus";
import { cn } from "@/lib/utils";
import { Check, Loader2, Sparkles, X } from "lucide-react";

export interface Suggestion {
  label: string;
  content: string;
  html?: boolean;
}

/** Card list showing AI-generated alternatives the user can apply with one click. */
const AiSuggestions = forwardRef<
  HTMLDivElement,
  {
    title?: string;
    items: Suggestion[];
    onPick: (item: Suggestion) => void;
    onClose?: () => void;
    disabled?: boolean;
  }
>(({ title = "AI suggestions", items, onPick, onClose, disabled }, ref) => {
  if (!items.length) return null;

  return (
    <div ref={ref} className="mt-5 scroll-mt-24 animate-fade-up">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-medium text-slate-900">
          <Sparkles className="size-4 text-sky-600" /> {title}
        </h3>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-900/[0.06] hover:text-slate-700"
            aria-label="Dismiss suggestions"
          >
            <X className="size-4" />
          </button>
        )}
      </div>
      <div className="grid gap-3">
        {items.map((item, i) => (
          <div
            key={i}
            className="group rounded-xl border border-slate-200 bg-white p-4 transition hover:border-sky-400/60"
          >
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="rounded-full bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-medium text-sky-700">
                {item.label}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={disabled}
                onClick={() => onPick(item)}
                className="h-7 gap-1 border-sky-500/30 text-xs text-sky-700 hover:bg-sky-50"
              >
                <Check className="size-3.5" /> Use this
              </Button>
            </div>
            {item.html ? (
              <div
                className="resume-rich text-sm text-slate-700"
                dangerouslySetInnerHTML={{ __html: item.content }}
              />
            ) : (
              <p className="text-sm text-slate-700">{item.content}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
});
AiSuggestions.displayName = "AiSuggestions";

export default AiSuggestions;

export function AiButton({
  loading,
  icon,
  onClick,
  children = "Generate with AI",
  disabled,
}: {
  loading?: boolean;
  icon?: React.ReactNode;
  onClick: () => void;
  children?: React.ReactNode;
  disabled?: boolean;
}) {
  const { off } = useAiStatus();
  const { toast } = useToast();
  return (
    <Button
      variant="outline"
      onClick={off ? () => toast(AI_OFF) : onClick}
      title={off ? AI_OFF.title : undefined}
      type="button"
      size="sm"
      className={cn(
        "h-8 gap-1.5",
        off
          ? "border-dashed border-slate-300 bg-transparent text-slate-500 hover:text-slate-700"
          : "border-sky-500/30 bg-sky-50/80 text-sky-700 hover:bg-sky-100/80 hover:text-sky-800"
      )}
      disabled={loading || disabled}
    >
      {loading ? <Loader2 className="size-3.5 animate-spin" /> : icon ?? <Sparkles className="size-3.5" />}
      {children}
    </Button>
  );
}
