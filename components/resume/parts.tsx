"use client";

import React, { createContext, useContext } from "react";
import {
  Code2,
  Github,
  Globe,
  Linkedin,
  Mail,
  MapPin,
  Phone,
  Twitter,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  formatDateRange,
  joinParts,
  prettyUrl,
} from "@/lib/resume/format";

export const platformIcons: Record<string, any> = {
  github: Github,
  linkedin: Linkedin,
  twitter: Twitter,
  leetcode: Code2,
  codechef: Code2,
  hackerrank: Code2,
  portfolio: Globe,
};

/** True inside clickable thumbnails, where a link would be nested in another link. */
export const StaticLinks = createContext(false);

export const has = (arr: any) => Array.isArray(arr) && arr.length > 0;

/** Hex colour → rgba() with alpha, for tints. */
export function tint(hex: string, alpha: number) {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return `rgba(37,99,235,${alpha})`;
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

export function RichText({ html, className }: { html?: string; className?: string }) {
  if (!html) return null;
  // Plain text (e.g. education descriptions) keeps its line breaks.
  const isHtml = /<\/?[a-z][\s\S]*>/i.test(html);
  return isHtml ? (
    <div className={cn("resume-rich", className)} dangerouslySetInnerHTML={{ __html: html }} />
  ) : (
    <p className={cn("resume-rich whitespace-pre-line", className)}>{html}</p>
  );
}

export function Photo({
  src,
  color,
  className,
}: {
  src?: string;
  color: string;
  className?: string;
}) {
  if (!src) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt="Profile"
      className={cn("w-24 h-24 rounded-full object-cover shrink-0 border-[3px]", className)}
      style={{ borderColor: color }}
    />
  );
}

export function ContactList({
  data,
  color,
  className,
  vertical,
  iconColor,
}: {
  data: any;
  color?: string;
  className?: string;
  vertical?: boolean;
  iconColor?: string;
}) {
  const isStatic = useContext(StaticLinks);
  const items: { icon: any; text: string; href?: string; edit: string }[] = [];
  if (data?.email) items.push({ icon: Mail, text: data.email, href: `mailto:${data.email}`, edit: "personal" });
  if (data?.phone) items.push({ icon: Phone, text: data.phone, href: `tel:${data.phone}`, edit: "personal" });
  if (data?.address) items.push({ icon: MapPin, text: data.address, edit: "personal" });
  (data?.socialProfiles ?? []).forEach((p: any) => {
    if (p?.url)
      items.push({
        edit: "links",
        icon: platformIcons[p.platform] ?? Globe,
        text: prettyUrl(p.url),
        href: p.url.startsWith("http") ? p.url : `https://${p.url}`,
      });
  });

  if (!items.length) return null;

  return (
    <ul
      className={cn(
        "text-[11px] leading-snug",
        vertical ? "flex flex-col gap-1.5" : "flex flex-wrap gap-x-4 gap-y-1",
        className
      )}
      style={{ color }}
    >
      {items.map(({ icon: Icon, text, href, edit }, i) => (
        <li key={i} data-edit={edit} className="flex items-center gap-1.5 min-w-0">
          <Icon className="size-3 shrink-0" style={{ color: iconColor }} />
          {href && !isStatic ? (
            <a href={href} target="_blank" rel="noopener noreferrer" className="break-all hover:underline">
              {text}
            </a>
          ) : (
            <span className="break-words">{text}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

export function SkillDots({ rating = 3, color }: { rating?: number; color: string }) {
  return (
    <span className="flex gap-[3px] shrink-0" aria-label={`${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          className="size-[7px] rounded-full"
          style={{ backgroundColor: i <= rating ? color : tint(color, 0.18) }}
        />
      ))}
    </span>
  );
}

export function SkillBar({ rating = 3, color }: { rating?: number; color: string }) {
  return (
    <div className="h-1.5 w-full rounded-full" style={{ backgroundColor: tint(color, 0.15) }}>
      <div
        className="h-1.5 rounded-full"
        style={{ backgroundColor: color, width: `${Math.min(5, Math.max(1, rating)) * 20}%` }}
      />
    </div>
  );
}

/** One experience / education entry. Layout is shared; templates style around it. */
export function Entry({
  title,
  subtitle,
  location,
  start,
  end,
  body,
  color,
  titleColor,
  edit,
}: {
  /** Tells the editor which form entry this block belongs to. */
  edit?: string;
  title?: string;
  subtitle?: string;
  location?: string;
  start?: string;
  end?: string;
  body?: string;
  color: string;
  titleColor?: string;
}) {
  const dates = formatDateRange(start, end);
  return (
    <div className="resume-entry" data-edit={edit}>
      <div className="flex items-baseline justify-between gap-3">
        <h4 className="text-[13px] font-bold leading-tight" style={{ color: titleColor }}>
          {title}
        </h4>
        {dates && (
          <span className="text-[11px] font-medium whitespace-nowrap" style={{ color }}>
            {dates}
          </span>
        )}
      </div>
      {(subtitle || location) && (
        <div className="flex items-baseline justify-between gap-3 text-[11.5px] text-slate-700">
          <span className="font-semibold">{subtitle}</span>
          {location && <span className="italic whitespace-nowrap">{location}</span>}
        </div>
      )}
      <RichText html={body} className="mt-1.5 text-[11.5px] text-slate-700" />
    </div>
  );
}

export function ExperienceEntries({ data, color, titleColor }: { data: any; color: string; titleColor?: string }) {
  return (
    <div className="space-y-4">
      {data.experience.map((e: any, i: number) => (
        <Entry
          key={e?._id ?? i}
          edit={`experience:${e?._id ?? ""}`}
          title={e?.title}
          subtitle={e?.companyName}
          location={joinParts([e?.city, e?.state])}
          start={e?.startDate}
          end={e?.endDate}
          body={e?.workSummary}
          color={color}
          titleColor={titleColor}
        />
      ))}
    </div>
  );
}

export function EducationEntries({ data, color, titleColor }: { data: any; color: string; titleColor?: string }) {
  return (
    <div className="space-y-3.5">
      {data.education.map((e: any, i: number) => (
        <Entry
          key={e?._id ?? i}
          edit={`education:${e?._id ?? ""}`}
          title={e?.universityName}
          subtitle={joinParts([e?.degree, e?.major], " in ")}
          start={e?.startDate}
          end={e?.endDate}
          body={e?.description}
          color={color}
          titleColor={titleColor}
        />
      ))}
    </div>
  );
}

export function CustomSections({
  data,
  renderTitle,
}: {
  data: any;
  renderTitle: (title: string) => React.ReactNode;
}) {
  if (!has(data?.customSections)) return null;
  return (
    <>
      {data.customSections.map((s: any, i: number) => (
        <section key={s?._id ?? i} className="resume-section" data-edit={`custom:${s?._id ?? ""}`}>
          {renderTitle(s?.title)}
          <RichText html={s?.content} className="text-[11.5px] text-slate-700" />
        </section>
      ))}
    </>
  );
}
