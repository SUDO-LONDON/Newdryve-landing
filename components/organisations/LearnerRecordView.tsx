"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Card, CardHeader, EmptyCopy, IconButton, KV, Notice, Pill, Row, Segmented, StatusPill, TextArea, useConfirm } from "@/components/organisations/ui";
import { call, errorMessage } from "@/lib/organisations/call";
import { nationalMobile } from "@/lib/organisations/desk";
import { day, gbp, londonDateOf, longDate, time } from "@/lib/organisations/format";
import { NOTE_KINDS, lessonStatus, splitLessons, words, type LearnerLesson, type LearnerNote, type LearnerRecord, type NoteKind } from "@/lib/organisations/learner-record";

const LINK = "underline underline-offset-4";
/** "Tue 1 Dec 2026, 10:00am" */
const when = (iso: string) => `${day(londonDateOf(iso))} ${londonDateOf(iso).slice(0, 4)}, ${time(iso)}`;

/** The rows that have an answer, or one line saying there are none. */
function Facts({ rows, none }: { rows: Array<[string, ReactNode]>; none?: string }) {
  const known = rows.filter(([, value]) => Boolean(value));
  if (!known.length) return none ? <p className="text-sm text-fg2">{none}</p> : null;
  return <>{known.map(([label, value], i) => <KV key={label} label={label} value={value} first={i === 0} />)}</>;
}

function Lesson({ lesson, first }: { lesson: LearnerLesson; first: boolean }) {
  const status = lessonStatus(lesson.status);
  const paid = lesson.paid_with_hours
    ? "Paid with hours"
    : lesson.paid_pence
      ? `${gbp(lesson.paid_pence)} paid`
      : lesson.price_pence !== undefined && !lesson.status.includes("cancelled")
        ? `${gbp(lesson.price_pence)}${lesson.status === "completed" ? ", no payment recorded" : ""}`
        : null;
  return (
    <Row
      first={first}
      title={when(lesson.starts_at)}
      sub={
        <>
          <span className="block">{[`With ${lesson.instructor_name}`, `until ${time(lesson.ends_at)}`, lesson.lesson_type].filter(Boolean).join(", ")}</span>
          {lesson.pickup_address ? <span className="block [overflow-wrap:anywhere]">Pickup: {lesson.pickup_address}</span> : null}
          {paid ? <span className="block">{paid}</span> : null}
          {lesson.cancellation_reason ? <span className="block [overflow-wrap:anywhere]">Reason: {lesson.cancellation_reason}</span> : null}
          {lesson.instructor_note ? <span className="block whitespace-pre-line [overflow-wrap:anywhere]">Instructor&apos;s note: {lesson.instructor_note}</span> : null}
        </>
      }
      right={<StatusPill label={status.label} tone={status.tone} />}
    />
  );
}

/** What the office wrote: add one, or take one back. */
function Notes({ learnerKey, initial }: { learnerKey: string; initial: LearnerNote[] }) {
  const [notes, setNotes] = useState(initial);
  const [kind, setKind] = useState<NoteKind>("note");
  const [body, setBody] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ask, confirmBox] = useConfirm();

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!body.trim() || saving) return;
    setSaving(true);
    setError(null);
    try {
      const { note } = await call<{ note: LearnerNote }>("/organisations/api/desk/learner-notes", { method: "POST", body: { key: learnerKey, kind, body: body.trim() } });
      setNotes((all) => [note, ...all]);
      setBody("");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  async function remove(note: LearnerNote) {
    if (!(await ask({ title: "Delete this note?", body: "It can't be brought back.", yes: "Delete", danger: true }))) return;
    setError(null);
    try {
      await call(`/organisations/api/desk/learner-notes/${encodeURIComponent(note.id)}`, { method: "DELETE" });
      setNotes((all) => all.filter((n) => n.id !== note.id));
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <Card aria-labelledby="notes-heading">
      <CardHeader id="notes-heading" title="Notes" note="Only your school's office sees these" />
      <form onSubmit={save} className="mt-4 space-y-3">
        <Segmented label="What it is" options={NOTE_KINDS} value={kind} onChange={setKind} />
        <TextArea
          label={kind === "note" ? "Add a note" : kind === "call" ? "What was said on the call" : "What the email said"}
          value={body}
          maxLength={4000}
          onChange={(e) => setBody(e.target.value)}
        />
        <Pill type="submit" small busy={saving} disabled={!body.trim()}>{saving ? "Saving…" : "Save"}</Pill>
      </form>
      {error ? <Notice tone="red" icon="alert" className="mt-3">{error}</Notice> : null}
      {notes.length ? (
        <ul aria-label="Notes" className="mt-4">
          {notes.map((n) => (
            <li key={n.id} className="flex items-start gap-3 border-t-[1.5px] border-line py-3">
              <div className="min-w-0 flex-1">
                <p className="whitespace-pre-line text-[15px] leading-[21px] [overflow-wrap:anywhere]">{n.body}</p>
                <p className="mt-1 text-sm text-fg2">
                  {[NOTE_KINDS.find((k) => k.value === n.kind)?.label, when(n.created_at), n.author_name].filter(Boolean).join(", ")}
                </p>
              </div>
              {n.can_delete ? <IconButton icon="trash" tone="plain" label="Delete this note" onClick={() => remove(n)} /> : null}
            </li>
          ))}
        </ul>
      ) : null}
      {confirmBox}
    </Card>
  );
}

/**
 * One learner's whole record (Newdryve ADR-136): who they are and how to
 * reach them, every lesson with the school, their hours, what Newdryve sent
 * them, what they asked on the website, and the office's notes.
 */
export default function LearnerRecordView({ record, now }: { record: LearnerRecord; now: number }) {
  const { learner, about, hours, messages, enquiries } = record;
  const { ahead, past } = splitLessons(record.lessons, now);
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
      <div className="space-y-4">
        <Card aria-labelledby="details-heading">
          <CardHeader id="details-heading" title="Details" />
          <div className="mt-2">
            <Facts
              none="No details yet."
              rows={[
                ["Mobile", learner.phone_e164 ? <a className={LINK} href={`tel:${learner.phone_e164}`}>{nationalMobile(learner.phone_e164)}</a> : null],
                ["Email", learner.email ? <a className={`${LINK} [overflow-wrap:anywhere]`} href={`mailto:${learner.email}`}>{learner.email}</a> : null],
                ["Home address", learner.home_address],
                ["Usual pickup", learner.pickup_address !== learner.home_address ? learner.pickup_address : null],
                ["Postcode", learner.pickup_postcode],
                ["Age", learner.age],
                ["Gearbox", words(learner.transmission)],
                [learner.has_account ? "Joined Newdryve" : "Added", learner.since ? longDate(learner.since) : null],
                ["App account", learner.has_account ? null : "Not yet"],
              ]}
            />
          </div>
        </Card>

        {about ? (
          <Card aria-labelledby="about-heading">
            <CardHeader id="about-heading" title="About them" />
            <div className="mt-2">
              <Facts
                none="They haven't filled this in."
                rows={[
                  ["Experience", words(about.experience)],
                  ["Main goal", words(about.goal)],
                  ["Feels about driving", words(about.confidence)],
                  ["Lesson times", about.lesson_times.map(words).join(", ")],
                  ["Test centres", about.test_centres.join(", ")],
                  ["Theory test passed", about.theory_passed_on ? longDate(about.theory_passed_on) : null],
                  ["Languages", about.languages.join(", ")],
                  ["In their words", about.about_me ? <span className="whitespace-pre-line [overflow-wrap:anywhere]">{about.about_me}</span> : null],
                ]}
              />
            </div>
          </Card>
        ) : null}

        <Card aria-labelledby="hours-heading">
          <CardHeader id="hours-heading" title="Hours" />
          <div className="mt-2">
            {hours.length ? hours.map((h, i) => (
              <Row
                key={h.id}
                first={i === 0}
                title={h.name}
                sub={[
                  `Sold ${longDate(h.sold_on)}`,
                  h.price_pence !== undefined && h.price_pence !== null ? gbp(h.price_pence) : null,
                  h.expires_at && h.state === "active" ? `use by ${longDate(h.expires_at)}` : null,
                ].filter(Boolean).join(", ")}
                right={h.state === "active" ? `${h.hours_left_label} left` : words(h.state)}
              />
            )) : <p className="text-sm text-fg2">No hours sold to them by the school.</p>}
          </div>
        </Card>
      </div>

      <div className="space-y-4">
        <Notes learnerKey={learner.key} initial={record.notes} />

        <Card aria-labelledby="lessons-heading">
          <CardHeader id="lessons-heading" title="Lessons" note={record.lessons.length ? `${ahead.length} to come, ${past.length} before` : undefined} />
          {record.lessons.length ? (
            <div className="mt-3 space-y-4">
              {ahead.length ? (
                <section aria-label="Lessons to come">
                  <h3 className="text-[15px] font-semibold text-fg2">To come</h3>
                  {ahead.map((l, i) => <Lesson key={l.id} lesson={l} first={i === 0} />)}
                </section>
              ) : null}
              {past.length ? (
                <section aria-label="Lesson history">
                  <h3 className="text-[15px] font-semibold text-fg2">History</h3>
                  {past.map((l, i) => <Lesson key={l.id} lesson={l} first={i === 0} />)}
                </section>
              ) : null}
            </div>
          ) : <EmptyCopy icon="calendar" title="No lessons yet" />}
        </Card>

        <Card aria-labelledby="messages-heading">
          <CardHeader id="messages-heading" title="Messages from Newdryve" />
          <div className="mt-2">
            {messages.length ? messages.map((m, i) => (
              <Row key={m.id} first={i === 0} title={m.title} sub={[words(m.channel), when(m.at)].join(", ")} right={m.status === "failed" || m.status === "undelivered" ? <StatusPill label="Not delivered" tone="red" /> : null} />
            )) : <p className="text-sm text-fg2">Nothing sent about their lessons with you yet.</p>}
          </div>
        </Card>

        {enquiries?.length ? (
          <Card aria-labelledby="enquiries-heading">
            <CardHeader id="enquiries-heading" title="Website enquiries" />
            <div className="mt-2">
              {enquiries.map((e, i) => (
                <Row key={e.id} first={i === 0} title={e.topic || "Enquiry"} sub={<><span className="block">{when(e.created_at)}</span>{e.message ? <span className="block whitespace-pre-line [overflow-wrap:anywhere]">{e.message}</span> : null}</>} />
              ))}
            </div>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
