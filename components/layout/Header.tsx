"use client";

import { UserButton, useUser } from "@clerk/nextjs";
import Link from "next/link";
import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu, Plus, Search, X } from "lucide-react";
import { openCommandMenu } from "@/components/command/store";
import { cn } from "@/lib/utils";

/** Line-drawn mark: a folded page with a fold arrow — SkillMatch's own logo. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" className={cn("size-7", className)} aria-hidden>
      <path
        d="M7 3.5h9.5L22 9v15.5H7z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M16.5 3.5V9H22" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M10.5 18.5l3 3 5-6.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

type MenuItem = { title: string; text: string; href: string; badge?: string };

const MENUS: { id: string; label: string; items: MenuItem[]; feature: { title: string; text: string; href: string } }[] = [
  {
    id: "product",
    label: "Product",
    items: [
      { title: "Form editor", text: "Fill in sections, watch a live A4 preview, pick a template.", href: "/templates" },
      { title: "LaTeX editor", text: "Write LaTeX beside a real PDF that recompiles as you type.", href: "/templates?kind=latex" },
      { title: "Job match", text: "Score your resume against any job post and close the gaps.", href: "/#features" },
      { title: "Career Studio", text: "Cover letters, interview prep and LinkedIn copy from your resume.", href: "/dashboard" },
      { title: "Import a resume", text: "Paste your old resume and AI sorts it into sections.", href: "/dashboard", badge: "AI" },
      { title: "Application tracker", text: "Follow every job from saved to offer on one board.", href: "/applications" },
    ],
    feature: { title: "Browse templates", text: "Nine designs for the form editor and LaTeX, ready to fill.", href: "/templates" },
  },
  {
    id: "resources",
    label: "Resources",
    items: [
      { title: "Template gallery", text: "Filter by style, preview, and start in one click.", href: "/templates" },
      { title: "How it works", text: "From blank page to a matched, checked resume.", href: "/#how" },
      { title: "Open-source AI", text: "Runs on open models like Llama and Qwen — even locally.", href: "/#open" },
    ],
    feature: { title: "Start for free", text: "Create an account and build your first resume in minutes.", href: "/sign-up" },
  },
];

/** What signed-in people use every day, in place of the marketing menus. */
const APP_LINKS = [
  { href: "/dashboard", label: "Resumes" },
  { href: "/applications", label: "Applications" },
  { href: "/templates", label: "Templates" },
];

/**
 * Site header.
 * - `overlay`: transparent with light text, for sitting on the homepage hero.
 *   Turns solid cream once the page scrolls past the hero.
 * - `compact`: scrolls away, for pages with their own sticky toolbar.
 */
const Header = ({ overlay = false, compact = false }: { overlay?: boolean; compact?: boolean }) => {
  const user = useUser();
  const pathname = usePathname();
  const signedIn = user?.isLoaded && user?.isSignedIn;
  const [open, setOpen] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (!overlay) return;
    const onScroll = () => setScrolled(window.scrollY > window.innerHeight * 0.75);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [overlay]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && (setOpen(null), setMobile(false));
    const onClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  const light = overlay && !scrolled && !mobile;
  const menu = MENUS.find((m) => m.id === open);

  const hoverOpen = (id: string | null) => {
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setOpen(id), id ? 60 : 180);
  };

  return (
    <header
      className={cn(
        "z-50 w-full transition-colors duration-300 print:hidden",
        overlay ? "fixed top-0" : compact ? "relative" : "sticky top-0",
        light ? "bg-transparent text-[#f7f6f3]" : "border-b border-slate-200/70 bg-cream/90 text-slate-900 backdrop-blur-md"
      )}
    >
      <div ref={navRef} className="relative mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2" aria-label="SkillMatch home" onClick={() => setOpen(null)}>
          <LogoMark />
          <span className="text-[26px] font-normal leading-none tracking-[-0.03em]">SkillMatch</span>
        </Link>

        {/* Desktop menus */}
        <nav className="absolute left-1/2 hidden -translate-x-1/2 md:block" onMouseLeave={() => hoverOpen(null)}>
          <ul className="flex items-center gap-2">
            {!signedIn && MENUS.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  aria-expanded={open === m.id}
                  aria-controls={`menu-${m.id}`}
                  onClick={() => setOpen(open === m.id ? null : m.id)}
                  onMouseEnter={() => hoverOpen(m.id)}
                  className={cn(
                    "flex items-center gap-1 rounded-full px-3.5 py-1.5 text-[15px] transition-colors",
                    open === m.id
                      ? light
                        ? "bg-white/20"
                        : "bg-slate-900/[0.06]"
                      : light
                      ? "hover:bg-white/10"
                      : "hover:bg-slate-900/[0.04]"
                  )}
                >
                  {m.label}
                  <Plus className={cn("size-3.5 transition-transform duration-200", open === m.id && "rotate-45")} />
                </button>
              </li>
            ))}
            {signedIn &&
              APP_LINKS.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={pathname === l.href ? "page" : undefined}
                    className={cn(
                      "rounded-full px-3.5 py-1.5 text-[15px] transition-colors",
                      light ? "hover:bg-white/10" : "hover:bg-slate-900/[0.04]",
                      pathname === l.href && (light ? "bg-white/20" : "bg-slate-900/[0.06]")
                    )}
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
          </ul>

          {menu && (
            <div
              id={`menu-${menu.id}`}
              onMouseEnter={() => hoverOpen(menu.id)}
              className="absolute left-1/2 top-full w-[760px] -translate-x-1/2 pt-3"
            >
            <div className="grid grid-cols-[1fr_220px] overflow-hidden rounded-2xl border border-white/50 bg-[#efe9e0]/[0.97] text-slate-900 shadow-[0_24px_60px_-20px_rgba(42,28,16,0.45)] backdrop-blur-xl animate-fade-up">
              <ul className="grid grid-cols-2 gap-x-6 gap-y-1 p-5">
                {menu.items.map((it) => (
                  <li key={it.title}>
                    <Link
                      href={it.href}
                      onClick={() => setOpen(null)}
                      className="group block rounded-xl p-3 transition-colors hover:bg-white/60"
                    >
                      <span className="flex items-center gap-2 text-[14px] font-medium">
                        <span className="size-1.5 rounded-full bg-slate-900 transition-transform group-hover:scale-150" />
                        {it.title}
                        {it.badge && <span className="chip">{it.badge}</span>}
                      </span>
                      <span className="mt-1 block pl-3.5 text-[13px] leading-snug text-slate-500">{it.text}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link
                href={menu.feature.href}
                onClick={() => setOpen(null)}
                className="group relative flex flex-col justify-end overflow-hidden p-4 text-[#f7f6f3]"
                style={{
                  background:
                    "radial-gradient(120% 80% at 70% 10%, #e9d3b3 0%, transparent 55%), linear-gradient(170deg, #b48a5c 0%, #5b3a22 60%, #2a1a10 100%)",
                }}
              >
                <span className="flex items-center gap-1 text-[14px] font-medium">
                  {menu.feature.title}
                  <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </span>
                <span className="mt-1 text-[12px] leading-snug text-[#f7f6f3]/80">{menu.feature.text}</span>
              </Link>
            </div>
            </div>
          )}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openCommandMenu}
            aria-label="Search and commands"
            title="Search and commands (Ctrl+K)"
            className={cn(
              "flex h-9 items-center gap-2 rounded-full px-2.5 text-[13px] transition-colors",
              light ? "hover:bg-white/10" : "text-slate-600 hover:bg-slate-900/[0.05] hover:text-slate-900"
            )}
          >
            <Search className="size-4" />
            <kbd className={cn("hidden rounded border px-1.5 font-mono text-[11px] lg:inline", light ? "border-white/30" : "border-slate-300")}>
              Ctrl K
            </kbd>
          </button>
          {signedIn ? (
            <UserButton />
          ) : (
            <Link href="/sign-in" className="hidden rounded-full px-3 py-1.5 text-[15px] sm:block">
              Log in
            </Link>
          )}
          <Link
            href={signedIn ? "/templates" : "/sign-up"}
            className={cn(
              "hidden h-9 items-center rounded-full px-4 text-[14px] font-medium transition-colors",
              // The resumes page has its own "New resume" button.
              pathname !== "/dashboard" && "sm:inline-flex",
              light ? "bg-[#e8e2d8]/90 text-slate-900 backdrop-blur hover:bg-white" : "bg-slate-900 text-cream hover:bg-slate-700"
            )}
          >
            {signedIn ? "New resume" : "Build my resume"}
          </Link>
          <button
            type="button"
            className="rounded-full p-2 md:hidden"
            aria-label={mobile ? "Close menu" : "Open menu"}
            aria-expanded={mobile}
            onClick={() => setMobile(!mobile)}
          >
            {mobile ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {/* Mobile sheet */}
      {mobile && (
        <div className="max-h-[80vh] overflow-auto border-t border-slate-200 bg-cream px-6 pb-8 pt-2 md:hidden animate-fade-up">
          {signedIn &&
            APP_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setMobile(false)}
                className="block border-b border-slate-200 py-3.5 text-[17px]"
              >
                {l.label}
              </Link>
            ))}
          {!signedIn && MENUS.map((m) => (
            <div key={m.id} className="border-b border-slate-200 py-4">
              <p className="eyebrow mb-2">{m.label}</p>
              {m.items.map((it) => (
                <Link key={it.title} href={it.href} onClick={() => setMobile(false)} className="block py-1.5 text-[15px]">
                  {it.title}
                </Link>
              ))}
            </div>
          ))}
          <div className="mt-5 flex gap-2">
            {!signedIn && (
              <Link href="/sign-in" className="btn-secondary h-10 flex-1" onClick={() => setMobile(false)}>
                Log in
              </Link>
            )}
            <Link href={signedIn ? "/templates" : "/sign-up"} className="btn-primary h-10 flex-1" onClick={() => setMobile(false)}>
              {signedIn ? "New resume" : "Build my resume"}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
