"use client";

import React, { useEffect, useRef, useState } from "react";
import ResumeDocument from "./ResumeDocument";
import { StaticLinks } from "./parts";
import { INERT, cn } from "@/lib/utils";

/** A4 in CSS px (210 × 297mm at 96dpi). */
const A4_WIDTH = 793.7;
const A4_HEIGHT = 1122.5;

/**
 * Renders a ResumeDocument scaled to fit its container width.
 * `maxScale` keeps it from blowing up past 100% on wide screens.
 * In print, scaling is removed so the PDF is full-size.
 *
 * With `onEdit`, every block is clickable and reports which part it is.
 */
const ScaledResume = ({
  data,
  maxScale = 1,
  thumbnail = false,
  className,
  onEdit,
  onPages,
}: {
  data: any;
  maxScale?: number;
  thumbnail?: boolean;
  className?: string;
  onEdit?: (section: string, itemId?: string) => void;
  /** Reports how many A4 pages the resume fills, and marks the page breaks. */
  onPages?: (count: number) => void;
}) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(thumbnail ? 0.25 : 1);
  const [height, setHeight] = useState<number | undefined>(undefined);
  const [offset, setOffset] = useState(0);
  const [pages, setPages] = useState(1);
  const report = useRef(onPages);
  report.current = onPages;

  useEffect(() => {
    const wrap = wrapRef.current;
    const inner = innerRef.current;
    if (!wrap || !inner) return;

    const update = () => {
      if (!wrap.clientWidth) return; // hidden (mobile edit pane)
      const s = Math.min(maxScale, wrap.clientWidth / A4_WIDTH);
      setScale(s);
      setHeight(inner.offsetHeight * s);
      setOffset(Math.max(0, (wrap.clientWidth - A4_WIDTH * s) / 2));
      const count = Math.max(1, Math.ceil((inner.offsetHeight - 4) / A4_HEIGHT));
      setPages(count);
      report.current?.(count);
    };
    update();

    const ro = new ResizeObserver(update);
    ro.observe(wrap);
    ro.observe(inner);
    return () => ro.disconnect();
  }, [maxScale]);

  const onClick = (e: React.MouseEvent) => {
    if (!onEdit) return;
    const target = (e.target as HTMLElement).closest<HTMLElement>("[data-edit]");
    if (!target) return;
    e.preventDefault(); // links inside the preview edit instead of navigating
    const [section, itemId] = target.dataset.edit!.split(":");
    onEdit(section, itemId || undefined);
  };

  return (
    <div
      ref={wrapRef}
      {...(thumbnail ? INERT : {})}
      className={`w-full overflow-hidden print:overflow-visible print:!h-auto ${className ?? ""}`}
      style={{ height: thumbnail ? "100%" : height }}
    >
      <div
        ref={innerRef}
        onClick={onClick}
        className={cn(
          "relative origin-top-left print:!ml-0 print:!transform-none",
          thumbnail && "resume-thumb",
          onEdit && "resume-interactive"
        )}
        style={{
          transform: `scale(${scale})`,
          width: A4_WIDTH,
          marginLeft: thumbnail ? 0 : offset,
        }}
      >
        <StaticLinks.Provider value={thumbnail}>
          <ResumeDocument data={data} className={thumbnail ? "shadow-none" : ""} />
        </StaticLinks.Provider>
        {onPages &&
          Array.from({ length: pages - 1 }, (_, i) => (
            <div
              key={i}
              aria-hidden
              className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-sky-500/60 print:hidden"
              style={{ top: A4_HEIGHT * (i + 1) }}
            >
              <span className="absolute right-3 top-1 rounded bg-sky-600 px-2 py-0.5 text-[12px] text-white">
                Page {i + 2}
              </span>
            </div>
          ))}
      </div>
    </div>
  );
};

export default ScaledResume;
