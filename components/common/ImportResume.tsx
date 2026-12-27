"use client";

import React, { useState } from "react";
import { Loader2, Sparkles, Upload } from "lucide-react";
import { useRouter } from "next-nprogress-bar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import { parseResumeText } from "@/lib/actions/ai.actions";
import { createResumeFromData } from "@/lib/actions/resume.actions";
import { fromJsonResume, normalisePlatform } from "@/lib/resume/format";
import { AI_OFF, useAiStatus } from "@/lib/useAiStatus";

/**
 * Bring an existing resume in:
 *  - paste plain text / upload .txt or .md → parsed by an open-source LLM
 *  - upload a JSON Resume (jsonresume.org) file → parsed locally, no AI
 */
const ImportResume = ({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) => {
  const router = useRouter();
  const { toast } = useToast();
  const { off } = useAiStatus();
  const [title, setTitle] = useState("Imported resume");
  const [text, setText] = useState("");
  const [loading, setLoading] = useState<"ai" | "json" | null>(null);

  const finish = async (data: any) => {
    const r = await createResumeFromData({ title, data });
    if (r.success) {
      const { resumeId } = JSON.parse(r.data!);
      toast({ title: "Resume imported", description: "Review each section and pick a template." });
      router.push(`/my-resume/${resumeId}/edit`);
    } else {
      setLoading(null);
      toast({ title: "Import failed", description: r.error, variant: "destructive" });
    }
  };

  const onFile = async (file?: File) => {
    if (!file) return;
    const content = await file.text();
    if (file.name.endsWith(".json")) {
      try {
        setLoading("json");
        await finish(fromJsonResume(JSON.parse(content)));
      } catch {
        setLoading(null);
        toast({ title: "Invalid JSON", description: "Expected a JSON Resume file (jsonresume.org).", variant: "destructive" });
      }
    } else {
      setText(content);
    }
  };

  const importWithAi = async () => {
    if (text.trim().length < 100) {
      toast({ title: "Paste more text", description: "Paste the full content of your existing resume.", variant: "destructive" });
      return;
    }
    setLoading("ai");
    const r = await parseResumeText(text);
    if (!r.success) {
      setLoading(null);
      toast({ title: "AI unavailable", description: r.error, variant: "destructive" });
      return;
    }
    const d = r.data ?? {};
    await finish({
      ...d,
      socialProfiles: (d.socialProfiles ?? []).map((p: any) => ({
        platform: normalisePlatform(p.platform, p.url),
        url: p.url,
      })),
      skills: (d.skills ?? []).map((s: any) => ({
        name: s?.name ?? String(s),
        rating: Math.min(5, Math.max(1, Number(s?.rating) || 3)),
      })),
    });
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !loading && onOpenChange(v)}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Bring in an old resume</DialogTitle>
          <DialogDescription>
            {off
              ? `Upload a JSON Resume file. Sorting pasted text into sections needs AI, which is off. ${AI_OFF.description}`
              : "Paste its text and AI sorts it into sections, or upload a JSON Resume file."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Resume title" aria-label="Resume title" />
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label="Resume text"
            placeholder="Paste the text of your current resume here. Copy it from your PDF or Word file."
            className="min-h-[240px] leading-relaxed"
            disabled={!!loading}
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 h-10 rounded-full border border-slate-200 bg-white px-4 text-sm font-medium text-slate-800 transition-colors focus-within:ring-2 focus-within:ring-slate-900/30 hover:border-slate-300">
              <Upload className="size-4" /> Upload .txt / .md / .json
              <input
                type="file"
                accept=".txt,.md,.json,text/plain,application/json"
                className="sr-only"
                onChange={(e) => onFile(e.target.files?.[0])}
                disabled={!!loading}
              />
            </label>
            <Button onClick={importWithAi} disabled={!!loading || off}>
              {loading ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
              {loading === "ai" ? "Structuring with AI…" : loading === "json" ? "Importing…" : "Import with AI"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ImportResume;
