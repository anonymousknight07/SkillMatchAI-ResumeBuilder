import { cn } from "@/lib/utils";

const HOOK = "M26 5.5H12.8a6.8 6.8 0 0 0 0 13.6H19";

/**
 * SkillMatch's mark: you and the job, two equal shapes that lock together into an S.
 * The first half takes the text colour; `light` picks the paler accent for dark backgrounds.
 * The same drawing is used in app/icon.svg, app/favicon.ico, app/apple-icon.png and public/brand.
 */
export function LogoMark({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <svg
      viewBox="3 3 26 26"
      fill="none"
      strokeWidth="5"
      strokeLinecap="round"
      className={cn("size-[26px] shrink-0", className)}
      aria-hidden
    >
      <path d={HOOK} stroke="currentColor" />
      <path
        d={HOOK}
        transform="rotate(180 16 16)"
        className={cn("transition-colors duration-300", light ? "stroke-sky-200" : "stroke-sky-500")}
      />
    </svg>
  );
}

/** The mark with the name beside it. */
export default function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark light={light} />
      <span className="text-[26px] font-normal leading-none tracking-[-0.03em]">SkillMatch</span>
    </span>
  );
}
