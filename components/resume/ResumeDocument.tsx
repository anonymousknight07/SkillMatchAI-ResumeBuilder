import React from "react";
import { cn, resumeFonts, themeColors } from "@/lib/utils";
import { visibleData } from "@/lib/resume/sections";
import { TEMPLATE_COMPONENTS } from "./templates";

/**
 * A pure, A4-sized rendering of a resume. No context, no data fetching —
 * so it can be reused for the live editor, the share page, print/PDF and
 * dashboard thumbnails alike.
 */
const ResumeDocument = ({
  data,
  className,
  id,
}: {
  data: any;
  className?: string;
  id?: string;
}) => {
  const Template = TEMPLATE_COMPONENTS[data?.template] ?? TEMPLATE_COMPONENTS.classic;
  const color = data?.themeColor || themeColors[0];
  const font =
    resumeFonts.find((f) => f.id === data?.fontFamily)?.className ?? resumeFonts[0].className;

  return (
    <article
      id={id}
      className={cn("resume-sheet bg-white text-slate-800 shadow-xl", font, className)}
    >
      <Template data={visibleData(data)} color={color} />
    </article>
  );
};

export default ResumeDocument;
