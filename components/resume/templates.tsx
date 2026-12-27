import React from "react";
import { formatDateRange, fullName } from "@/lib/resume/format";
import { SectionId, getSectionOrder } from "@/lib/resume/sections";
import {
  ContactList,
  CustomSections,
  EducationEntries,
  ExperienceEntries,
  Photo,
  RichText,
  SkillBar,
  SkillDots,
  has,
  tint,
} from "./parts";

export interface TemplateProps {
  data: any;
  color: string;
}

/** Renders the given sections in the order the user chose. */
function Ordered({
  data,
  sections,
}: {
  data: any;
  sections: Partial<Record<SectionId, React.ReactNode>>;
}) {
  return (
    <>
      {getSectionOrder(data).map((id) =>
        sections[id] ? <React.Fragment key={id}>{sections[id]}</React.Fragment> : null
      )}
    </>
  );
}

/* ------------------------------------------------------------------------ */
/* Classic — the original look, fixed and polished                           */
/* ------------------------------------------------------------------------ */

export function ClassicTemplate({ data, color }: TemplateProps) {
  const Title = ({ children }: { children: React.ReactNode }) => (
    <div className="mb-3">
      <h3
        className="text-center text-[12px] font-bold uppercase tracking-[0.18em]"
        style={{ color }}
      >
        {children}
      </h3>
      <div className="mt-1.5 h-px w-full" style={{ backgroundColor: color }} />
    </div>
  );
  const pos = data?.photoPosition || "right";

  return (
    <div className="px-12 py-10 border-t-[14px]" style={{ borderColor: color }}>
      <header
        className={`flex items-center gap-6 ${
          pos === "center" ? "flex-col text-center" : pos === "left" ? "" : "flex-row-reverse"
        }`}
      >
        <Photo src={data?.profilePhoto} color={color} />
        <div className={`flex-1 min-w-0 ${pos === "center" ? "items-center" : ""}`}>
          <h1 data-edit="personal" className="text-[28px] font-extrabold leading-tight" style={{ color }}>
            {fullName(data)}
          </h1>
          {data?.jobTitle && (
            <p data-edit="personal" className="text-[14px] font-semibold text-slate-700 mt-0.5">{data.jobTitle}</p>
          )}
          <ContactList
            data={data}
            iconColor={color}
            className={`mt-3 text-slate-700 ${pos === "center" ? "justify-center" : ""}`}
          />
        </div>
      </header>

      <div className="mt-6 space-y-6">
        <Ordered
          data={data}
          sections={{
            summary: data?.summary && (
              <section className="resume-section" data-edit="summary">
                <Title>Profile</Title>
                <RichText html={data.summary} className="text-[11.5px] text-slate-700 text-justify" />
              </section>
            ),
            experience: has(data?.experience) && (
              <section className="resume-section">
                <Title>Professional Experience</Title>
                <ExperienceEntries data={data} color={color} />
              </section>
            ),
            education: has(data?.education) && (
              <section className="resume-section">
                <Title>Education</Title>
                <EducationEntries data={data} color={color} />
              </section>
            ),
            skills: has(data?.skills) && (
              <section className="resume-section" data-edit="skills">
                <Title>Skills</Title>
                <div className="grid grid-cols-2 gap-x-10 gap-y-2">
                  {data.skills.map((s: any, i: number) => (
                    <div key={s?._id ?? i} className="flex items-center justify-between gap-3">
                      <span className="text-[11.5px] font-medium text-slate-700">{s?.name}</span>
                      <SkillDots rating={s?.rating} color={color} />
                    </div>
                  ))}
                </div>
              </section>
            ),
            custom: has(data?.customSections) && (
              <div className="space-y-6">
                <CustomSections data={data} renderTitle={(t) => <Title>{t}</Title>} />
              </div>
            ),
          }}
        />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Modern — two columns with a tinted sidebar                                */
/* ------------------------------------------------------------------------ */

export function ModernTemplate({ data, color }: TemplateProps) {
  const MainTitle = ({ children }: { children: React.ReactNode }) => (
    <h3 className="mb-3 flex items-center gap-2 text-[13px] font-extrabold uppercase tracking-wider text-slate-900">
      <span className="h-4 w-1.5 rounded-full" style={{ backgroundColor: color }} />
      {children}
    </h3>
  );
  const SideTitle = ({ children }: { children: React.ReactNode }) => (
    <h3
      className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.2em]"
      style={{ color }}
    >
      {children}
    </h3>
  );

  return (
    <div className="grid grid-cols-[34%_1fr] min-h-[inherit]">
      <aside className="px-7 py-10 space-y-7" style={{ backgroundColor: tint(color, 0.08) }}>
        <div className="flex flex-col items-center text-center">
          <Photo src={data?.profilePhoto} color={color} className="w-28 h-28 mb-4" />
        </div>
        <div>
          <SideTitle>Contact</SideTitle>
          <ContactList data={data} vertical iconColor={color} className="text-slate-700" />
        </div>
        <Ordered
          data={data}
          sections={{
            skills: has(data?.skills) && (
              <div data-edit="skills">
                <SideTitle>Skills</SideTitle>
                <div className="space-y-2.5">
                  {data.skills.map((s: any, i: number) => (
                    <div key={s?._id ?? i}>
                      <p className="text-[11px] font-semibold text-slate-700 mb-1">{s?.name}</p>
                      <SkillBar rating={s?.rating} color={color} />
                    </div>
                  ))}
                </div>
              </div>
            ),
            education: has(data?.education) && (
              <div>
                <SideTitle>Education</SideTitle>
                <div className="space-y-3">
                  {data.education.map((e: any, i: number) => (
                    <div
                      key={e?._id ?? i}
                      data-edit={`education:${e?._id ?? ""}`}
                      className="resume-entry text-[11px] text-slate-700"
                    >
                      <p className="font-bold text-slate-900 leading-snug">
                        {[e?.degree, e?.major].filter(Boolean).join(" in ")}
                      </p>
                      <p>{e?.universityName}</p>
                      <p className="text-slate-500">{formatDateRange(e?.startDate, e?.endDate)}</p>
                      {e?.description && (
                        <RichText html={e.description} className="mt-1 text-[10.5px] text-slate-700" />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ),
          }}
        />
      </aside>

      <main className="px-9 py-10 space-y-6">
        <header>
          <h1 data-edit="personal" className="text-[32px] font-black leading-none tracking-tight text-slate-900">
            {data?.firstName}{" "}
            <span style={{ color }}>{data?.lastName}</span>
          </h1>
          {data?.jobTitle && (
            <p data-edit="personal" className="mt-2 text-[14px] font-semibold uppercase tracking-[0.15em] text-slate-500">
              {data.jobTitle}
            </p>
          )}
        </header>

        <Ordered
          data={data}
          sections={{
            summary: data?.summary && (
              <section className="resume-section" data-edit="summary">
                <MainTitle>About me</MainTitle>
                <RichText html={data.summary} className="text-[11.5px] text-slate-700" />
              </section>
            ),
            experience: has(data?.experience) && (
              <section className="resume-section">
                <MainTitle>Experience</MainTitle>
                <div className="border-l-2 pl-4 space-y-4" style={{ borderColor: tint(color, 0.3) }}>
                  <ExperienceEntries data={data} color={color} />
                </div>
              </section>
            ),
            custom: has(data?.customSections) && (
              <div className="space-y-6">
                <CustomSections data={data} renderTitle={(t) => <MainTitle>{t}</MainTitle>} />
              </div>
            ),
          }}
        />
      </main>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Minimal — left-aligned labels in a margin column                          */
/* ------------------------------------------------------------------------ */

export function MinimalTemplate({ data, color }: TemplateProps) {
  const Row = ({ label, edit, children }: { label: string; edit?: string; children: React.ReactNode }) => (
    <section className="resume-section grid grid-cols-[120px_1fr] gap-6" data-edit={edit}>
      <h3
        className="pt-0.5 text-[10.5px] font-bold uppercase tracking-[0.22em]"
        style={{ color }}
      >
        {label}
      </h3>
      <div>{children}</div>
    </section>
  );

  return (
    <div className="px-14 py-12">
      <header className="flex items-start justify-between gap-6 pb-6 mb-7 border-b border-slate-200">
        <div className="min-w-0">
          <h1 data-edit="personal" className="text-[34px] font-light tracking-tight text-slate-900 leading-none">
            {fullName(data)}
          </h1>
          {data?.jobTitle && (
            <p data-edit="personal" className="mt-2 text-[13px] font-medium" style={{ color }}>
              {data.jobTitle}
            </p>
          )}
          <ContactList data={data} className="mt-4 text-slate-500" iconColor="#94a3b8" />
        </div>
        <Photo src={data?.profilePhoto} color="#e2e8f0" className="w-20 h-20 rounded-2xl border" />
      </header>

      <div className="space-y-7">
        <Ordered
          data={data}
          sections={{
            summary: data?.summary && (
              <Row label="Profile" edit="summary">
                <RichText html={data.summary} className="text-[11.5px] text-slate-700" />
              </Row>
            ),
            experience: has(data?.experience) && (
              <Row label="Experience">
                <ExperienceEntries data={data} color="#64748b" titleColor="#0f172a" />
              </Row>
            ),
            education: has(data?.education) && (
              <Row label="Education">
                <EducationEntries data={data} color="#64748b" titleColor="#0f172a" />
              </Row>
            ),
            skills: has(data?.skills) && (
              <Row label="Skills" edit="skills">
                <div className="flex flex-wrap gap-1.5">
                  {data.skills.map((s: any, i: number) => (
                    <span
                      key={s?._id ?? i}
                      className="rounded-md px-2 py-0.5 text-[11px] font-medium"
                      style={{ backgroundColor: tint(color, 0.1), color }}
                    >
                      {s?.name}
                    </span>
                  ))}
                </div>
              </Row>
            ),
            custom: has(data?.customSections) && (
              <div className="space-y-7">
                {data.customSections.map((sec: any, i: number) => (
                  <Row key={sec?._id ?? i} label={sec?.title} edit={`custom:${sec?._id ?? ""}`}>
                    <RichText html={sec?.content} className="text-[11.5px] text-slate-700" />
                  </Row>
                ))}
              </div>
            ),
          }}
        />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Executive — colour banner header                                          */
/* ------------------------------------------------------------------------ */

export function ExecutiveTemplate({ data, color }: TemplateProps) {
  const Title = ({ children }: { children: React.ReactNode }) => (
    <div className="mb-3 flex items-center gap-3">
      <h3 className="text-[13px] font-bold uppercase tracking-[0.16em]" style={{ color }}>
        {children}
      </h3>
      <div className="h-px flex-1" style={{ backgroundColor: tint(color, 0.35) }} />
    </div>
  );

  const sections: Partial<Record<SectionId, React.ReactNode>> = {
    summary: data?.summary && (
      <section className="resume-section" data-edit="summary">
        <Title>Executive summary</Title>
        <div className="border-l-4 pl-4" style={{ borderColor: tint(color, 0.5) }}>
          <RichText html={data.summary} className="text-[12px] leading-relaxed text-slate-700 italic" />
        </div>
      </section>
    ),
    experience: has(data?.experience) && (
      <section className="resume-section">
        <Title>Career history</Title>
        <ExperienceEntries data={data} color={color} titleColor="#0f172a" />
      </section>
    ),
    education: has(data?.education) && (
      <section className="resume-section">
        <Title>Education</Title>
        <EducationEntries data={data} color={color} titleColor="#0f172a" />
      </section>
    ),
    skills: has(data?.skills) && (
      <section className="resume-section" data-edit="skills">
        <Title>Core competencies</Title>
        <ul className="grid grid-cols-1 gap-1.5">
          {data.skills.map((s: any, i: number) => (
            <li key={s?._id ?? i} className="flex items-center justify-between gap-3 text-[11.5px] text-slate-700">
              <span className="font-medium">{s?.name}</span>
              <SkillDots rating={s?.rating} color={color} />
            </li>
          ))}
        </ul>
      </section>
    ),
    custom: has(data?.customSections) && (
      <div className="space-y-6">
        <CustomSections data={data} renderTitle={(t) => <Title>{t}</Title>} />
      </div>
    ),
  };

  // Education and skills sit side by side when they are next to each other.
  const rows: SectionId[][] = [];
  for (const id of getSectionOrder(data).filter((s) => sections[s])) {
    const prev = rows[rows.length - 1];
    const pair = prev?.length === 1 && [prev[0], id].sort().join() === "education,skills";
    if (pair) prev.push(id);
    else rows.push([id]);
  }

  return (
    <div>
      <header className="px-12 py-9 text-white flex items-center gap-7" style={{ backgroundColor: color }}>
        <Photo src={data?.profilePhoto} color="rgba(255,255,255,0.85)" className="w-24 h-24" />
        <div className="min-w-0 flex-1">
          <h1 data-edit="personal" className="text-[30px] font-bold leading-tight tracking-tight">{fullName(data)}</h1>
          {data?.jobTitle && (
            <p data-edit="personal" className="text-[14px] font-medium uppercase tracking-[0.2em] opacity-90 mt-1">
              {data.jobTitle}
            </p>
          )}
          <ContactList data={data} className="mt-3 text-white/90" />
        </div>
      </header>

      <div className="px-12 py-8 space-y-6">
        {rows.map((row) =>
          row.length === 2 ? (
            <div key={row.join()} className="grid grid-cols-2 gap-8">
              {row.map((id) => (
                <React.Fragment key={id}>{sections[id]}</React.Fragment>
              ))}
            </div>
          ) : (
            <React.Fragment key={row[0]}>{sections[row[0]]}</React.Fragment>
          )
        )}
      </div>
    </div>
  );
}

export const TEMPLATE_COMPONENTS: Record<string, (p: TemplateProps) => React.ReactElement> = {
  classic: ClassicTemplate,
  modern: ModernTemplate,
  minimal: MinimalTemplate,
  executive: ExecutiveTemplate,
};
