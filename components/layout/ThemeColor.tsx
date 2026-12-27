"use client";

import { useFormContext } from "@/lib/context/FormProvider";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "../ui/button";
import { Check } from "lucide-react";
import { INERT, cn, resumeFonts, resumeTemplates, themeColors } from "@/lib/utils";
import ResumeDocument from "../resume/ResumeDocument";
import { StaticLinks } from "../resume/parts";

/** Small sample used to render live template thumbnails. */
const SAMPLE = {
  firstName: "Alex",
  lastName: "Morgan",
  jobTitle: "Product Designer",
  email: "alex@mail.com",
  phone: "+1 555 0100",
  summary:
    "Designer with 6 years of experience shipping consumer apps used by millions of people every day.",
  experience: [
    {
      title: "Senior Designer",
      companyName: "Northwind",
      startDate: "2021-03",
      workSummary: "<ul><li>Led redesign that lifted conversion by 18%</li><li>Built design system</li></ul>",
    },
  ],
  education: [{ universityName: "State University", degree: "BA", major: "Design", startDate: "2014-09", endDate: "2018-06" }],
  skills: [
    { name: "Figma", rating: 5 },
    { name: "Research", rating: 4 },
    { name: "Prototyping", rating: 4 },
  ],
};

/** Template, accent colour and typeface. Changes save with the editor's autosave. */
const ThemeColor = () => {
  const { formData, setFields } = useFormContext();

  const color = formData?.themeColor || themeColors[0];
  const template = formData?.template || "classic";
  const font = formData?.fontFamily || "sans";
  const save = (updates: Record<string, string>) => setFields(updates);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button size="sm" variant="outline" className="gap-2">
          <span className="size-3.5 rounded-full ring-2 ring-white shadow-sm" style={{ background: color }} />
          Design
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[22rem]" align="start">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-medium text-slate-900">Template</h2>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {resumeTemplates.map((t) => (
            <button
              key={t.id}
              type="button"
              title={t.description}
              onClick={() => save({ template: t.id })}
              className={cn(
                "group flex flex-col items-center gap-1 rounded-xl p-1 transition",
                template === t.id ? "bg-sky-500/10 ring-2 ring-sky-500" : "hover:bg-slate-900/[0.05]"
              )}
            >
              <div className="relative h-[86px] w-[61px] overflow-hidden rounded-md border border-slate-200 bg-white">
                <div {...INERT} className="resume-thumb absolute left-0 top-0" style={{ transform: "scale(0.077)" }}>
                  <StaticLinks.Provider value>
                    <ResumeDocument data={{ ...SAMPLE, template: t.id, themeColor: color }} className="shadow-none" />
                  </StaticLinks.Provider>
                </div>
              </div>
              <span className="text-[11px] font-medium">{t.name}</span>
            </button>
          ))}
        </div>

        <h2 className="mt-4 mb-2 text-sm font-medium">Accent colour</h2>
        <div className="grid grid-cols-8 gap-2">
          {themeColors.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => save({ themeColor: item })}
              className="flex justify-center items-center h-7 w-7 rounded-full cursor-pointer hover:scale-110 transition"
              style={{ background: item }}
              aria-label={`Use colour ${item}`}
            >
              {color === item && <Check color="#ffffff" strokeWidth={3} width={16} height={16} />}
            </button>
          ))}
          <label
            className="relative flex h-7 w-7 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-dashed border-slate-300 text-xs text-slate-500 hover:border-slate-400"
            title="Custom colour"
          >
            +
            <input
              type="color"
              value={color}
              onChange={(e) => save({ themeColor: e.target.value })}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
          </label>
        </div>

        <h2 className="mt-4 mb-2 text-sm font-medium">Typeface</h2>
        <div className="grid grid-cols-3 gap-2">
          {resumeFonts.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => save({ fontFamily: f.id })}
              className={cn(
                "rounded-lg border px-2 py-1.5 text-sm transition",
                f.className,
                font === f.id ? "border-sky-500 bg-sky-50 text-sky-700" : "border-slate-200 hover:bg-slate-50"
              )}
            >
              {f.name} Aa
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default ThemeColor;
