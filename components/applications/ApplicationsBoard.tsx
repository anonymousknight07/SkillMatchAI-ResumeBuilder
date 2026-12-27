"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CollisionDetection,
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragOverlay,
  KeyboardCoordinateGetter,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  closestCorners,
  pointerWithin,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Bell, Download, FileText, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToastAction } from "@/components/ui/toast";
import { useToast } from "@/components/ui/use-toast";
import { downloadFile } from "@/components/studio/shared";
import {
  createApplication,
  deleteApplication,
  listApplications,
  updateApplication,
} from "@/lib/actions/application.actions";
import { fetchUserResumes } from "@/lib/actions/resume.actions";
import {
  APPLICATION_STATUSES,
  ApplicationStatus,
  JobApplication,
  STATUS_META,
  applicationStats,
  byOrder,
  daysUntil,
  orderAt,
  relativeDay,
  toCsv,
  today,
} from "@/lib/applications";
import { cn, replaceUrl } from "@/lib/utils";
import ApplicationDialog from "./ApplicationDialog";

const isStatus = (id: unknown): id is ApplicationStatus => APPLICATION_STATUSES.includes(id as ApplicationStatus);

/** A card under the pointer wins over its column. Keyboard moves pick the column first, then the nearest card. */
const collision: CollisionDetection = (args) => {
  if (args.pointerCoordinates) {
    const hits = pointerWithin(args);
    return hits.length ? hits.sort((a, b) => Number(isStatus(a.id)) - Number(isStatus(b.id))) : closestCorners(args);
  }
  const x = args.collisionRect.left + args.collisionRect.width / 2;
  const inside = args.droppableContainers.filter((c) => {
    const r = args.droppableRects.get(c.id);
    return r && x >= r.left && x <= r.right;
  });
  const cards = inside.filter((c) => !isStatus(c.id));
  return closestCenter({ ...args, droppableContainers: cards.length ? cards : inside });
};

/** Left and right arrows jump between columns; up and down move within one. */
const keyboardCoordinates: KeyboardCoordinateGetter = (event, args) => {
  const dir = event.code === "ArrowRight" ? 1 : event.code === "ArrowLeft" ? -1 : 0;
  if (!dir) return sortableKeyboardCoordinates(event, args);
  event.preventDefault();
  const { droppableRects, collisionRect } = args.context;
  if (!collisionRect) return;
  const x = collisionRect.left + collisionRect.width / 2;
  const rects = APPLICATION_STATUSES.map((s) => droppableRects.get(s));
  const from = rects.findIndex((r) => r && x >= r.left && x <= r.right);
  const to = rects[from + dir];
  if (from < 0 || !to) return;
  return { x: to.left + 8, y: to.top + 48 };
};

export default function ApplicationsBoard() {
  const { toast } = useToast();
  const params = useSearchParams();
  const [apps, setApps] = useState<JobApplication[] | null>(null);
  const [resumes, setResumes] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [dragging, setDragging] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{ app: JobApplication | null; status: ApplicationStatus } | null>(null);
  const beforeDrag = useRef<JobApplication[]>([]);

  const load = useCallback(async () => {
    const r = await listApplications().catch(() => null);
    if (r?.success) {
      setApps(r.data);
      setError(null);
    } else setError(r?.error ?? "We couldn't load your applications. Check your connection.");
  }, []);
  const loadResumes = useCallback(async () => {
    setResumes(JSON.parse(await fetchUserResumes().catch(() => "[]")));
  }, []);

  useEffect(() => {
    load();
    loadResumes();
  }, [load, loadResumes]);

  // "Add a job application" from the command menu lands here.
  useEffect(() => {
    if (params.get("new")) {
      setDialog({ app: null, status: "saved" });
      replaceUrl("/applications");
    }
  }, [params]);

  const all = useMemo(() => apps ?? [], [apps]);
  const stats = useMemo(() => applicationStats(all), [all]);
  const q = query.trim().toLowerCase();
  const columns = useMemo(() => {
    const visible = q
      ? all.filter((a) => `${a.company} ${a.role} ${a.location} ${a.notes}`.toLowerCase().includes(q))
      : all;
    return Object.fromEntries(
      APPLICATION_STATUSES.map((s) => [s, visible.filter((a) => a.status === s).sort(byOrder)])
    ) as Record<ApplicationStatus, JobApplication[]>;
  }, [all, q]);

  /* ------------------------------------------------------------- dragging */

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    // Hold to drag on touch, so swiping still scrolls the board.
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: keyboardCoordinates,
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space", "Enter"] },
    })
  );

  /** Places a card next to `overId` (a card or a column) and returns the new list. */
  const place = (list: JobApplication[], id: string, overId: string, after: boolean) => {
    const over = list.find((a) => a._id === overId);
    const status = isStatus(overId) ? overId : over?.status;
    if (!status) return list;
    const column = list.filter((a) => a.status === status && a._id !== id).sort(byOrder);
    const at = over ? column.findIndex((a) => a._id === overId) + (after ? 1 : 0) : column.length;
    const order = orderAt(column, at);
    return list.map((a) => (a._id === id ? { ...a, status, order } : a));
  };

  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over || active.id === over.id) return;
    const id = String(active.id);
    setApps((list) => {
      if (!list) return list;
      const from = list.find((a) => a._id === id)?.status;
      const to = isStatus(over.id) ? over.id : list.find((a) => a._id === over.id)?.status;
      return from === to ? list : place(list, id, String(over.id), false);
    });
  };

  const onDragEnd = async ({ active, over }: DragEndEvent) => {
    setDragging(null);
    const id = String(active.id);
    const before = beforeDrag.current;
    if (!over) return setApps(before);

    let next = all;
    if (over.id !== active.id && !isStatus(over.id)) {
      const col = all.filter((a) => a.status === all.find((x) => x._id === id)?.status).sort(byOrder);
      const down = col.findIndex((a) => a._id === id) < col.findIndex((a) => a._id === over.id);
      next = place(all, id, String(over.id), down);
    }
    const old = before.find((a) => a._id === id)!;
    let moved = next.find((a) => a._id === id)!;
    if (old.status === moved.status && old.order === moved.order) return setApps(next);

    const patch: Partial<JobApplication> = { status: moved.status, order: moved.order };
    if (moved.status === "applied" && !moved.appliedAt) patch.appliedAt = today();
    moved = { ...moved, ...patch };
    setApps(next.map((a) => (a._id === id ? moved : a)));

    const r = await updateApplication(id, patch).catch(() => null);
    if (r?.success) setApps((l) => l?.map((a) => (a._id === id ? r.data : a)) ?? l);
    else {
      setApps((l) => l?.map((a) => (a._id === id ? old : a)) ?? l);
      toast({ title: "That move wasn't saved", description: r?.error ?? "Check your connection and try again.", variant: "destructive" });
    }
  };

  /* --------------------------------------------------------------- saving */

  const save = async (draft: Partial<JobApplication>) => {
    const app = dialog?.app;
    // A new stage puts the card at the top of its new column.
    const first = all.filter((a) => a.status === draft.status && a._id !== app?._id).sort(byOrder)[0];
    const input = !app || app.status !== draft.status ? { ...draft, order: first ? first.order - 1 : 0 } : draft;
    const r = await (app ? updateApplication(app._id, input) : createApplication(input)).catch(() => null);
    if (!r?.success) return r?.error ?? "Couldn't save. Check your connection.";
    setApps((l) => (app ? (l ?? []).map((a) => (a._id === app._id ? r.data : a)) : [...(l ?? []), r.data]));
    return null;
  };

  const remove = async (app: JobApplication) => {
    setApps((l) => l?.filter((a) => a._id !== app._id) ?? l);
    const r = await deleteApplication(app._id).catch(() => null);
    if (!r?.success) {
      setApps((l) => [...(l ?? []), app]);
      toast({ title: "Couldn't delete that job", variant: "destructive" });
      return;
    }
    const t = toast({
      title: `${app.company} deleted`,
      action: (
        <ToastAction
          altText="Undo"
          onClick={async () => {
            t.dismiss();
            const back = await createApplication(app).catch(() => null);
            if (back?.success) setApps((l) => [...(l ?? []), back.data]);
          }}
        >
          Undo
        </ToastAction>
      ),
    });
  };

  const active = all.find((a) => a._id === dragging);
  const titleOf = (id: string) => resumes.find((r) => r.resumeId === id)?.title;
  const next = stats.followUps[0];

  return (
    <div className="mx-auto max-w-[1500px] px-4 pb-20 pt-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <h1 className="heading text-4xl leading-[1.1] md:text-[44px]">
          Every application,
          <br />
          <span className="accent">and what happens next.</span>
        </h1>
        <div className="flex gap-2">
          {all.length > 0 && (
            <Button variant="outline" onClick={() => downloadFile(`applications-${today()}.csv`, "\uFEFF" + toCsv(all), "text/csv")}>
              <Download className="size-4" /> CSV
            </Button>
          )}
          <Button onClick={() => setDialog({ app: null, status: "saved" })}>
            <Plus className="size-4" /> Add job
          </Button>
        </div>
      </div>

      {all.length > 0 && (
        <dl className="mt-10 grid grid-cols-2 gap-y-6 lg:grid-cols-4">
          <Stat label="In progress" value={stats.active} note="applied or interviewing" />
          <Stat label="Sent" value={stats.sent} note={stats.offers ? `${stats.offers} offer${stats.offers === 1 ? "" : "s"} so far` : "applications so far"} />
          <Stat
            label="Interview rate"
            value={stats.interviewRate === null ? "–" : `${stats.interviewRate}%`}
            note={stats.interviewRate === null ? "after you apply" : `${stats.interviews} of ${stats.sent} sent`}
          />
          <Stat
            label="Next follow-up"
            value={next ? relativeDay(next.followUpAt) : "None"}
            note={next ? next.company : "set a date on a job"}
            alert={!!next && daysUntil(next.followUpAt)! <= 0}
            onClick={next ? () => setDialog({ app: next, status: next.status }) : undefined}
          />
        </dl>
      )}

      {error ? (
        <div className="mt-12 rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-slate-700">{error}</p>
          <Button className="mt-4" variant="outline" onClick={load}>
            Try again
          </Button>
        </div>
      ) : apps === null ? (
        <div className="mt-12 grid gap-4 md:grid-cols-3 xl:grid-cols-5">
          {APPLICATION_STATUSES.map((s) => (
            <div key={s} className="h-72 rounded-2xl skeleton" />
          ))}
        </div>
      ) : all.length === 0 ? (
        <Empty onAdd={() => setDialog({ app: null, status: "saved" })} />
      ) : (
        <>
          <div className="relative mt-10 max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search jobs" aria-label="Search jobs" className="pl-10" />
          </div>

          <DndContext
            id="applications"
            sensors={sensors}
            collisionDetection={collision}
            onDragStart={({ active: a }) => {
              beforeDrag.current = all;
              setDragging(String(a.id));
            }}
            onDragOver={onDragOver}
            onDragEnd={onDragEnd}
            onDragCancel={() => {
              setDragging(null);
              setApps(beforeDrag.current);
            }}
          >
            <div className="-mx-4 mt-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 xl:mx-0 xl:grid xl:grid-cols-5 xl:overflow-visible xl:px-0">
              {APPLICATION_STATUSES.map((s) => (
                <Column key={s} status={s} items={columns[s]} searching={!!q} onAdd={() => setDialog({ app: null, status: s })}>
                  {columns[s].map((a) => (
                    <SortableCard key={a._id} app={a} resumeTitle={titleOf(a.resumeId)} onOpen={() => setDialog({ app: a, status: a.status })} />
                  ))}
                </Column>
              ))}
            </div>
            <DragOverlay dropAnimation={{ duration: 180 }}>
              {active && <Card app={active} resumeTitle={titleOf(active.resumeId)} lifted />}
            </DragOverlay>
          </DndContext>
        </>
      )}

      <ApplicationDialog
        open={!!dialog}
        onOpenChange={(v) => !v && setDialog(null)}
        application={dialog?.app ?? null}
        initialStatus={dialog?.status}
        resumes={resumes}
        onSave={save}
        onDelete={remove}
        onResumesChanged={loadResumes}
      />
    </div>
  );
}

function Stat({
  label, value, note, alert, onClick,
}: { label: string; value: React.ReactNode; note: string; alert?: boolean; onClick?: () => void }) {
  const body = (
    <>
      <dt className="eyebrow">{label}</dt>
      <dd className={cn("mt-2 text-[28px] leading-none tracking-[-0.02em] tabular-nums first-letter:uppercase", alert ? "text-sky-700" : "text-slate-900")}>
        {value}
      </dd>
      <dd className="mt-2 truncate text-sm text-slate-500">{note}</dd>
    </>
  );
  const cls = "border-l border-slate-300 pl-4 pr-3 text-left";
  return onClick ? (
    <div className={cls}>
      <button type="button" onClick={onClick} className="w-full text-left transition-opacity hover:opacity-70">
        {body}
      </button>
    </div>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function Column({
  status, items, searching, onAdd, children,
}: { status: ApplicationStatus; items: JobApplication[]; searching: boolean; onAdd: () => void; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const meta = STATUS_META[status];
  return (
    <section
      ref={setNodeRef}
      aria-label={`${meta.label}, ${items.length}`}
      className={cn(
        "flex w-[82vw] max-w-[320px] shrink-0 snap-start flex-col rounded-2xl bg-slate-100/80 p-2 transition-colors xl:w-auto xl:max-w-none",
        isOver && "bg-slate-200/70"
      )}
    >
      <header className="flex items-center gap-2 px-2 py-2">
        <span className={cn("size-2 rounded-full", meta.dot)} />
        <h2 className="text-sm text-slate-900">{meta.label}</h2>
        <span className="text-sm tabular-nums text-slate-500">{items.length}</span>
        <button
          type="button"
          onClick={onAdd}
          aria-label={`Add a job to ${meta.label}`}
          className="ml-auto rounded-full p-1.5 text-slate-500 transition-colors hover:bg-white hover:text-slate-900"
        >
          <Plus className="size-4" />
        </button>
      </header>
      <SortableContext items={items.map((i) => i._id)} strategy={verticalListSortingStrategy}>
        <div className="flex min-h-[8rem] flex-1 flex-col gap-2">
          {children}
          {items.length === 0 && (
            <p className="px-3 py-8 text-center text-xs text-slate-500">{searching ? "No matches" : meta.hint}</p>
          )}
        </div>
      </SortableContext>
    </section>
  );
}

function SortableCard({ app, resumeTitle, onOpen }: { app: JobApplication; resumeTitle?: string; onOpen: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: app._id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...attributes}
      {...listeners}
      onClick={onOpen}
      onKeyDown={(e) => {
        // Enter opens; Space picks the card up, arrows move it.
        if (e.key === "Enter" && !isDragging) onOpen();
        else listeners?.onKeyDown?.(e);
      }}
      aria-label={`${app.role} at ${app.company}. Press Enter to open, Space to move.`}
      className={cn(
        "cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/40",
        isDragging && "opacity-30"
      )}
    >
      <Card app={app} resumeTitle={resumeTitle} />
    </div>
  );
}

function Card({ app, resumeTitle, lifted }: { app: JobApplication; resumeTitle?: string; lifted?: boolean }) {
  const due = app.followUpAt && app.status !== "rejected" ? daysUntil(app.followUpAt) : null;
  return (
    <article
      className={cn(
        "select-none rounded-xl border border-slate-200 bg-white p-3.5 transition-[border-color,box-shadow]",
        lifted ? "rotate-2 cursor-grabbing shadow-[0_18px_40px_-12px_rgba(42,28,16,0.35)]" : "hover:border-slate-400"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-medium text-slate-900">{app.role}</h3>
          <p className="truncate text-sm text-slate-500">{app.company}</p>
        </div>
        {app.matchScore !== null && (
          <span title="Keyword match" className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs tabular-nums text-slate-700">
            {app.matchScore}%
          </span>
        )}
      </div>
      {(app.location || app.salary) && (
        <p className="mt-2 truncate text-xs text-slate-500">{[app.location, app.salary].filter(Boolean).join(" · ")}</p>
      )}
      {(resumeTitle || due !== null) && (
        <div className="mt-3 flex items-center justify-between gap-2 text-xs text-slate-500">
          {resumeTitle ? (
            <span className="flex min-w-0 items-center gap-1">
              <FileText className="size-3 shrink-0" /> <span className="truncate">{resumeTitle}</span>
            </span>
          ) : (
            <span />
          )}
          {due !== null && (
            <span className={cn("flex shrink-0 items-center gap-1", due <= 0 && "font-medium text-sky-700")}>
              <Bell className="size-3" /> {relativeDay(app.followUpAt)}
            </span>
          )}
        </div>
      )}
    </article>
  );
}

function Empty({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="mt-12 grid items-center gap-10 rounded-2xl border border-slate-200 bg-white p-8 md:grid-cols-2 md:p-12">
      <div>
        <h2 className="text-2xl tracking-[-0.02em]">Start with one job you like.</h2>
        <p className="mt-3 max-w-md text-slate-600">
          Save it here, link the resume you&apos;ll send, and drag it along as things move. You&apos;ll see what to follow up on
          and which resumes get interviews.
        </p>
        <Button className="mt-6" onClick={onAdd}>
          <Plus className="size-4" /> Add your first job
        </Button>
      </div>
      <div aria-hidden className="grid grid-cols-3 gap-2">
        {(["saved", "applied", "interview"] as const).map((s, i) => (
          <div key={s} className="space-y-2 rounded-xl bg-slate-100/80 p-2">
            <p className="flex items-center gap-1.5 px-1 text-xs text-slate-500">
              <span className={cn("size-1.5 rounded-full", STATUS_META[s].dot)} /> {STATUS_META[s].label}
            </p>
            {Array.from({ length: 3 - i }, (_, k) => (
              <div key={k} className="space-y-1.5 rounded-lg border border-slate-200 bg-white p-2.5">
                <div className="h-1.5 w-3/4 rounded-full bg-slate-300" />
                <div className="h-1.5 w-1/2 rounded-full bg-slate-200" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
