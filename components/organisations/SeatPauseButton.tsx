"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { MemberSeat } from "@/lib/ops/types";
import { apiError, readJson, type ApiErrorInfo } from "@/lib/organisations/http";

const count = (value: unknown): number => (typeof value === "number" && Number.isInteger(value) && value > 0 ? value : 0);
const n = (total: number, one: string, many: string) => `${total} ${total === 1 ? one : many}`;

/**
 * The second question, when the API held the pause back because lessons or
 * desk holds fall before it would end (409 `seat_pause_has_lessons`, Newdryve
 * #807): the counts and what happens to each, in the words of the API's
 * contract. Lessons paid with the school's hours go on its list to give to
 * another instructor, every other lesson stays with the instructor, desk
 * holds are let go, and nothing is cancelled. Without usable counts it is the
 * API's own sentence.
 */
function lessonsQuestion(info: ApiErrorInfo, instructorName: string): string {
  const lessons = info.details?.lessons;
  const counts = lessons && typeof lessons === "object" ? (lessons as Record<string, unknown>) : {};
  const total = count(counts.total);
  const holds = count(counts.desk_holds);
  const ask = `Pause ${instructorName}'s seat anyway?`;
  if (!total && !holds) return `${info.message}\n\n${ask}`;
  const schoolHours = Math.min(count(counts.school_hours), total);
  const other = total - schoolHours;
  const pausedUntil = typeof info.details?.paused_until === "string" ? new Date(info.details.paused_until) : null;
  const until =
    pausedUntil && Number.isFinite(pausedUntil.getTime())
      ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/London" }).format(pausedUntil)
      : "";
  const parts: string[] = [];
  if (total) {
    parts.push(
      `${instructorName} has ${n(total, "lesson", "lessons")} booked before ${until ? `${until}, when the pause would end` : "the pause would end"}.`
    );
    if (schoolHours) {
      parts.push(
        `${n(schoolHours, "lesson", "lessons")} paid with your school's hours ${schoolHours === 1 ? "goes" : "go"} on your school's list to give to another instructor while the seat is paused.`
      );
      if (other) parts.push(`${n(other, "other lesson stays", "other lessons stay")} booked with ${instructorName}.`);
    } else {
      parts.push(`${total === 1 ? "It stays" : "They stay"} booked with ${instructorName}.`);
    }
  }
  if (holds) parts.push(`${n(holds, "held time", "held times")} would be let go.`);
  parts.push("Nothing is cancelled.");
  return `${parts.join(" ")}\n\n${ask}`;
}

/**
 * "Pause seat for 1 month" or "Resume" for one instructor, behind a confirm
 * (Newdryve ADR-060). The school has no membership of its own; each
 * instructor holds a seat. A paused seat stays linked to the school, is not
 * listed or bookable through it, is charged nothing for the month, and
 * resumes by itself. The instructor can also pause or resume it in the app.
 *
 * A pause that would touch lessons or desk holds is asked twice (Newdryve
 * #807): the API answers the first with 409 `seat_pause_has_lessons` and
 * pauses nothing, and the pause goes again with `confirm_lessons: true` only
 * after the admin has read what happens to them.
 */
export default function SeatPauseButton({
  endpoint,
  seat,
  instructorName,
}: {
  /** `/organisations/api/members/:id/seat`, with `?organisation_id=` when needed; `/pause` or `/resume` is added. */
  endpoint: string;
  seat: MemberSeat;
  instructorName: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const paused = seat.status === "paused";
  // One change at a time, whatever the button's state says at the click.
  const sending = useRef(false);

  async function change() {
    if (sending.current) return;
    const ok = window.confirm(
      paused
        ? `Resume ${instructorName}'s seat now?\n\nThey are listed and bookable through your school again, and its fees for them start again from this week.`
        : `Pause ${instructorName}'s seat for 1 month?\n\n` +
            "They stay linked to your school, but learners can't find or book them through it, and they are not charged " +
            "for that month. It resumes by itself after a month; you or they can resume it sooner."
    );
    if (!ok) return;
    sending.current = true;
    setBusy(true);
    setError(null);
    const [path, query] = endpoint.split("?");
    const url = `${path}/${paused ? "resume" : "pause"}${query ? `?${query}` : ""}`;
    const failure = async (response: Response) =>
      response.ok ? null : apiError(await readJson(response), response.status, "Could not change that seat.");
    try {
      // Resume, and a pause with nothing booked, are one request with no body.
      let info = await failure(await fetch(url, { method: "POST" }));
      if (!paused && info?.code === "seat_pause_has_lessons") {
        if (!window.confirm(lessonsQuestion(info, instructorName))) return;
        info = await failure(
          await fetch(url, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ confirm_lessons: true }),
          })
        );
      }
      if (info) {
        throw new Error(
          info.code === "seat_already_paused" || info.code === "seat_not_paused"
            ? "That seat was changed meanwhile. Refresh to see it."
            : info.status === 404
              ? `${instructorName} is no longer a member. Refresh to see the current list.`
              : info.message
        );
      }
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not change that seat.");
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={() => void change()}
        disabled={busy}
        aria-label={paused ? `Resume ${instructorName}'s seat` : `Pause ${instructorName}'s seat for 1 month`}
        className="focus-ring inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold text-ink hover:bg-blush-surface disabled:opacity-60"
      >
        {busy ? "Saving…" : paused ? "Resume" : "Pause seat for 1 month"}
      </button>
      {error ? (
        <span role="alert" className="max-w-56 text-right text-xs text-rose-800">
          {error}
        </span>
      ) : null}
    </span>
  );
}
