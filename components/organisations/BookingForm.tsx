"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Field, Notice, Pill, Segmented, Select } from "@/components/organisations/ui";
import { call, errorMessage, retryKey } from "@/lib/organisations/call";
import { day, time } from "@/lib/organisations/format";
import {
  LESSON_TYPE_LABELS,
  nationalMobile,
  ukMobile,
  type DeskHoldMade,
  type DeskLearner,
  type DeskPackagesResponse,
  type DeskSchool,
} from "@/lib/organisations/desk";
import type { PaidWith } from "@/components/organisations/DeskBoard";

/** A free half hour clicked on the calendar: the day, the time and who could take it. */
export interface CalendarSlot {
  date: string;
  starts_at: string;
  /** The instructors free then, in the calendar's order; the first is chosen. */
  instructors: Array<{ id: string; name: string }>;
}

/**
 * Holding a time clicked on the calendar (ADR-109): the caller (someone new,
 * or one of the school's learners), the lesson and how they're paying, then a
 * confirm step. The API checks the time again and texts the caller a link.
 */
export default function BookingForm({
  school,
  slot,
  learners,
  onHeld,
  onCancel,
}: {
  school: DeskSchool;
  slot: CalendarSlot;
  learners: DeskLearner[];
  onHeld: (made: DeskHoldMade) => void;
  onCancel: () => void;
}) {
  const codes = school.lesson_type_codes.length ? school.lesson_type_codes : ["1h"];
  const [instructorId, setInstructorId] = useState(slot.instructors[0]?.id ?? "");
  const [learnerKey, setLearnerKey] = useState("");
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [mobileError, setMobileError] = useState<string | null>(null);
  const [postcode, setPostcode] = useState("");
  const [lessonType, setLessonType] = useState(codes[0]!);
  const [transmission, setTransmission] = useState<"manual" | "auto" | null>(null);
  const [paying, setPaying] = useState<DeskPackagesResponse>({ packages: [], balances: [] });
  const [paidWith, setPaidWith] = useState<PaidWith>("card");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const instructor = school.instructors.find((i) => i.id === instructorId);
  const gearboxes = (instructor?.transmissions ?? []).filter((t): t is "manual" | "auto" => t === "manual" || t === "auto");
  const gearbox = transmission && gearboxes.includes(transmission) ? transmission : gearboxes.length === 1 ? gearboxes[0]! : null;
  const phone = ukMobile(mobile);
  const instructorName = slot.instructors.find((i) => i.id === instructorId)?.name ?? instructor?.first_name ?? "";
  const known = useMemo(() => learners.filter((l) => l.phone_e164), [learners]);

  // How they could pay, once there is a mobile to look up their hours by.
  useEffect(() => {
    if (!phone) return;
    let gone = false;
    call<DeskPackagesResponse>(`/organisations/api/desk/packages?phone=${encodeURIComponent(phone)}`)
      .then((data) => { if (!gone) setPaying({ packages: data.packages ?? [], balances: data.balances ?? [] }); })
      .catch(() => {});
    return () => { gone = true; };
  }, [phone]);

  function choose(key: string) {
    setLearnerKey(key);
    const learner = known.find((l) => l.key === key);
    if (!learner) return;
    setName(learner.name);
    setMobile(nationalMobile(learner.phone_e164));
    setPostcode(learner.pickup_postcode ?? "");
    setTransmission(learner.transmission);
    setPaidWith("card");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!phone) {
      setMobileError("Type a UK mobile, like 07700 900123.");
      return;
    }
    setMobileError(null);
    const when = `${day(slot.date)}, ${time(slot.starts_at)}`;
    if (!window.confirm(`Hold ${when} with ${instructorName} for ${name.trim()}? We text them a link to confirm.`)) return;
    setBusy(true);
    setError(null);
    try {
      const made = await call<DeskHoldMade>("/organisations/api/desk/holds", {
        method: "POST",
        idempotencyKey: retryKey("calendar-hold"),
        body: {
          lesson_type_code: lessonType,
          ...(gearbox ? { transmission: gearbox } : {}),
          ...(postcode.trim() ? { pickup_postcode: postcode.trim() } : {}),
          learner_name: name.trim(),
          learner_phone: mobile.trim(),
          starts_at: slot.starts_at,
          instructor_id: instructorId,
          ...(paidWith.startsWith("hours:") ? { learner_package_id: paidWith.slice(6) } : {}),
          ...(paidWith.startsWith("package:") ? { package_id: paidWith.slice(8) } : {}),
        },
      });
      onHeld(made);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={submit} aria-label="Hold this time">
      <p className="text-[15px] leading-[22px] text-fg2">
        {day(slot.date)}, {time(slot.starts_at)}{slot.instructors.length === 1 ? ` with ${instructorName}` : ""}. We text them a link to
        confirm; it&apos;s booked once they do.
      </p>
      {slot.instructors.length > 1 ? (
        <Select label="Instructor" value={instructorId} onChange={(e) => setInstructorId(e.target.value)}>
          {slot.instructors.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
        </Select>
      ) : null}
      {known.length ? (
        <Select label="Learner" value={learnerKey} onChange={(e) => (e.target.value ? choose(e.target.value) : setLearnerKey(""))}>
          <option value="">Someone new</option>
          {known.map((l) => (
            <option key={l.key} value={l.key}>{l.name}{l.phone_last_digits ? `, mobile ending ${l.phone_last_digits}` : ""}</option>
          ))}
        </Select>
      ) : null}
      <Field label="Name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} autoComplete="off" />
      <Field
        label="Mobile"
        type="tel"
        inputMode="tel"
        value={mobile}
        onChange={(e) => setMobile(e.target.value)}
        error={mobileError}
        help="We text the link to this number."
        required
        autoComplete="off"
      />
      <Field label="Pickup postcode" optional value={postcode} onChange={(e) => setPostcode(e.target.value)} maxLength={10} autoComplete="off" />
      <Select label="Lesson" value={lessonType} onChange={(e) => setLessonType(e.target.value)}>
        {codes.map((code) => <option key={code} value={code}>{LESSON_TYPE_LABELS[code] ?? code}</option>)}
      </Select>
      {gearboxes.length > 1 ? (
        <div className="space-y-2">
          <p className="text-[15px] font-semibold">Gearbox</p>
          <Segmented
            label="Gearbox"
            value={gearbox ?? "manual"}
            onChange={(value) => setTransmission(value)}
            options={[{ value: "manual", label: "Manual" }, { value: "auto", label: "Automatic" }]}
          />
        </div>
      ) : null}
      {paying.balances.length || paying.packages.length ? (
        <Select label="How they're paying" value={paidWith} onChange={(e) => setPaidWith(e.target.value as PaidWith)}>
          <option value="card">By card, when they confirm</option>
          {paying.balances.map((b) => (
            <option key={b.id} value={`hours:${b.id}`}>Their hours: {b.name}{b.hours_left_label ? `, ${b.hours_left_label} left` : ""}</option>
          ))}
          {paying.packages.map((p) => (
            <option key={p.id} value={`package:${p.id}`}>Paid you for: {p.name}{p.hours_label ? `, ${p.hours_label}` : ""}</option>
          ))}
        </Select>
      ) : null}
      {error ? <Notice tone="red" icon="alert">{error}</Notice> : null}
      <div className="flex flex-wrap gap-2 pt-1">
        <Pill type="submit" busy={busy} disabled={busy || !name.trim() || !mobile.trim() || !instructorId}>
          {busy ? "Holding…" : "Hold this time"}
        </Pill>
        <Pill variant="secondary" onClick={onCancel} disabled={busy}>Cancel</Pill>
      </div>
    </form>
  );
}
