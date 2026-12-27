"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import { Code2, FileUp, LayoutTemplate, Plus, Search } from "lucide-react";
import ImportResume from "@/components/common/ImportResume";
import LoadError from "@/components/common/LoadError";
import ResumeCard from "@/components/common/ResumeCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AppCommand, useCommands } from "@/components/command/store";
import { fetchUserResumes } from "@/lib/actions/resume.actions";
import { listApplications } from "@/lib/actions/application.actions";
import { JobApplication, applicationStats, daysUntil, relativeDay } from "@/lib/applications";
import { checkResumeHealth } from "@/lib/resume/analyzer";
import { useAiStatus } from "@/lib/useAiStatus";
import { cn } from "@/lib/utils";

type Sort = "recent" | "title" | "score";

const DashboardCards = () => {
  const { user, isSignedIn } = useUser();
  const [resumes, setResumes] = useState<any[] | null>(null);
  const [failed, setFailed] = useState(false);
  const { off: aiOff } = useAiStatus();
  const [apps, setApps] = useState<JobApplication[]>([]);
  const [importOpen, setImportOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("recent");

  const load = useCallback(async () => {
    try {
      setResumes(JSON.parse(await fetchUserResumes()));
      setFailed(false);
    } catch (error) {
      console.error("Error fetching resumes:", error);
      setFailed(true);
      return;
    }
    const r = await listApplications().catch(() => null);
    if (r?.success) setApps(r.data);
  }, []);

  useEffect(() => {
    if (isSignedIn) load();
  }, [isSignedIn, load]);

  const commands = useMemo<AppCommand[]>(
    () => [{ id: "import", label: "Import a resume", icon: FileUp, keywords: "upload paste json", run: () => setImportOpen(true) }],
    []
  );
  useCommands("Resumes page", commands);

  const scores = useMemo(
    () => new Map((resumes ?? []).filter((r) => r.kind !== "latex").map((r) => [r.resumeId, checkResumeHealth(r).score])),
    [resumes]
  );

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = (resumes ?? []).filter((r) => `${r.title} ${r.jobTitle ?? ""}`.toLowerCase().includes(q));
    if (sort === "title") list.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "score") list.sort((a, b) => (scores.get(b.resumeId) ?? -1) - (scores.get(a.resumeId) ?? -1));
    return list;
  }, [resumes, query, sort, scores]);

  // A failed refresh keeps the list that is already on screen.
  if (failed && !resumes) {
    return (
      <LoadError
        title="We couldn't load your resumes."
        text="They are safe. We just can't reach them right now. Check your connection and try again."
        onRetry={load}
      />
    );
  }

  const stats = applicationStats(apps);
  const next = stats.followUps[0];
  const best = scores.size ? Math.max(...Array.from(scores.values())) : null;
  const empty = resumes?.length === 0;

  return (
    <div className="mx-auto max-w-[1440px] px-4 pb-24 pt-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <h1 className="heading text-4xl leading-[1.1] md:text-[44px]">
          {user?.firstName ? `Hello, ${user.firstName}.` : "Hello."}
          <br />
          <span className="accent">{empty ? "Let's make your first resume." : "One resume per job you want."}</span>
        </h1>
        {!empty && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setImportOpen(true)}>
              <FileUp className="size-4" /> Import
            </Button>
            <Button asChild>
              <Link href="/templates">
                <Plus className="size-4" /> New resume
              </Link>
            </Button>
          </div>
        )}
      </div>

      {empty ? (
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          <Start href="/templates" icon={LayoutTemplate} title="Pick a design" text="Fill in simple forms and watch the page build itself." primary />
          <Start onClick={() => setImportOpen(true)} icon={FileUp} title="Bring your old one" text={aiOff ? "Upload a JSON Resume file and it opens ready to edit." : "Paste it in and AI sorts it into sections. JSON Resume files work too."} />
          <Start href="/templates?kind=latex" icon={Code2} title="Write in LaTeX" text="Code on the left, a real PDF on the right." />
        </div>
      ) : (
        <>
          <div className="mt-10 grid grid-cols-2 gap-y-6 lg:grid-cols-4">
            <Stat label="Resumes" value={resumes?.length} note={best === null ? "in your account" : `best score ${best}`} />
            <Stat label="In progress" value={apps.length ? stats.active : 0} note="applications" href="/applications" />
            <Stat label="Interviews" value={stats.interviews} note={stats.interviewRate === null ? "after you apply" : `${stats.interviewRate}% of sent`} href="/applications" />
            <Stat
              label="Next follow-up"
              value={next ? relativeDay(next.followUpAt) : "None"}
              note={next?.company ?? "track a job to get reminders"}
              href="/applications"
              alert={!!next && daysUntil(next.followUpAt)! <= 0}
            />
          </div>

          <div className="mt-12 flex flex-wrap items-center gap-3">
            <div className="relative w-full max-w-xs">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search resumes" aria-label="Search resumes" className="pl-10" />
            </div>
            <div role="group" aria-label="Sort by" className="flex rounded-full border border-slate-200 bg-white p-0.5">
              {(
                [
                  ["recent", "Recent"],
                  ["title", "A to Z"],
                  ["score", "Score"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={sort === id}
                  onClick={() => setSort(id)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-[13px] transition-colors",
                    sort === id ? "bg-slate-900 text-slate-50" : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {resumes === null
              ? [1, 2, 3, 4].map((i) => <div key={i} className="aspect-[1/1.32] rounded-2xl skeleton" />)
              : shown.map((r) => (
                  <ResumeCard
                    key={r.resumeId}
                    resume={r}
                    score={scores.get(r.resumeId)}
                    usedIn={apps.filter((a) => a.resumeId === r.resumeId).length}
                    refreshResumes={load}
                  />
                ))}
          </div>
          {resumes !== null && shown.length === 0 && (
            <p className="py-16 text-center text-sm text-slate-500">
              No resume matches &ldquo;{query}&rdquo;.{" "}
              <button type="button" className="text-slate-900 underline underline-offset-4" onClick={() => setQuery("")}>
                Clear search
              </button>
            </p>
          )}
        </>
      )}

      <ImportResume open={importOpen} onOpenChange={setImportOpen} />
    </div>
  );
};

function Stat({ label, value, note, href, alert }: { label: string; value?: React.ReactNode; note: string; href?: string; alert?: boolean }) {
  const body = (
    <>
      <p className="eyebrow">{label}</p>
      <p className={cn("mt-2 min-h-[28px] text-[28px] leading-none tracking-[-0.02em] tabular-nums first-letter:uppercase", alert ? "text-sky-700" : "text-slate-900")}>
        {value ?? "–"}
      </p>
      <p className="mt-2 truncate text-sm text-slate-500">{note}</p>
    </>
  );
  const cls = "border-l border-slate-300 pl-4 pr-3";
  return href ? (
    <Link href={href} className={cn(cls, "transition-colors hover:border-slate-900")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function Start({
  icon: Icon, title, text, href, onClick, primary,
}: { icon: any; title: string; text: string; href?: string; onClick?: () => void; primary?: boolean }) {
  const cls = cn(
    "group flex min-h-[220px] flex-col justify-between rounded-2xl border p-6 text-left transition-colors",
    primary ? "border-slate-900 bg-slate-900 text-slate-50 hover:bg-slate-800" : "border-slate-200 bg-white text-slate-900 hover:border-slate-900"
  );
  const body = (
    <>
      <Icon className="size-6" strokeWidth={1.5} />
      <span>
        <span className="block text-xl tracking-[-0.02em]">{title}</span>
        <span className={cn("mt-1.5 block text-sm", primary ? "text-slate-300" : "text-slate-500")}>{text}</span>
      </span>
    </>
  );
  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {body}
    </button>
  );
}

export default DashboardCards;
