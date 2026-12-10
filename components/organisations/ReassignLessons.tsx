"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { day, londonDateOf, time } from "@/lib/organisations/format";
import { apiError, readJson } from "@/lib/organisations/http";
import {
  REASSIGN_ERROR_TEXT,
  REASSIGN_REFRESH_CODES,
  assignedText,
  lessonLength,
  packageText,
  reasonText,
  statusText,
  type LessonToReassign,
  type ReassignMember,
} from "@/lib/organisations/reassign";

const label = "text-xs font-bold uppercase tracking-[0.5px] text-ink-secondary";
const select = "focus-ring w-full rounded-xl border border-border bg-white px-3 py-2.5 text-base text-ink sm:w-64 sm:text-sm";

export interface ReassignLessonsProps {
  organisationId: string;
  items: LessonToReassign[];
  members: ReassignMember[];
}

type Note = { ok: boolean; text: string };

/**
 * Lessons paid with the school's hours whose instructor left (ADR-091) or
 * whose seat is paused (ADR-109), soonest first, each saying which.
 * Each can be given to one current instructor; the API checks they teach it,
 * in the hours' car, and are free then, and says why not.
 */
export default function ReassignLessons({ organisationId, items, members }: ReassignLessonsProps) {
  const router = useRouter();
  const [rows, setRows] = useState<LessonToReassign[]>(items);
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, Note>>({});
  const [done, setDone] = useState<string | null>(null);

  async function assign(lesson: LessonToReassign) {
    const to = members.find((m) => m.instructor_id === chosen[lesson.booking_id]);
    if (!to || busy) return;
    setBusy(lesson.booking_id);
    setDone(null);
    setNotes((n) => {
      const rest = { ...n };
      delete rest[lesson.booking_id];
      return rest;
    });
    try {
      const response = await fetch(`/organisations/api/lessons-to-reassign/${lesson.booking_id}/assign`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ instructor_id: to.instructor_id, organisation_id: organisationId }),
      });
      const body = await readJson(response);
      if (!response.ok) {
        const info = apiError(body, response.status, "Could not give the lesson to them.");
        setNotes((n) => ({ ...n, [lesson.booking_id]: { ok: false, text: (info.code && REASSIGN_ERROR_TEXT[info.code]) || info.message } }));
        if (info.code && REASSIGN_REFRESH_CODES.has(info.code)) router.refresh();
        return;
      }
      setRows((list) => list.filter((r) => r.booking_id !== lesson.booking_id));
      setDone(assignedText(lesson, to));
      router.refresh();
    } catch {
      setNotes((n) => ({ ...n, [lesson.booking_id]: { ok: false, text: "Could not reach the server. Check your connection." } }));
    } finally {
      setBusy(null);
    }
  }

  return (
    <section aria-labelledby="reassign-heading" className="space-y-4">
      <h2 id="reassign-heading" className="font-display text-xl text-ink">
        Waiting for a new instructor {rows.length ? <span className="text-ink-secondary">({rows.length})</span> : null}
      </h2>
      {done ? (
        <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900">
          {done}
        </p>
      ) : null}
      {rows.length ? (
        <ul className="space-y-3">
          {rows.map((lesson) => {
            const note = notes[lesson.booking_id];
            const pkg = packageText(lesson.package);
            const learner = lesson.learner_first_name ?? "Learner";
            const why = reasonText(lesson);
            const paused = lesson.reason === "seat_paused";
            return (
              <li key={lesson.booking_id} className="rounded-2xl border border-border bg-white p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-ink">
                      {learner}
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          paused ? "bg-amber-50 text-amber-900 ring-1 ring-amber-300" : "bg-canvas text-ink-secondary"
                        }`}
                      >
                        {why.tag}
                      </span>
                    </p>
                    <p className="mt-0.5 font-display text-2xl text-ink">
                      {day(londonDateOf(lesson.starts_at))}, {time(lesson.starts_at)}–{time(lesson.ends_at)}
                    </p>
                    <p className="mt-1 text-sm text-ink-secondary">
                      {[lessonLength(lesson.minutes), lesson.pickup_district ? `pickup in ${lesson.pickup_district}` : null, pkg]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    <p className="mt-1 text-xs text-ink-secondary">
                      {statusText(lesson.status)}
                      {lesson.former_instructor_first_name ? ` · ${paused ? "with" : "was with"} ${lesson.former_instructor_first_name}` : ""}
                    </p>
                    <p className="mt-1 text-xs text-ink-secondary">{why.detail}</p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-end gap-3">
                  <label className="flex flex-col gap-1.5">
                    <span className={label}>New instructor</span>
                    <select
                      className={select}
                      value={chosen[lesson.booking_id] ?? ""}
                      disabled={busy !== null || !members.length}
                      onChange={(e) => setChosen((c) => ({ ...c, [lesson.booking_id]: e.target.value }))}
                      aria-label={`New instructor for ${learner}'s lesson`}
                    >
                      <option value="">Choose…</option>
                      {members.map((m) => (
                        <option key={m.instructor_id} value={m.instructor_id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={() => assign(lesson)}
                    disabled={busy !== null || !chosen[lesson.booking_id]}
                    className="focus-ring inline-flex min-h-11 items-center justify-center rounded-full bg-racing-green px-5 text-sm font-bold text-white disabled:opacity-60"
                  >
                    {busy === lesson.booking_id ? "Giving…" : "Give lesson"}
                  </button>
                </div>
                {note ? (
                  <p role="alert" className="mt-3 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800">
                    {note.text}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-2xl border border-border bg-white p-8 text-center text-sm text-ink-secondary">
          Nothing to reassign. When an instructor leaves your school, or their seat is paused, any lessons still to come
          that were paid with your hours appear here.
        </p>
      )}
      {rows.length && !members.length ? (
        <p className="text-sm text-ink-secondary">Your school has no instructors who can take lessons right now.</p>
      ) : null}
    </section>
  );
}
