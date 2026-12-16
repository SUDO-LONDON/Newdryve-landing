"use client";

import { useState } from "react";
import { Field, Notice, Pill, TextButton } from "@/components/organisations/ui";
import { call, errorMessage } from "@/lib/organisations/call";

/**
 * An instructor's Google Calendar event, as a lesson booked outside Newdryve:
 * the office marks it Cancelled (deleted in Google, the time freed) or
 * Rescheduled (moved to one of the instructor's next free times, or a time on
 * a day picked). The instructor is told; the learner is texted when their
 * mobile is typed (Newdryve ADR-120).
 */

interface FreeTime {
  starts_at: string;
  ends_at: string;
  when_label: string;
}

interface FreeTimes {
  event: { instructor_first_name: string; when_label: string };
  slots: FreeTime[];
}

interface Changed {
  instructor_first_name: string;
  instructor_told: boolean;
  learner_texted: boolean | null;
  new_when_label?: string;
}

const SHOWN = 5;

export function doneText(outcome: "cancelled" | "rescheduled", answer: Changed): string {
  const instructor = answer.instructor_first_name || "the instructor";
  const first = outcome === "rescheduled" ? `Moved to ${answer.new_when_label ?? "the new time"}.` : "Cancelled. The time is free now.";
  const told = answer.instructor_told ? ` ${instructor} has been told.` : ` We couldn't reach ${instructor}, so let them know.`;
  const texted = answer.learner_texted === true ? " The learner has been texted." : answer.learner_texted === false ? " The text to the learner didn't send, so ring them." : "";
  return `${first}${told}${texted}`;
}

export default function GoogleEventActions({ blockId, onDone }: { blockId: string; onDone: (text: string) => void }) {
  const [mode, setMode] = useState<"cancel" | "move" | null>(null);
  const [mobile, setMobile] = useState("");
  const [day, setDay] = useState("");
  const [times, setTimes] = useState<FreeTime[] | null>(null);
  const [instructor, setInstructor] = useState("the instructor");
  const [picked, setPicked] = useState<FreeTime | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const base = `/organisations/api/desk/google-blocks/${encodeURIComponent(blockId)}`;

  async function loadTimes(opts: { date?: string; after?: string } = {}) {
    setLoading(true);
    setError(null);
    try {
      const query = new URLSearchParams({ limit: String(SHOWN) });
      if (opts.date) query.set("date", opts.date);
      if (opts.after) query.set("after", opts.after);
      const found = await call<FreeTimes>(`${base}/free-times?${query}`);
      setInstructor(found.event.instructor_first_name || "the instructor");
      setTimes(found.slots ?? []);
      setPicked(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  async function submit() {
    if (mode === "move" && !picked) return;
    setBusy(true);
    setError(null);
    const learner = mobile.trim() ? { learner_mobile: mobile.trim() } : {};
    try {
      if (mode === "move") {
        const answer = await call<Changed>(`${base}/reschedule`, { method: "POST", body: { ...learner, starts_at: picked!.starts_at } });
        onDone(doneText("rescheduled", answer));
      } else {
        const answer = await call<Changed>(`${base}/cancel`, { method: "POST", body: learner });
        onDone(doneText("cancelled", answer));
      }
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  if (!mode) {
    return (
      <div className="space-y-2 pt-1">
        <p className="text-[13px] leading-[18px] text-fg2">A lesson booked outside Newdryve? Mark what happened and we&apos;ll change it in the instructor&apos;s Google Calendar.</p>
        <div className="flex flex-wrap gap-2">
          <Pill small variant="danger" onClick={() => setMode("cancel")}>Cancelled</Pill>
          <Pill small variant="secondary" icon="calendar" onClick={() => { setMode("move"); if (times === null) void loadTimes(); }}>Rescheduled</Pill>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 pt-1">
      {mode === "move" ? (
        <div className="space-y-2">
          <p className="text-[15px] font-semibold">{day ? `${instructor}'s free times that day` : `${instructor}'s next free times`}</p>
          {loading ? <p className="text-[15px] text-fg2">Finding free times…</p> : null}
          {!loading && times && !times.length ? <p className="text-[15px] text-fg2">No free time{day ? " that day" : " in the next four weeks"}. Pick another day.</p> : null}
          {!loading && times?.length ? (
            <div role="radiogroup" aria-label="New time" className="flex flex-wrap gap-2">
              {times.map((slot) => (
                <Pill
                  key={slot.starts_at}
                  small
                  role="radio"
                  aria-checked={picked?.starts_at === slot.starts_at}
                  variant={picked?.starts_at === slot.starts_at ? "primary" : "secondary"}
                  onClick={() => setPicked(slot)}
                >
                  {slot.when_label}
                </Pill>
              ))}
            </div>
          ) : null}
          <div className="flex flex-wrap items-end gap-3">
            <Field
              compact
              type="date"
              label="Another day"
              value={day}
              onChange={(e) => { setDay(e.target.value); if (e.target.value) void loadTimes({ date: e.target.value }); }}
              className="w-44"
            />
            {times && times.length >= SHOWN ? (
              <TextButton onClick={() => void loadTimes({ date: day || undefined, after: times[times.length - 1]!.starts_at })}>Later times</TextButton>
            ) : null}
          </div>
        </div>
      ) : null}
      <Field
        compact
        type="tel"
        label="Learner's mobile"
        optional
        inputMode="tel"
        autoComplete="off"
        value={mobile}
        onChange={(e) => setMobile(e.target.value)}
        help={mode === "move" ? "We'll text them the new time." : "We'll text them that it's cancelled."}
      />
      {error ? <Notice tone="red" icon="alert" role="alert">{error}</Notice> : null}
      <div className="flex flex-wrap gap-2">
        <Pill small variant={mode === "cancel" ? "danger" : "primary"} busy={busy} disabled={busy || (mode === "move" && !picked)} onClick={submit}>
          {busy ? "Saving…" : mode === "cancel" ? "Cancel it" : picked ? `Move to ${picked.when_label}` : "Pick a time"}
        </Pill>
        <TextButton disabled={busy} onClick={() => { setMode(null); setError(null); }}>Back</TextButton>
      </div>
    </div>
  );
}
