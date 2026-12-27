"use client";

import React, { useEffect, useState } from "react";
import { Command } from "cmdk";
import { useRouter } from "next-nprogress-bar";
import { useUser } from "@clerk/nextjs";
import {
  Briefcase,
  FileText,
  Home,
  LayoutGrid,
  LayoutTemplate,
  LogIn,
  Plus,
  Search,
  UserPlus,
} from "lucide-react";
import { Dialog, DialogOverlay, DialogPortal } from "@/components/ui/dialog";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { fetchUserResumes } from "@/lib/actions/resume.actions";
import { AppCommand, OPEN_EVENT, useCommandGroups } from "./store";

const itemClass =
  "flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-700 data-[selected=true]:bg-slate-100 data-[selected=true]:text-slate-900";
const groupClass =
  "[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.08em] [&_[cmdk-group-heading]]:text-slate-500";

export default function CommandMenu() {
  const router = useRouter();
  const { isSignedIn } = useUser();
  const pageGroups = useCommandGroups();
  const [open, setOpen] = useState(false);
  const [resumes, setResumes] = useState<any[]>([]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    const onOpen = () => setOpen(true);
    // Capture, so rich-text fields don't take Ctrl+K for links first.
    window.addEventListener("keydown", onKey, true);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener(OPEN_EVENT, onOpen);
    };
  }, []);

  useEffect(() => {
    if (!open || !isSignedIn) return;
    fetchUserResumes()
      .then((r) => setResumes(JSON.parse(r)))
      .catch(() => setResumes([]));
  }, [open, isSignedIn]);

  const go = (href: string) => () => router.push(href);
  const nav: AppCommand[] = isSignedIn
    ? [
        { id: "new", label: "New resume", icon: Plus, keywords: "create template", run: go("/templates") },
        { id: "resumes", label: "My resumes", icon: LayoutGrid, keywords: "dashboard", run: go("/dashboard") },
        { id: "apps", label: "Applications", icon: Briefcase, keywords: "jobs tracker board", run: go("/applications") },
        { id: "add-app", label: "Add a job application", icon: Plus, keywords: "track job", run: go("/applications?new=1") },
        { id: "templates", label: "Templates", icon: LayoutTemplate, keywords: "gallery latex", run: go("/templates") },
        { id: "home", label: "Home page", icon: Home, run: go("/") },
      ]
    : [
        { id: "signup", label: "Create an account", icon: UserPlus, run: go("/sign-up") },
        { id: "signin", label: "Log in", icon: LogIn, run: go("/sign-in") },
        { id: "templates", label: "Templates", icon: LayoutTemplate, keywords: "gallery latex", run: go("/templates") },
        { id: "home", label: "Home page", icon: Home, run: go("/") },
      ];

  const pick = (run: () => void) => () => {
    setOpen(false);
    // Let the dialog release focus before the command moves it.
    setTimeout(run, 0);
  };

  const row = (c: AppCommand) => {
    const Icon = c.icon;
    return (
      <Command.Item key={c.id} value={`${c.label} ${c.keywords ?? ""} ${c.id}`} onSelect={pick(c.run)} className={itemClass}>
        {Icon ? <Icon className="size-4 shrink-0 text-slate-500" /> : <span className="size-4" />}
        <span className="flex-1 truncate">{c.label}</span>
        {c.shortcut && <kbd className="font-mono text-[11px] text-slate-500">{c.shortcut}</kbd>}
      </Command.Item>
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed left-1/2 top-[14vh] z-50 w-[calc(100vw-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_24px_60px_-12px_rgba(42,28,16,0.35)] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          <DialogPrimitive.Title className="sr-only">Command menu</DialogPrimitive.Title>
          <Command loop>
            <div className="flex items-center gap-3 border-b border-slate-200 px-4">
              <Search className="size-4 shrink-0 text-slate-400" />
              <Command.Input
                placeholder="Search actions and resumes…"
                className="h-14 flex-1 bg-transparent text-[15px] placeholder:text-slate-400 focus:outline-none"
              />
              <kbd className="rounded border border-slate-200 px-1.5 py-0.5 font-mono text-[11px] text-slate-500">Esc</kbd>
            </div>
            <Command.List className="max-h-[min(24rem,60vh)] overflow-y-auto overscroll-contain p-2">
              <Command.Empty className="px-3 py-10 text-center text-sm text-slate-500">
                Nothing matches. Try &ldquo;new&rdquo; or a resume title.
              </Command.Empty>
              {[...pageGroups].reverse().map((g) => (
                <Command.Group key={g.heading} heading={g.heading} className={groupClass}>
                  {g.commands.map(row)}
                </Command.Group>
              ))}
              <Command.Group heading="Go to" className={groupClass}>
                {nav.map(row)}
              </Command.Group>
              {isSignedIn && resumes.length > 0 && (
                <Command.Group heading="Resumes" className={groupClass}>
                  {resumes.map((r) =>
                    row({
                      id: r.resumeId,
                      label: r.title,
                      icon: FileText,
                      keywords: `open edit ${r.jobTitle ?? ""}`,
                      run: go(`/my-resume/${r.resumeId}/${r.kind === "latex" ? "latex" : "edit"}`),
                    })
                  )}
                </Command.Group>
              )}
            </Command.List>
          </Command>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}
