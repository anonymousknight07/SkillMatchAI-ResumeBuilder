/**
 * Original LaTeX resume templates. Each one turns structured resume data into
 * a complete, compilable .tex document (pdfLaTeX + standard TeX Live packages).
 */

import { FA_ICON, dates, hexColor, htmlToItems, inlineHtml, links, place, tex } from "./convert";

export interface LatexTemplate {
  id: string;
  name: string;
  description: string;
  tags: string[];
  build: (data: any) => string;
}

const name = (d: any) => tex([d?.firstName, d?.lastName].filter(Boolean).join(" ")) || "Your Name";

const items = (html?: string, cmd = "\\item") => {
  const list = htmlToItems(html);
  return list.length ? list.map((i) => `    ${cmd} ${i}`).join("\n") : "";
};

const has = (a: any) => Array.isArray(a) && a.length > 0;

const customSections = (d: any, section: (t: string) => string) =>
  (d?.customSections ?? [])
    .filter((s: any) => s?.title)
    .map((s: any) => {
      const list = htmlToItems(s.content);
      return `${section(tex(s.title))}
\\begin{itemize}[leftmargin=1.2em, itemsep=1pt, topsep=2pt]
${list.map((i) => `  \\item ${i}`).join("\n")}
\\end{itemize}`;
    })
    .join("\n\n");

/* ------------------------------------------------------------------------ */
/* 1. ATS Classic — single column, ruled small-caps headings                 */
/* ------------------------------------------------------------------------ */
const atsClassic: LatexTemplate = {
  id: "ats-classic",
  name: "ATS Classic",
  description: "Single column, ruled headings. Parses cleanly in every applicant tracking system.",
  tags: ["One page", "ATS-friendly", "Tech"],
  build: (d) => {
    const contact = [
      d?.phone && tex(d.phone),
      d?.email && `\\href{mailto:${tex(d.email)}}{${tex(d.email)}}`,
      d?.address && tex(d.address),
      ...links(d).map((l: any) => `\\href{${l.url}}{${l.label}}`),
    ].filter(Boolean);

    return String.raw`\documentclass[11pt,letterpaper]{article}
\usepackage[margin=0.6in]{geometry}
\usepackage[T1]{fontenc}
\usepackage{lmodern}
\usepackage{titlesec}
\usepackage{enumitem}
\usepackage[hidelinks]{hyperref}
\usepackage{xcolor}
\usepackage{tabularx}
\pagestyle{empty}
\setlength{\parindent}{0pt}
\definecolor{accent}{HTML}{${hexColor(d?.themeColor, "1E293B")}}

\titleformat{\section}{\large\scshape\raggedright\color{accent}}{}{0em}{}[\titlerule]
\titlespacing*{\section}{0pt}{10pt}{6pt}

% \entry{Title}{Dates}{Organisation}{Location}
\newcommand{\entry}[4]{%
  \begin{tabularx}{\linewidth}{@{}X r@{}}
    \textbf{#1} & #2 \\
    \textit{#3} & \textit{\small #4}
  \end{tabularx}\vspace{-2pt}}

\begin{document}

\begin{center}
  {\Huge\scshape ${name(d)}}\\[4pt]
  ${d?.jobTitle ? `{\\large ${tex(d.jobTitle)}}\\\\[4pt]` : ""}
  \small ${contact.join(" \\enspace$|$\\enspace ")}
\end{center}
${d?.summary ? `
\\section{Summary}
${inlineHtml(d.summary)}
` : ""}${has(d?.experience) ? `
\\section{Experience}
${d.experience.map((e: any) => `\\entry{${tex(e.title)}}{${dates(e.startDate, e.endDate)}}{${tex(e.companyName)}}{${place(e.city, e.state)}}
${htmlToItems(e.workSummary).length ? `\\begin{itemize}[leftmargin=1.2em, itemsep=1pt, topsep=2pt]
${items(e.workSummary)}
\\end{itemize}` : ""}`).join("\n\\vspace{4pt}\n")}
` : ""}${has(d?.education) ? `
\\section{Education}
${d.education.map((e: any) => `\\entry{${tex(e.universityName)}}{${dates(e.startDate, e.endDate)}}{${tex([e.degree, e.major].filter(Boolean).join(" in "))}}{}
${e.description ? `{\\small ${tex(e.description)}}\\\\` : ""}`).join("\n")}
` : ""}${has(d?.skills) ? `
\\section{Skills}
${d.skills.map((s: any) => tex(s.name)).filter(Boolean).join(" \\textbullet{} ")}
` : ""}
${customSections(d, (t) => `\\section{${t}}`)}

\end{document}
`;
  },
};

/* ------------------------------------------------------------------------ */
/* 2. Modern Sidebar — tinted left column via paracol + eso-pic              */
/* ------------------------------------------------------------------------ */
const modernSidebar: LatexTemplate = {
  id: "modern-sidebar",
  name: "Modern Sidebar",
  description: "Tinted sidebar for contact and skills, bold name, accent colour.",
  tags: ["Two column", "Design", "Colour"],
  build: (d) => {
    const accent = hexColor(d?.themeColor, "0F6AA6");
    const contact = [
      d?.email && `\\faEnvelope\\ \\href{mailto:${tex(d.email)}}{${tex(d.email)}}`,
      d?.phone && `\\faPhone\\ ${tex(d.phone)}`,
      d?.address && `\\faMapMarker*\\ ${tex(d.address)}`,
      ...links(d).map((l: any) => `${FA_ICON[l.platform] ?? "\\faGlobe"}\\ \\href{${l.url}}{${l.label}}`),
    ].filter(Boolean);

    return String.raw`\documentclass[10pt,a4paper]{article}
\usepackage[a4paper, left=0.55in, right=0.55in, top=0.6in, bottom=0.6in]{geometry}
\usepackage[T1]{fontenc}
\usepackage[sfdefault]{roboto}
\usepackage{xcolor}
\usepackage{paracol}
\usepackage{eso-pic}
\usepackage{enumitem}
\usepackage{fontawesome5}
\usepackage[hidelinks]{hyperref}
\pagestyle{empty}
\setlength{\parindent}{0pt}
\definecolor{accent}{HTML}{${accent}}
\definecolor{side}{HTML}{${accent}}
\setlength{\columnsep}{0.9in}

% sidebar background
\AddToShipoutPictureBG{%
  \AtPageLowerLeft{\color{side!8}\rule{0.34\paperwidth}{\paperheight}}}

\newcommand{\sidehead}[1]{\vspace{10pt}{\small\bfseries\color{accent}\MakeUppercase{#1}}\par\vspace{4pt}}
\newcommand{\mainhead}[1]{\vspace{10pt}{\large\bfseries\color{black}#1}\par{\color{accent}\rule{2.2em}{2pt}}\par\vspace{6pt}}
\newcount\dotcnt
\newcommand{\ratingdots}[1]{\dotcnt=0 \loop\ifnum\dotcnt<5 \ifnum\dotcnt<#1 \textbullet\else{\color{accent!25}\textbullet}\fi\advance\dotcnt by 1 \repeat}
\newcommand{\skill}[2]{#1\hfill{\color{accent}\ratingdots{#2}}\par}

\begin{document}
\columnratio{0.27}
\begin{paracol}{2}

\sidehead{Contact}
{\small
${contact.join("\\\\[3pt]\n")}
}
${has(d?.skills) ? `
\\sidehead{Skills}
{\\small
${d.skills.map((s: any) => `\\skill{${tex(s.name)}}{${Math.max(1, Math.min(5, Number(s.rating) || 3))}}`).join("\n")}
}` : ""}
${has(d?.education) ? `
\\sidehead{Education}
{\\small
${d.education.map((e: any) => `\\textbf{${tex([e.degree, e.major].filter(Boolean).join(" in "))}}\\\\
${tex(e.universityName)}\\\\
{\\color{black!60}${dates(e.startDate, e.endDate)}}\\par\\vspace{5pt}`).join("\n")}
}` : ""}

\switchcolumn

{\fontsize{30}{32}\selectfont\bfseries ${tex(d?.firstName ?? "Your")} {\color{accent}${tex(d?.lastName ?? "Name")}}}\par\vspace{6pt}
${d?.jobTitle ? `{\\large\\color{black!60}\\MakeUppercase{${tex(d.jobTitle)}}}\\par` : ""}
${d?.summary ? `
\\mainhead{Profile}
${inlineHtml(d.summary)}
` : ""}${has(d?.experience) ? `
\\mainhead{Experience}
${d.experience.map((e: any) => `{\\bfseries ${tex(e.title)}}\\hfill{\\small\\color{accent}${dates(e.startDate, e.endDate)}}\\\\
{\\small\\itshape ${tex(e.companyName)}${e.city ? `, ${place(e.city, e.state)}` : ""}}
${htmlToItems(e.workSummary).length ? `\\begin{itemize}[leftmargin=1.1em, itemsep=0pt, topsep=3pt, label={\\color{accent}\\small\\textbullet}]
${items(e.workSummary)}
\\end{itemize}` : ""}\\vspace{6pt}`).join("\n")}
` : ""}
${customSections(d, (t) => `\\mainhead{${t}}`)}

\end{paracol}
\end{document}
`;
  },
};

/* ------------------------------------------------------------------------ */
/* 3. Banner — full-width colour header drawn with TikZ                      */
/* ------------------------------------------------------------------------ */
const banner: LatexTemplate = {
  id: "banner",
  name: "Banner",
  description: "Full-width colour header, clean body. Confident and modern.",
  tags: ["Colour", "Creative", "One page"],
  build: (d) => {
    const contact = [
      d?.email && `\\faEnvelope\\ ${tex(d.email)}`,
      d?.phone && `\\faPhone\\ ${tex(d.phone)}`,
      d?.address && `\\faMapMarker*\\ ${tex(d.address)}`,
      ...links(d).map((l: any) => `${FA_ICON[l.platform] ?? "\\faGlobe"}\\ \\href{${l.url}}{${l.label}}`),
    ].filter(Boolean);

    return String.raw`\documentclass[11pt,a4paper]{article}
\usepackage[a4paper, margin=0.65in, top=2.05in]{geometry}
\usepackage[T1]{fontenc}
\usepackage[default]{sourcesanspro}
\usepackage{xcolor}
\usepackage{tikz}
\usepackage{enumitem}
\usepackage{titlesec}
\usepackage{fontawesome5}
\usepackage[hidelinks]{hyperref}
\pagestyle{empty}
\setlength{\parindent}{0pt}
\definecolor{accent}{HTML}{${hexColor(d?.themeColor, "0C477F")}}

\titleformat{\section}{\color{accent}\bfseries\large}{}{0em}{\MakeUppercase}[{\color{accent!30}\titlerule}]
\titlespacing*{\section}{0pt}{12pt}{6pt}

\begin{document}
\begin{tikzpicture}[remember picture, overlay]
  \fill[accent] (current page.north west) rectangle ([yshift=-1.6in]current page.north east);
  \node[anchor=north west, text=white, inner sep=0pt, text width=\paperwidth-1.3in]
    at ([xshift=0.65in, yshift=-0.45in]current page.north west) {%
      {\fontsize{30}{34}\selectfont\bfseries ${name(d)}}\\[4pt]
      ${d?.jobTitle ? `{\\large ${tex(d.jobTitle)}}\\\\[8pt]` : ""}
      {\small ${contact.join("\\quad ")}}};
\end{tikzpicture}
${d?.summary ? `
{\\large ${inlineHtml(d.summary)}}
` : ""}${has(d?.experience) ? `
\\section{Experience}
${d.experience.map((e: any) => `\\textbf{${tex(e.title)}} \\textbar{} ${tex(e.companyName)}\\hfill{\\color{accent}${dates(e.startDate, e.endDate)}}
${htmlToItems(e.workSummary).length ? `\\begin{itemize}[leftmargin=1.2em, itemsep=1pt, topsep=3pt]
${items(e.workSummary)}
\\end{itemize}` : ""}`).join("\n\\vspace{3pt}\n")}
` : ""}${has(d?.education) ? `
\\section{Education}
${d.education.map((e: any) => `\\textbf{${tex([e.degree, e.major].filter(Boolean).join(" in "))}}, ${tex(e.universityName)}\\hfill{\\color{accent}${dates(e.startDate, e.endDate)}}\\\\`).join("\n")}
` : ""}${has(d?.skills) ? `
\\section{Skills}
${d.skills.map((s: any) => `\\colorbox{accent!10}{\\strut ${tex(s.name)}}`).join(" ")}
` : ""}
${customSections(d, (t) => `\\section{${t}}`)}
\end{document}
`;
  },
};

/* ------------------------------------------------------------------------ */
/* 4. Academic CV — serif, multi-page friendly                               */
/* ------------------------------------------------------------------------ */
const academic: LatexTemplate = {
  id: "academic-cv",
  name: "Academic CV",
  description: "Serif typography and date margin. Built for research, teaching and publications.",
  tags: ["Academic", "Serif", "Multi-page"],
  build: (d) => {
    const contact = [
      d?.email && `\\href{mailto:${tex(d.email)}}{${tex(d.email)}}`,
      d?.phone && tex(d.phone),
      d?.address && tex(d.address),
      ...links(d).map((l: any) => `\\href{${l.url}}{${l.label}}`),
    ].filter(Boolean);

    return String.raw`\documentclass[11pt,a4paper]{article}
\usepackage[a4paper, margin=1in]{geometry}
\usepackage[T1]{fontenc}
\usepackage{charter}
\usepackage{xcolor}
\usepackage{titlesec}
\usepackage{enumitem}
\usepackage[hidelinks]{hyperref}
\pagestyle{plain}
\setlength{\parindent}{0pt}
\definecolor{accent}{HTML}{${hexColor(d?.themeColor, "7F1D1D")}}

\titleformat{\section}{\color{accent}\Large}{}{0em}{}
\titlespacing*{\section}{0pt}{16pt}{8pt}

% \cventry{dates}{body}
\newcommand{\cventry}[2]{%
  \noindent\begin{minipage}[t]{0.2\linewidth}\raggedright\small\color{black!60}#1\end{minipage}%
  \hfill\begin{minipage}[t]{0.78\linewidth}#2\end{minipage}\par\vspace{8pt}}

\begin{document}

{\Huge ${name(d)}}\par\vspace{4pt}
${d?.jobTitle ? `{\\large\\itshape ${tex(d.jobTitle)}}\\par\\vspace{6pt}` : ""}
{\small ${contact.join(" \\textperiodcentered{} ")}}
${d?.summary ? `
\\section{Research Profile}
${inlineHtml(d.summary)}
` : ""}${has(d?.education) ? `
\\section{Education}
${d.education.map((e: any) => `\\cventry{${dates(e.startDate, e.endDate)}}{\\textbf{${tex([e.degree, e.major].filter(Boolean).join(" in "))}}\\\\ ${tex(e.universityName)}${e.description ? `\\\\ {\\small ${tex(e.description)}}` : ""}}`).join("\n")}
` : ""}${has(d?.experience) ? `
\\section{Appointments \\& Experience}
${d.experience.map((e: any) => `\\cventry{${dates(e.startDate, e.endDate)}}{\\textbf{${tex(e.title)}}, ${tex(e.companyName)}${htmlToItems(e.workSummary).length ? `
\\begin{itemize}[leftmargin=1.1em, itemsep=1pt, topsep=3pt]
${items(e.workSummary)}
\\end{itemize}` : ""}}`).join("\n")}
` : ""}${has(d?.skills) ? `
\\section{Skills}
${d.skills.map((s: any) => tex(s.name)).filter(Boolean).join(", ")}.
` : ""}
${customSections(d, (t) => `\\section{${t}}`)}

\end{document}
`;
  },
};

/* ------------------------------------------------------------------------ */
/* 5. Compact — dense one-pager with two-column skills                       */
/* ------------------------------------------------------------------------ */
const compact: LatexTemplate = {
  id: "compact",
  name: "Compact",
  description: "Tight spacing to fit lots of experience on one page. Great for seniors.",
  tags: ["One page", "Dense", "ATS-friendly"],
  build: (d) => {
    const contact = [
      d?.email && tex(d.email),
      d?.phone && tex(d.phone),
      d?.address && tex(d.address),
      ...links(d).map((l: any) => `\\href{${l.url}}{${l.label}}`),
    ].filter(Boolean);

    return String.raw`\documentclass[10pt,letterpaper]{article}
\usepackage[margin=0.5in]{geometry}
\usepackage[T1]{fontenc}
\usepackage[scaled]{helvet}
\renewcommand{\familydefault}{\sfdefault}
\usepackage{xcolor}
\usepackage{titlesec}
\usepackage{enumitem}
\usepackage{multicol}
\usepackage[hidelinks]{hyperref}
\pagestyle{empty}
\setlength{\parindent}{0pt}
\definecolor{accent}{HTML}{${hexColor(d?.themeColor, "0F766E")}}
\titleformat{\section}{\bfseries\color{accent}}{}{0em}{\MakeUppercase}[\vspace{-4pt}{\color{accent}\rule{\linewidth}{0.6pt}}]
\titlespacing*{\section}{0pt}{7pt}{3pt}
\setlist[itemize]{leftmargin=1em, itemsep=0pt, topsep=1pt, parsep=0pt}

\begin{document}
{\LARGE\bfseries ${name(d)}}\hfill{\small ${contact.join(" \\textbar{} ")}}\\
${d?.jobTitle ? `{\\color{accent}${tex(d.jobTitle)}}` : ""}
${d?.summary ? `
\\section{Summary}
{\\small ${inlineHtml(d.summary)}}
` : ""}${has(d?.experience) ? `
\\section{Experience}
${d.experience.map((e: any) => `\\textbf{${tex(e.title)}}, ${tex(e.companyName)}\\hfill{\\small ${dates(e.startDate, e.endDate)}}
${htmlToItems(e.workSummary).length ? `{\\small\\begin{itemize}
${items(e.workSummary)}
\\end{itemize}}` : ""}`).join("\n")}
` : ""}${has(d?.skills) ? `
\\section{Skills}
{\\small\\begin{multicols}{3}\\raggedcolumns
${d.skills.map((s: any) => `${tex(s.name)}\\\\`).join("\n")}
\\end{multicols}}
` : ""}${has(d?.education) ? `
\\section{Education}
${d.education.map((e: any) => `{\\small\\textbf{${tex(e.universityName)}} --- ${tex([e.degree, e.major].filter(Boolean).join(" in "))}\\hfill ${dates(e.startDate, e.endDate)}}\\\\`).join("\n")}
` : ""}
${customSections(d, (t) => `\\section{${t}}`)}
\end{document}
`;
  },
};

export const LATEX_TEMPLATES: LatexTemplate[] = [atsClassic, modernSidebar, banner, academic, compact];

export const getLatexTemplate = (id?: string) =>
  LATEX_TEMPLATES.find((t) => t.id === id) ?? LATEX_TEMPLATES[0];

/** A blank starting point for people who want to write from scratch. */
export const BLANK_LATEX = String.raw`\documentclass[11pt]{article}
\usepackage[margin=0.75in]{geometry}
\usepackage{enumitem}
\usepackage[hidelinks]{hyperref}
\pagestyle{empty}

\begin{document}
\begin{center}
  {\LARGE Your Name}\\[2pt]
  you@example.com \quad +1 555 0100
\end{center}

\section*{Experience}
\textbf{Role} at Company \hfill 2023--Present
\begin{itemize}[itemsep=1pt]
  \item Describe an achievement with a measurable result.
\end{itemize}

\end{document}
`;

/** Sample data for template previews in the gallery. */
export const SAMPLE_RESUME = {
  firstName: "Priya",
  lastName: "Raman",
  jobTitle: "Senior Frontend Engineer",
  email: "priya@example.dev",
  phone: "+1 415 555 0123",
  address: "San Francisco, CA",
  summary:
    "Frontend engineer with 7 years building fast, accessible web apps. Led the rebuild of a checkout used by 4M shoppers, cutting load time by 48%.",
  experience: [
    {
      title: "Senior Frontend Engineer",
      companyName: "Lumen Commerce",
      city: "San Francisco",
      state: "CA",
      startDate: "2021-02",
      endDate: "",
      workSummary:
        "<ul><li>Led migration to Next.js, lifting <b>conversion by 11%</b></li><li>Built a design system adopted by 6 product teams</li><li>Mentored 5 engineers through promotion</li></ul>",
    },
    {
      title: "Frontend Engineer",
      companyName: "Brightpath",
      city: "Austin",
      state: "TX",
      startDate: "2018-01",
      endDate: "2021-01",
      workSummary:
        "<ul><li>Shipped a real-time dashboard for 30k daily users</li><li>Reduced bundle size by 38% with code-splitting</li></ul>",
    },
  ],
  education: [
    { universityName: "University of Texas at Austin", degree: "B.S.", major: "Computer Science", startDate: "2013-09", endDate: "2017-05", description: "Dean's list; TA for Data Structures." },
  ],
  skills: [
    { name: "TypeScript", rating: 5 },
    { name: "React / Next.js", rating: 5 },
    { name: "Accessibility", rating: 4 },
    { name: "GraphQL", rating: 4 },
    { name: "Node.js", rating: 4 },
    { name: "Testing", rating: 3 },
  ],
  socialProfiles: [
    { platform: "github", url: "https://github.com/priya" },
    { platform: "linkedin", url: "https://linkedin.com/in/priya" },
  ],
  customSections: [{ title: "Certifications", content: "<ul><li>AWS Certified Developer -- Associate (2023)</li></ul>" }],
};
