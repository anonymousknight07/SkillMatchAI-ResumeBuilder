/** Shared types and helpers for the job application tracker. */

export const APPLICATION_STATUSES = ["saved", "applied", "interview", "offer", "rejected"] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const STATUS_META: Record<ApplicationStatus, { label: string; dot: string; hint: string }> = {
  saved: { label: "Saved", dot: "bg-slate-400", hint: "Jobs you might apply to" },
  applied: { label: "Applied", dot: "bg-sky-500", hint: "Sent, waiting to hear back" },
  interview: { label: "Interview", dot: "bg-amber-500", hint: "Talking to the team" },
  offer: { label: "Offer", dot: "bg-emerald-600", hint: "They said yes" },
  rejected: { label: "Closed", dot: "bg-red-400", hint: "Rejected or withdrawn" },
};

export interface JobApplication {
  _id: string;
  company: string;
  role: string;
  status: ApplicationStatus;
  url: string;
  location: string;
  salary: string;
  notes: string;
  jobDescription: string;
  resumeId: string;
  matchScore: number | null;
  /** "YYYY-MM-DD" or "" */
  appliedAt: string;
  followUpAt: string;
  order: number;
  history: { status: ApplicationStatus; at: string }[];
  createdAt: string;
  updatedAt: string;
}

/** Local calendar date as YYYY-MM-DD. */
export function today(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Whole days from today to a YYYY-MM-DD date (negative = past). */
export function daysUntil(date: string, from = today()): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const utc = (s: string) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  return Math.round((utc(date) - utc(from)) / 86_400_000);
}

export function relativeDay(date: string): string {
  const d = daysUntil(date);
  if (d === null) return "";
  if (d === 0) return "today";
  if (d === 1) return "tomorrow";
  if (d === -1) return "yesterday";
  if (d < 0) return `${-d} days ago`;
  return `in ${d} days`;
}

/** Order value that places a card at `index` in a column (list excludes the card itself). */
export function orderAt(column: { order: number }[], index: number): number {
  const before = column[index - 1]?.order;
  const after = column[index]?.order;
  if (before === undefined && after === undefined) return 0;
  if (before === undefined) return after! - 1;
  if (after === undefined) return before + 1;
  return (before + after) / 2;
}

export const byOrder = (a: JobApplication, b: JobApplication) =>
  a.order - b.order || a.createdAt.localeCompare(b.createdAt);

export function applicationStats(apps: JobApplication[]) {
  // "Reached" uses history, so a closed job that got an interview still counts.
  const reached = (a: JobApplication, s: ApplicationStatus) =>
    a.status === s || a.history?.some((h) => h.status === s);
  const sent = apps.filter((a) => reached(a, "applied") || reached(a, "interview") || reached(a, "offer"));
  const interviews = sent.filter((a) => reached(a, "interview") || reached(a, "offer"));
  const followUps = apps
    .filter((a) => a.followUpAt && a.status !== "rejected")
    .sort((a, b) => a.followUpAt.localeCompare(b.followUpAt));
  return {
    active: apps.filter((a) => a.status === "applied" || a.status === "interview").length,
    sent: sent.length,
    interviews: interviews.length,
    interviewRate: sent.length ? Math.round((interviews.length / sent.length) * 100) : null,
    offers: apps.filter((a) => reached(a, "offer")).length,
    followUps,
  };
}

/** RFC 4180 CSV; leading = + - @ are neutralised so spreadsheets don't run them. */
export function toCsv(apps: JobApplication[]): string {
  const cols: [string, (a: JobApplication) => unknown][] = [
    ["Company", (a) => a.company],
    ["Role", (a) => a.role],
    ["Status", (a) => STATUS_META[a.status].label],
    ["Location", (a) => a.location],
    ["Salary", (a) => a.salary],
    ["Applied", (a) => a.appliedAt],
    ["Follow up", (a) => a.followUpAt],
    ["Match %", (a) => a.matchScore ?? ""],
    ["Link", (a) => a.url],
    ["Notes", (a) => a.notes],
  ];
  const cell = (v: unknown) => {
    let s = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.map(([h]) => h), ...apps.map((a) => cols.map(([, get]) => get(a)))]
    .map((r) => r.map(cell).join(","))
    .join("\r\n");
}
