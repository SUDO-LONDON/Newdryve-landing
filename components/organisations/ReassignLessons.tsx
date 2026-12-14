"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { day, londonDateOf, time } from "@/lib/organisations/format";
import { apiError, readJson } from "@/lib/organisations/http";
import { Card, EmptyCopy, Notice, Pill, Select, StatusPill } from "@/components/organisations/ui";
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
      <h2 id="reassign-heading" className="font-heading text-xl leading-tight tracking-[-0.02em]">
        Waiting for a new instructor {rows.length ? <span className="text-fg2">({rows.length})</span> : null}
      </h2>
      {done ? (
        <Notice tone="mint" icon="check" role="status">
          <p className="font-semibold">{done}</p>
        </Notice>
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
              <Card as="li" key={lesson.booking_id}>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[15px] font-semibold leading-[21px]">{learner}</p>
                  <StatusPill label={why.tag} tone={paused ? "amber" : "grey"} />
                </div>
                <p className="mt-1 font-heading text-2xl leading-tight tracking-[-0.02em]">
                  {day(londonDateOf(lesson.starts_at))}, {time(lesson.starts_at)} to {time(lesson.ends_at)}
                </p>
                <p className="mt-1 text-[15px] leading-[21px] text-fg2">
                  {[lessonLength(lesson.minutes), lesson.pickup_district ? `pickup in ${lesson.pickup_district}` : null, pkg]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <p className="mt-1 text-sm leading-5 text-fg2">
                  {statusText(lesson.status)}
                  {lesson.former_instructor_first_name ? ` · ${paused ? "with" : "was with"} ${lesson.former_instructor_first_name}` : ""}
                </p>
                <p className="mt-1 text-sm leading-5 text-fg2">{why.detail}</p>
                <div className="mt-4 flex flex-wrap items-end gap-3">
                  <Select
                    label="New instructor"
                    className="w-full sm:w-64"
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
                  </Select>
                  <Pill onClick={() => assign(lesson)} disabled={busy !== null || !chosen[lesson.booking_id]}>
                    {busy === lesson.booking_id ? "Giving…" : "Give lesson"}
                  </Pill>
                </div>
                {note ? (
                  <Notice tone="red" icon="alert" className="mt-3">
                    <p>{note.text}</p>
                  </Notice>
                ) : null}
              </Card>
            );
          })}
        </ul>
      ) : (
        <Card as="div">
          <EmptyCopy
            icon="sync"
            title="Nothing to reassign"
            body="When an instructor leaves your school, or their seat is paused, any lessons still to come that were paid with your hours appear here."
          />
        </Card>
      )}
      {rows.length && !members.length ? (
        <p className="text-sm leading-5 text-fg2">Your school has no instructors who can take lessons right now.</p>
      ) : null}
    </section>
  );
}
