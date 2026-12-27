"use client";

import Link from "next/link";
import React, { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Braces,
  Copy,
  Eye,
  Loader2,
  MoreVertical,
  Pencil,
  TextCursorInput,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useRouter } from "next-nprogress-bar";
import { deleteResume, duplicateResume, updateResume } from "@/lib/actions/resume.actions";
import { useToast } from "../ui/use-toast";
import { usePathname } from "next/navigation";
import ScaledResume from "../resume/ScaledResume";
import { toJsonResume } from "@/lib/resume/format";
import { downloadFile } from "../studio/shared";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";

function timeAgo(date?: string) {
  if (!date) return "";
  const s = (Date.now() - new Date(date).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d ago`;
  return new Date(date).toLocaleDateString();
}

const ResumeCard = ({
  resume: myResume,
  score,
  usedIn = 0,
  refreshResumes,
}: {
  resume: any;
  /** Health score; not available for LaTeX resumes. */
  score?: number;
  /** How many tracked applications use this resume. */
  usedIn?: number;
  refreshResumes: () => void;
}) => {
  const router = useRouter();
  const pathname = usePathname();
  const [openAlert, setOpenAlert] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  const { toast } = useToast();

  const [renaming, setRenaming] = useState(false);
  const [title, setTitle] = useState(myResume.title);
  const isLatex = myResume.kind === "latex";
  const isEmpty = !isLatex && !myResume.firstName && !myResume.summary && !myResume.experience?.length;
  const editPath = `/my-resume/${myResume.resumeId}/${isLatex ? "latex" : "edit"}`;

  const rename = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = title.trim();
    if (!next || next === myResume.title) return setRenaming(false);
    setIsLoading(true);
    const r = await updateResume({ resumeId: myResume.resumeId, updates: { title: next } });
    setIsLoading(false);
    if (!r.success) {
      toast({ title: "Couldn't rename that resume", description: r.error, variant: "destructive" });
      return;
    }
    setRenaming(false);
    refreshResumes();
  };

  const onDelete = async () => {
    setIsLoading(true);
    const result = await deleteResume(myResume.resumeId, pathname);
    setIsLoading(false);
    setOpenAlert(false);

    if (result.success) {
      toast({ title: "Resume deleted." });
      refreshResumes();
    } else {
      toast({ title: "Couldn't delete that resume", description: result?.error, variant: "destructive" });
    }
  };

  const onDuplicate = async () => {
    setDuplicating(true);
    const result = await duplicateResume(myResume.resumeId);
    setDuplicating(false);
    if (result.success) {
      toast({ title: "Resume duplicated", description: "Tailor the copy for a different job." });
      refreshResumes();
    } else {
      toast({ title: "Couldn't duplicate", description: result.error, variant: "destructive" });
    }
  };

  return (
    <div className="group relative flex aspect-[1/1.32] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-[transform,border-color,box-shadow] duration-300 ease-soft hover:-translate-y-1 hover:border-slate-400 hover:shadow-[0_18px_40px_-20px_rgba(42,28,16,0.35)]">
      <Link href={editPath} aria-label={`Edit ${myResume.title}`} className="relative flex-1 overflow-hidden bg-slate-100">
        {isLatex ? (
          <div className="absolute inset-x-3 top-3 bottom-0 overflow-hidden bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/templates/latex-${myResume.latexTemplate || "blank"}.png`}
              alt=""
              className="size-full object-cover object-top"
              onError={(e) => ((e.target as HTMLImageElement).src = "/templates/latex-blank.png")}
            />
          </div>
        ) : isEmpty ? (
          <div
            className="flex size-full items-center justify-center bg-gradient-to-b from-transparent to-transparent border-t-4"
            style={{ borderColor: myResume?.themeColor }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/blank-cv.png" width={64} height={64} alt="" className="opacity-60" />
          </div>
        ) : (
          <div className="absolute inset-x-3 top-3 bottom-0 overflow-hidden rounded-t-md">
            <ScaledResume data={myResume} thumbnail />
          </div>
        )}
        {isLatex ? (
          <span className="chip absolute right-2 top-2 bg-white">LaTeX</span>
        ) : (
        score !== undefined && !isEmpty && <span
          className={`absolute right-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-medium tabular-nums ${
            score >= 80 ? "bg-emerald-600 text-white" : score >= 60 ? "bg-amber-400 text-slate-950" : "bg-white text-slate-900 border border-slate-300"
          }`}
          title="Resume health score"
        >
          {score}
        </span>
        )}
        {duplicating && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/75 backdrop-blur-sm">
            <Loader2 className="size-6 animate-spin text-sky-600" />
          </div>
        )}
      </Link>

      <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-white p-3">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-medium text-slate-900">{myResume.title}</h2>
          <p className="truncate text-xs text-slate-500">
            {usedIn > 0 ? `Used in ${usedIn} job${usedIn === 1 ? "" : "s"}` : `Edited ${timeAgo(myResume.updatedAt)}`}
          </p>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger className="rounded-lg p-1 text-slate-500 hover:bg-slate-900/[0.06] hover:text-slate-900" aria-label="Resume actions">
            <MoreVertical className="h-4 w-4" />
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end">
            <DropdownMenuItem className="gap-2" onClick={() => router.push(editPath)}>
              <Pencil className="size-4" /> Edit
            </DropdownMenuItem>
            <DropdownMenuItem className="gap-2" onClick={() => router.push("/my-resume/" + myResume.resumeId + "/view")}>
              <Eye className="size-4" /> View & download
            </DropdownMenuItem>
            {!isLatex && (
              <DropdownMenuItem className="gap-2" onClick={() => router.push("/my-resume/" + myResume.resumeId + "/studio")}>
                <Sparkles className="size-4 text-sky-600" /> Career Studio
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="gap-2"
              onClick={() => {
                setTitle(myResume.title);
                setRenaming(true);
              }}
            >
              <TextCursorInput className="size-4" /> Rename
            </DropdownMenuItem>
            <DropdownMenuItem className="gap-2" onClick={onDuplicate}>
              <Copy className="size-4" /> Duplicate
            </DropdownMenuItem>
            {!isLatex && (
            <DropdownMenuItem
              className="gap-2"
              onClick={() =>
                downloadFile(
                  `${myResume.title.replace(/\s+/g, "_")}.json`,
                  JSON.stringify(toJsonResume(myResume), null, 2),
                  "application/json"
                )
              }
            >
              <Braces className="size-4" /> Export JSON Resume
            </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem className="gap-2 text-red-600 focus:text-red-600" onClick={() => setOpenAlert(true)}>
              <Trash2 className="size-4" /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Dialog open={renaming} onOpenChange={(v) => !isLoading && setRenaming(v)}>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>Rename resume</DialogTitle>
          </DialogHeader>
          <form onSubmit={rename} className="flex gap-2">
            <Input autoFocus aria-label="Resume title" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
            <Button type="submit" disabled={isLoading || !title.trim()}>
              {isLoading ? <Loader2 className="size-4 animate-spin" /> : "Save"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={openAlert}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete &ldquo;{myResume.title}&rdquo;?</AlertDialogTitle>
            <AlertDialogDescription>
              This deletes the resume, its version history and its share link for good.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setOpenAlert(false)} disabled={isLoading} className="no-focus">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction onClick={onDelete} disabled={isLoading} className="bg-red-600 hover:bg-red-700">
              {isLoading ? (
                <>
                  <Loader2 size={20} className="animate-spin" /> &nbsp; Deleting
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default ResumeCard;
