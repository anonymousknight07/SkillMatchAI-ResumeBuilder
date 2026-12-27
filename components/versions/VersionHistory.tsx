"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Bookmark, Clock, History, Loader2, RotateCcw, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import ScaledResume from "@/components/resume/ScaledResume";
import {
  VersionInfo,
  createVersion,
  deleteVersion,
  getVersion,
  listVersions,
} from "@/lib/actions/version.actions";
import { DiffLine, diffLines } from "@/lib/diff";
import { resumeToPlainText } from "@/lib/resume/format";
import { versionToFields } from "@/lib/resume/version-fields";
import { cn } from "@/lib/utils";

const when = (iso: string) => {
  const d = new Date(iso);
  const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const days = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(iso).setHours(0, 0, 0, 0)) / 86_400_000);
  if (days === 0) return `Today, ${time}`;
  if (days === 1) return `Yesterday, ${time}`;
  return `${d.toLocaleDateString([], { day: "numeric", month: "short", year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric" })}, ${time}`;
};

const nameOf = (v: VersionInfo) =>
  v.label || (v.kind === "restore" ? "Before a restore" : v.kind === "manual" ? "Saved version" : "Automatic");

/** Text used to compare two versions. */
const textOf = (d: any) => (d?.latexSource && !d?.experience?.length ? d.latexSource : resumeToPlainText(d));

/**
 * Lists saved versions of a resume, previews and compares them, and restores one.
 * `flush` must save pending edits first, so versions always match the screen.
 */
export default function VersionHistory({
  open,
  onOpenChange,
  resumeId,
  current,
  latex = false,
  flush,
  onRestore,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  resumeId: string;
  current: any;
  latex?: boolean;
  flush: () => Promise<boolean>;
  onRestore: (fields: Record<string, any>) => void;
}) {
  const { toast } = useToast();
  const [versions, setVersions] = useState<VersionInfo[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [data, setData] = useState<Record<string, any> | null>(null);
  const [mode, setMode] = useState<"changes" | "preview">("changes");
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState<"save" | "restore" | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const r = await listVersions(resumeId).catch(() => null);
    if (!r?.success) {
      setError(r?.error ?? "Couldn't load versions.");
      setVersions([]);
      return;
    }
    setVersions(r.data);
    setSelected((s) => (s && r.data.some((v) => v.id === s) ? s : r.data[0]?.id ?? null));
  }, [resumeId]);

  useEffect(() => {
    if (open) load();
  }, [open, load]);

  useEffect(() => {
    setData(null);
    if (!open || !selected) return;
    let live = true;
    getVersion(selected).then((r) => live && r.success && setData(r.data));
    return () => {
      live = false;
    };
  }, [selected, open]);

  const lines = useMemo<DiffLine[]>(
    () => (data ? diffLines(latex ? data.latexSource ?? "" : textOf(data), latex ? current?.latexSource ?? "" : textOf(current)) : []),
    [data, current, latex]
  );
  const changed = lines.filter((l) => l.op !== "same").length;
  const version = versions?.find((v) => v.id === selected);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy("save");
    const ok = await flush();
    const r = ok ? await createVersion(resumeId, label) : null;
    setBusy(null);
    if (!r?.success) {
      toast({ title: "Version not saved", description: r?.error ?? "Your latest edits couldn't be saved.", variant: "destructive" });
      return;
    }
    setLabel("");
    setSelected(r.data.id);
    load();
  };

  const restore = async () => {
    if (!data || !version) return;
    setBusy("restore");
    // Keep a copy of today's state first, so a restore can always be reversed.
    const ok = await flush();
    const backup = ok ? await createVersion(resumeId, "", "restore") : null;
    setBusy(null);
    if (!backup?.success) {
      toast({ title: "Nothing was restored", description: "We couldn't back up your current version first. Try again.", variant: "destructive" });
      return;
    }
    onRestore(latex ? { latexSource: data.latexSource ?? "" } : versionToFields(data));
    onOpenChange(false);
    toast({ title: `Restored "${nameOf(version)}"`, description: "What you had before is saved in version history." });
  };

  const remove = async (id: string) => {
    setVersions((v) => v?.filter((x) => x.id !== id) ?? null);
    if (selected === id) setSelected(versions?.find((v) => v.id !== id)?.id ?? null);
    const r = await deleteVersion(id);
    if (!r.success) load();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[88vh] w-[calc(100vw-2rem)] max-w-5xl flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="border-b border-slate-200 px-6 py-5">
          <DialogTitle className="text-xl font-normal tracking-[-0.02em]">Version history</DialogTitle>
          <DialogDescription>
            Saved automatically as you work, at most every ten minutes. Name a version to keep it for good.
            {!latex && " Photos aren't included."}
          </DialogDescription>
        </DialogHeader>

        <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,2fr)_minmax(0,3fr)] md:grid-cols-[280px_1fr] md:grid-rows-1">
          <div className="flex min-h-0 flex-col border-b border-slate-200 bg-slate-50 md:border-b-0 md:border-r">
            <form onSubmit={save} className="flex gap-2 p-3">
              <Input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Name this version"
                aria-label="Version name"
                maxLength={80}
                className="h-9"
              />
              <Button size="sm" type="submit" disabled={!!busy || !label.trim()}>
                {busy === "save" ? <Loader2 className="size-4 animate-spin" /> : "Save"}
              </Button>
            </form>
            <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 pb-3">
              {versions === null &&
                [0, 1, 2].map((i) => <li key={i} className="mx-1 my-1.5 h-12 rounded-lg skeleton" />)}
              {versions?.length === 0 && (
                <li className="px-3 py-8 text-center text-sm text-slate-500">
                  {error ?? "No versions yet. Name this one, or keep editing and they'll appear here."}
                </li>
              )}
              {versions?.map((v) => (
                <li key={v.id} className="group relative">
                  <button
                    type="button"
                    onClick={() => setSelected(v.id)}
                    aria-current={selected === v.id}
                    className={cn(
                      "flex w-full items-start gap-2.5 rounded-lg px-3 py-2.5 pr-9 text-left transition-colors",
                      selected === v.id ? "bg-white shadow-sm" : "hover:bg-white/70"
                    )}
                  >
                    {v.kind === "manual" ? (
                      <Bookmark className="mt-0.5 size-3.5 shrink-0 fill-sky-500 text-sky-500" />
                    ) : (
                      <Clock className="mt-0.5 size-3.5 shrink-0 text-slate-400" />
                    )}
                    <span className="min-w-0">
                      <span className="block truncate text-sm text-slate-900">{nameOf(v)}</span>
                      <span className="block text-xs text-slate-500">{when(v.createdAt)}</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(v.id)}
                    aria-label={`Delete version ${nameOf(v)}, ${when(v.createdAt)}`}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-slate-400 opacity-0 transition-opacity hover:text-red-600 focus-visible:opacity-100 group-hover:opacity-100"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex min-h-0 flex-col">
            {!version ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center text-sm text-slate-500">
                <History className="size-6 text-slate-400" />
                Pick a version to compare it with what you have now.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3">
                  {latex ? (
                    <span className="text-sm text-slate-500">Changes since this version</span>
                  ) : (
                    <div role="tablist" className="flex rounded-full bg-slate-100 p-0.5">
                      {(["changes", "preview"] as const).map((m) => (
                        <button
                          key={m}
                          role="tab"
                          type="button"
                          aria-selected={mode === m}
                          onClick={() => setMode(m)}
                          className={cn(
                            "rounded-full px-3.5 py-1.5 text-xs transition-colors",
                            mode === m ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
                          )}
                        >
                          {m === "changes" ? "Changes since then" : "Preview"}
                        </button>
                      ))}
                    </div>
                  )}
                  <Button size="sm" onClick={restore} disabled={!data || !!busy}>
                    {busy === "restore" ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" />}
                    Restore this version
                  </Button>
                </div>
                <div className="min-h-0 flex-1 overflow-auto p-5">
                  {!data ? (
                    <div className="h-full rounded-xl skeleton" />
                  ) : mode === "preview" && !latex ? (
                    <ScaledResume data={{ ...current, ...versionToFields(data) }} />
                  ) : changed === 0 ? (
                    <p className="py-16 text-center text-sm text-slate-500">
                      The text is the same as what you have now{latex ? "." : ". Design settings may differ; check the preview."}
                    </p>
                  ) : (
                    <Changes lines={lines} mono={latex} />
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Shows changed lines with one line of context, folding the rest. */
function Changes({ lines, mono }: { lines: DiffLine[]; mono: boolean }) {
  const near = lines.map((_, i) => [i - 1, i, i + 1].some((j) => lines[j] && lines[j].op !== "same"));
  const rows: React.ReactNode[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (!near[i]) {
      let n = 0;
      while (i + n < lines.length && !near[i + n]) n++;
      rows.push(
        <div key={`gap-${i}`} className="py-1 text-xs text-slate-400">
          {n} unchanged {n === 1 ? "line" : "lines"}
        </div>
      );
      i += n - 1;
      continue;
    }
    const l = lines[i];
    if (!l.parts.some((p) => p.text.trim())) continue; // blank lines carry no meaning
    rows.push(
      <div
        key={i}
        className={cn(
          "flex gap-2 rounded px-2 py-1",
          l.op === "add" && "bg-emerald-50 text-emerald-950",
          l.op === "del" && "bg-red-50 text-red-950",
          l.op === "same" && "text-slate-500"
        )}
      >
        <span className="w-3 shrink-0 select-none text-center" aria-label={l.op === "add" ? "added" : l.op === "del" ? "removed" : undefined}>
          {l.op === "add" ? "+" : l.op === "del" ? "−" : ""}
        </span>
        <span className="min-w-0 whitespace-pre-wrap break-words">
          {l.parts.map((p, j) => (
            <span
              key={j}
              className={cn(
                l.parts.length > 1 && p.op === "add" && "rounded-sm bg-emerald-200",
                l.parts.length > 1 && p.op === "del" && "rounded-sm bg-red-200"
              )}
            >
              {p.text}
            </span>
          ))}
        </span>
      </div>
    );
  }
  return (
    <div className={cn("space-y-0.5 text-sm leading-relaxed", mono && "font-mono text-xs")}>
      <p className="mb-3 text-xs text-slate-500">
        <span className="text-red-700">− was in that version</span> <span className="ml-3 text-emerald-700">+ is there now</span>
      </p>
      {rows}
    </div>
  );
}
