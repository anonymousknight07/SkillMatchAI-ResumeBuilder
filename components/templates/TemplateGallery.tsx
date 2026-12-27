"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next-nprogress-bar";
import { useSearchParams } from "next/navigation";
import { clearTargetRole, readTargetRole, saveTargetRole } from "@/lib/targetRole";
import { v4 as uuidv4 } from "uuid";
import { ArrowUpRight, Code2, LayoutTemplate, Loader2, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import ScaledResume from "@/components/resume/ScaledResume";
import { createResume, fetchUserResumes, updateResume } from "@/lib/actions/resume.actions";
import { BLANK_LATEX, LATEX_TEMPLATES, SAMPLE_RESUME } from "@/lib/latex/templates";
import { resumeTemplates } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { visibleData } from "@/lib/resume/sections";

type Kind = "visual" | "latex";

interface GalleryItem {
  key: string;
  kind: Kind;
  id: string;
  name: string;
  description: string;
  tags: string[];
}

const VISUAL_TAGS: Record<string, string[]> = {
  classic: ["ATS-friendly", "One page"],
  modern: ["Two column", "Colour"],
  minimal: ["Minimal", "One page"],
  executive: ["Colour", "Senior"],
};

const ITEMS: GalleryItem[] = [
  ...resumeTemplates.map((t) => ({
    key: `visual-${t.id}`,
    kind: "visual" as const,
    id: t.id,
    name: t.name,
    description: t.description,
    tags: ["Form editor", ...(VISUAL_TAGS[t.id] ?? [])],
  })),
  ...LATEX_TEMPLATES.map((t) => ({
    key: `latex-${t.id}`,
    kind: "latex" as const,
    id: t.id,
    name: t.name,
    description: t.description,
    tags: ["LaTeX", ...t.tags],
  })),
  {
    key: "latex-blank",
    kind: "latex",
    id: "blank",
    name: "Blank LaTeX",
    description: "A minimal document. Write every line yourself, Overleaf-style.",
    tags: ["LaTeX", "From scratch"],
  },
];

function Thumb({ item }: { item: GalleryItem }) {
  if (item.kind === "latex") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={`/templates/latex-${item.id}.png`}
        alt={`${item.name} template preview`}
        className="size-full object-cover object-top"
        loading="lazy"
      />
    );
  }
  return (
    <ScaledResume
      thumbnail
      data={{ ...SAMPLE_RESUME, template: item.id, themeColor: item.id === "minimal" ? "#0F766E" : "#0F6AA6" }}
    />
  );
}

export default function TemplateGallery() {
  const user = useUser();
  const router = useRouter();
  const { toast } = useToast();

  const params = useSearchParams();
  const initialKind = params.get("kind");
  const [kind, setKind] = useState<"all" | Kind>(
    initialKind === "latex" || initialKind === "visual" ? initialKind : "all"
  );
  const [role, setRole] = useState("");

  // Role typed on the homepage hero (via URL or carried through sign-up).
  useEffect(() => {
    const fromUrl = params.get("role");
    if (fromUrl) saveTargetRole(fromUrl);
    setRole(fromUrl || readTargetRole());
  }, [params]);
  const [tag, setTag] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  // Someone who had to sign up first comes back to the design they picked.
  const [selected, setSelected] = useState<GalleryItem | null>(
    () => ITEMS.find((i) => i.key === params.get("use")) ?? null
  );

  // Only offer tags that lead somewhere for the chosen editor.
  const tags = useMemo(
    () =>
      Array.from(new Set(ITEMS.filter((i) => kind === "all" || i.kind === kind).flatMap((i) => i.tags))).filter(
        (t) => t !== "LaTeX" && t !== "Form editor"
      ),
    [kind]
  );

  const items = useMemo(
    () =>
      ITEMS.filter(
        (i) =>
          (kind === "all" || i.kind === kind) &&
          (!tag || i.tags.includes(tag)) &&
          (!query ||
            `${i.name} ${i.description} ${i.tags.join(" ")}`.toLowerCase().includes(query.toLowerCase()))
      ),
    [kind, tag, query]
  );

  return (
    <div className="mx-auto max-w-[1400px] px-6 pb-24">
      <div className="py-12 text-center">
        <p className="eyebrow">Template gallery</p>
        <h1 className="heading mt-3 text-4xl md:text-6xl">
          Pick a design. <span className="accent">Make it yours.</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-slate-600">
          Use the form editor with live preview, or write your resume in LaTeX with a code editor and real PDF
          output — like Overleaf, built in.
        </p>
        {role && (
          <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white py-1 pl-4 pr-1 text-[14px]">
            <span className="text-slate-500">Building a resume for</span> {role}
            <button
              type="button"
              onClick={() => {
                clearTargetRole();
                setRole("");
              }}
              aria-label="Clear target role"
              className="flex size-7 items-center justify-center rounded-full hover:bg-slate-100"
            >
              <X className="size-3.5" />
            </button>
          </p>
        )}
      </div>

      {/* Filters */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-y border-slate-200 py-4">
        <div role="group" aria-label="Editor" className="flex rounded-full border border-slate-200 bg-white p-0.5">
          {(
            [
              ["all", "All", null],
              ["visual", "Form editor", LayoutTemplate],
              ["latex", "LaTeX", Code2],
            ] as const
          ).map(([k, label, Icon]) => (
            <button
              key={k}
              type="button"
              aria-pressed={kind === k}
              onClick={() => {
                setKind(k);
                setTag(null);
              }}
              className={cn(
                "flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-1.5 text-[13px] transition-colors",
                kind === k ? "bg-slate-900 text-slate-50" : "text-slate-600 hover:text-slate-900"
              )}
            >
              {Icon && <Icon className="size-4" />} {label}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Style" className="order-last flex w-full gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap">
          {tags.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={tag === t}
              onClick={() => setTag(tag === t ? null : t)}
              className={cn(
                "shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-[13px] transition-colors",
                tag === t
                  ? "border-slate-900 bg-slate-900 text-slate-50"
                  : "border-slate-200 text-slate-600 hover:border-slate-900 hover:text-slate-900"
              )}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search templates" aria-label="Search templates" className="pl-9" />
        </div>
      </div>

      {items.length === 0 ? (
        <p className="py-20 text-center text-slate-500">
          No template matches.{" "}
          <button
            type="button"
            className="text-slate-900 underline underline-offset-4"
            onClick={() => {
              setKind("all");
              setTag(null);
              setQuery("");
            }}
          >
            Show all of them
          </button>
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => (
            <button key={item.key} type="button" onClick={() => setSelected(item)} className="group self-start text-left">
              <div className="relative aspect-[1/1.25] overflow-hidden rounded-2xl border border-slate-200 bg-white transition-[transform,border-color,box-shadow] duration-300 ease-soft group-hover:-translate-y-1 group-hover:border-slate-400 group-hover:shadow-[0_18px_40px_-20px_rgba(42,28,16,0.35)]">
                <Thumb item={item} />
              </div>
              <p className="mt-4 flex items-center gap-2 text-lg tracking-[-0.02em] text-slate-900">
                {item.name}
                <span className="chip">{item.kind === "latex" ? "LaTeX" : "Form"}</span>
                <ArrowUpRight className="ml-auto size-4 shrink-0 text-slate-400 transition group-hover:text-slate-900" />
              </p>
              <p className="mt-1 text-sm leading-relaxed text-slate-500">{item.description}</p>
            </button>
          ))}
        </div>
      )}

      <UseTemplateDialog
        item={selected}
        role={role}
        signedIn={!!user?.isSignedIn}
        onClose={() => setSelected(null)}
        onCreated={(resumeId, k) => router.push(`/my-resume/${resumeId}/${k === "latex" ? "latex" : "edit"}`)}
        onNeedSignIn={() => router.push(`/sign-up?redirect_url=${encodeURIComponent(`/templates?use=${selected?.key}`)}`)}
        onError={(msg) => toast({ title: "Couldn't create resume", description: msg, variant: "destructive" })}
      />
    </div>
  );
}

function UseTemplateDialog({
  item,
  role,
  signedIn,
  onClose,
  onCreated,
  onNeedSignIn,
  onError,
}: {
  item: GalleryItem | null;
  role?: string;
  signedIn: boolean;
  onClose: () => void;
  onCreated: (resumeId: string, kind: Kind) => void;
  onNeedSignIn: () => void;
  onError: (msg: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [sources, setSources] = useState<any[]>([]);
  const [sourceId, setSourceId] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!item) return;
    setTitle(role ? `${role} resume` : `${item.name} resume`);
    setBusy(false);
    if (signedIn && item.kind === "latex" && item.id !== "blank") {
      fetchUserResumes()
        .then((r) => {
          const list = JSON.parse(r).filter((x: any) => x.kind !== "latex" && (x.firstName || x.experience?.length));
          setSources(list);
          setSourceId(list[0]?.resumeId ?? "");
        })
        .catch(() => setSources([])); // Sample content is still on offer.
    }
  }, [item, signedIn, role]);

  if (!item) return null;

  const create = async () => {
    if (!signedIn) return onNeedSignIn();
    if (title.trim().length < 3) return onError("Give your resume a title (3+ characters).");
    setBusy(true);

    let latexSource: string | undefined;
    if (item.kind === "latex") {
      const chosen = sources.find((s) => s.resumeId === sourceId);
      const data = chosen ? visibleData(chosen) : SAMPLE_RESUME;
      latexSource = item.id === "blank" ? BLANK_LATEX : LATEX_TEMPLATES.find((t) => t.id === item.id)!.build(data);
    }

    const resumeId = uuidv4();
    const r = await createResume({ resumeId, title: title.trim(), kind: item.kind, template: item.id, latexSource });
    if (r.success) {
      if (role && item.kind === "visual") await updateResume({ resumeId, updates: { jobTitle: role } });
      clearTargetRole();
      onCreated(resumeId, item.kind);
    }
    else {
      setBusy(false);
      onError(r.error ?? "Unknown error");
    }
  };

  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="max-w-4xl p-0">
        <div className="grid grid-cols-1 md:grid-cols-[1.1fr_1fr]">
          <div className="relative aspect-[1/1.25] overflow-hidden border-b border-slate-200 bg-white max-md:aspect-[1/0.7] md:border-b-0 md:border-r">
            <Thumb item={item} />
          </div>
          <div className="flex flex-col p-7">
            <DialogHeader className="text-left">
              <span className="chip w-fit">{item.kind === "latex" ? "LaTeX · PDF" : "Form editor · live preview"}</span>
              <DialogTitle className="mt-3 text-3xl">{item.name}</DialogTitle>
              <DialogDescription className="text-slate-600">{item.description}</DialogDescription>
            </DialogHeader>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {item.tags.map((t) => (
                <span key={t} className="rounded-full border border-slate-200 bg-white/70 px-2.5 py-0.5 text-xs text-slate-600">
                  {t}
                </span>
              ))}
            </div>

            <div className="mt-auto space-y-3 pt-8">
              <label htmlFor="new-resume-title" className="eyebrow block">Resume title</label>
              <Input id="new-resume-title" value={title} onChange={(e) => setTitle(e.target.value)} disabled={busy} />

              {item.kind === "latex" && item.id !== "blank" && signedIn && (
                <>
                  <label htmlFor="new-resume-source" className="eyebrow block pt-2">Fill with</label>
                  <select
                    id="new-resume-source"
                    value={sourceId}
                    onChange={(e) => setSourceId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200/80 bg-white/80 px-3 text-sm text-slate-900 backdrop-blur-md"
                    disabled={busy}
                  >
                    {sources.map((s) => (
                      <option key={s.resumeId} value={s.resumeId}>
                        Content from &ldquo;{s.title}&rdquo;
                      </option>
                    ))}
                    <option value="">Sample content (edit it in the code)</option>
                  </select>
                </>
              )}

              <div className="flex gap-2 pt-2">
                <Button className="h-11 flex-1" onClick={create} disabled={busy}>
                  {busy && <Loader2 className="size-4 animate-spin" />}
                  {signedIn ? "Use this template" : "Sign up and use it"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
