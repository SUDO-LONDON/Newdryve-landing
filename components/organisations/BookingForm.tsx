"use client";

import { useEffect, useMemo, useState, type FormEvent, type KeyboardEvent } from "react";
import { CloseButton, Field, Icon, Notice, Pill, Segmented, Select, TitleField, useConfirm, type IconName } from "@/components/organisations/ui";
import { call, errorMessage, retryKey } from "@/lib/organisations/call";
import { fullDay } from "@/lib/organisations/calendar";
import { day, time } from "@/lib/organisations/format";
import {
  LESSON_TYPE_LABELS,
  nationalMobile,
  ukMobile,
  type DeskHoldMade,
  type DeskLearner,
  type DeskPackagesResponse,
  type DeskSchool,
  PICKUP_ADDRESS_HELP,
  pickupAddressOf,
} from "@/lib/organisations/desk";
import type { PaidWith } from "@/components/organisations/DeskBoard";

/** A free half hour clicked on the calendar: the day, the time and who could take it. */
export interface CalendarSlot {
  date: string;
  starts_at: string;
  /** The instructors free then, in the calendar's order; the first is chosen. */
  instructors: Array<{ id: string; name: string }>;
}

/** How long each kind of lesson is drawn on the grid while it is being booked. */
export const LESSON_MINUTES: Record<string, number> = { "1h": 60, "90m": 90, "2h": 120, mock_test: 60 };

/** One row of the pop-up: an icon, then what it is about. */
function Line({ icon, children }: { icon: IconName; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-4">
      <Icon name={icon} size={20} className="mt-3 shrink-0 text-fg2" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

/**
 * A new lesson, from a free time clicked on the calendar (ADR-109), laid out
 * as a desktop calendar's new-event pop-up: the learner's name first (typing
 * finds one of the school's learners and fills the rest), then the time, the
 * instructor, the mobile, the pickup, the lesson and how they're paying. The
 * API checks the time again and texts the caller a link to confirm.
 */
export default function BookingForm({
  school,
  slot,
  learners,
  onHeld,
  onCancel,
  onDraft,
}: {
  school: DeskSchool;
  slot: CalendarSlot;
  learners: DeskLearner[];
  onHeld: (made: DeskHoldMade) => void;
  onCancel: () => void;
  /** Who and how long, as they are chosen, so the calendar can draw the lesson in. */
  onDraft?: (draft: { instructorId: string; minutes: number }) => void;
}) {
  const codes = school.lesson_type_codes.length ? school.lesson_type_codes : ["1h"];
  const [instructorId, setInstructorId] = useState(slot.instructors[0]?.id ?? "");
  const [picked, setPicked] = useState<string | null>(null);
  const [active, setActive] = useState(-1);
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [mobileError, setMobileError] = useState<string | null>(null);
  const [address, setAddress] = useState("");
  const [addressError, setAddressError] = useState<string | null>(null);
  const [lessonType, setLessonType] = useState(codes[0]!);
  const [transmission, setTransmission] = useState<"manual" | "auto" | null>(null);
  const [paying, setPaying] = useState<DeskPackagesResponse>({ packages: [], balances: [] });
  const [paidWith, setPaidWith] = useState<PaidWith>("card");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ask, confirmBox] = useConfirm();

  const instructor = school.instructors.find((i) => i.id === instructorId);
  const gearboxes = (instructor?.transmissions ?? []).filter((t): t is "manual" | "auto" => t === "manual" || t === "auto");
  const gearbox = transmission && gearboxes.includes(transmission) ? transmission : gearboxes.length === 1 ? gearboxes[0]! : null;
  const phone = ukMobile(mobile);
  const instructorName = slot.instructors.find((i) => i.id === instructorId)?.name ?? instructor?.first_name ?? "";
  const known = useMemo(() => learners.filter((l) => l.phone_e164), [learners]);

  // The school's learners whose name or mobile matches what is typed.
  const matches = useMemo(() => {
    const q = name.trim().toLowerCase();
    if (picked || !q) return [];
    const digits = q.replace(/\D/g, "");
    return known
      .filter((l) => l.name.toLowerCase().includes(q) || (digits.length >= 3 && nationalMobile(l.phone_e164).replace(/\s/g, "").includes(digits)))
      .slice(0, 5);
  }, [known, name, picked]);

  useEffect(() => {
    onDraft?.({ instructorId, minutes: LESSON_MINUTES[lessonType] ?? 60 });
    // Told when the choice changes, not when the calendar re-renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [instructorId, lessonType]);

  // How they could pay, once there is a mobile to look up their hours by.
  useEffect(() => {
    if (!phone) return;
    let gone = false;
    call<DeskPackagesResponse>(`/organisations/api/desk/packages?phone=${encodeURIComponent(phone)}`)
      .then((data) => { if (!gone) setPaying({ packages: data.packages ?? [], balances: data.balances ?? [] }); })
      .catch(() => {});
    return () => { gone = true; };
  }, [phone]);

  function choose(learner: DeskLearner) {
    setPicked(learner.key);
    setActive(-1);
    setName(learner.name);
    setMobile(nationalMobile(learner.phone_e164));
    setMobileError(null);
    setTransmission(learner.transmission);
    setPaidWith("card");
  }

  function nameKey(event: KeyboardEvent<HTMLInputElement>) {
    if (!matches.length) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) => (i + (event.key === "ArrowDown" ? 1 : matches.length - 1) + (i < 0 && event.key === "ArrowUp" ? 1 : 0)) % matches.length);
    } else if (event.key === "Enter" && active >= 0) {
      event.preventDefault();
      choose(matches[active]!);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!phone) {
      setMobileError("Type a UK mobile, like 07700 900123.");
      return;
    }
    setMobileError(null);
    const pickup = pickupAddressOf(address);
    if (!pickup) {
      setAddressError(PICKUP_ADDRESS_HELP);
      return;
    }
    setAddressError(null);
    const yes = await ask({
      title: `Hold this time for ${name.trim()}?`,
      body: `${day(slot.date)}, ${time(slot.starts_at)} with ${instructorName}, from ${pickup.address}. We text them a link to confirm, and it's booked once they do.`,
      yes: "Hold it",
    });
    if (!yes) return;
    setBusy(true);
    setError(null);
    try {
      const made = await call<DeskHoldMade>("/organisations/api/desk/holds", {
        method: "POST",
        idempotencyKey: retryKey("calendar-hold"),
        body: {
          lesson_type_code: lessonType,
          ...(gearbox ? { transmission: gearbox } : {}),
          pickup_address: pickup.address,
          pickup_postcode: pickup.postcode,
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
    <form onSubmit={submit} aria-label="New lesson">
      <div className="flex items-center justify-between pl-6 pr-2 pt-2">
        <p className="text-sm font-semibold text-fg2">New lesson</p>
        <CloseButton onClick={onCancel} />
      </div>
      <div className="space-y-2.5 px-6 pb-5 pt-1">
        <div className="relative">
          <TitleField
            label="Name"
            value={name}
            onChange={(e) => { setName(e.target.value); setPicked(null); setActive(-1); }}
            onKeyDown={nameKey}
            required
            maxLength={120}
            autoComplete="off"
            data-autofocus
            role="combobox"
            aria-expanded={matches.length > 0}
            aria-controls="booking-learners"
            aria-autocomplete="list"
          />
          {matches.length ? (
            <ul id="booking-learners" role="listbox" aria-label="Your learners" className="absolute inset-x-0 top-full z-10 mt-1 rounded-field bg-card py-1.5 shadow-pop">
              {matches.map((l, index) => (
                <li
                  key={l.key}
                  role="option"
                  aria-selected={index === active}
                  // Chosen on mouse down, before the field loses focus.
                  onMouseDown={(e) => { e.preventDefault(); choose(l); }}
                  className={`flex min-h-11 cursor-pointer items-center justify-between gap-3 px-4 text-[15px] hover:bg-grey ${index === active ? "bg-grey" : ""}`}
                >
                  <span className="truncate font-semibold">{l.name}</span>
                  <span className="shrink-0 text-sm text-fg2">{nationalMobile(l.phone_e164)}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <Line icon="clock">
          <p className="py-2.5 text-[15px] leading-6">
            {fullDay(slot.date)}, {time(slot.starts_at)}
          </p>
        </Line>
        <Line icon="user">
          {slot.instructors.length > 1 ? (
            <Select compact label="Instructor" value={instructorId} onChange={(e) => setInstructorId(e.target.value)}>
              {slot.instructors.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
            </Select>
          ) : (
            <p className="py-2.5 text-[15px] leading-6">{instructorName}</p>
          )}
        </Line>
        <Line icon="phone">
          <Field
            compact
            label="Mobile"
            type="tel"
            inputMode="tel"
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            error={mobileError}
            required
            autoComplete="off"
          />
        </Line>
        <Line icon="pin">
          <Field
            compact
            label="Pickup address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            error={addressError}
            help="Where the lesson starts, with the postcode."
            required
            maxLength={300}
            autoComplete="off"
          />
        </Line>
        <Line icon="car">
          <div className="space-y-2.5">
            <Select compact label="Lesson" value={lessonType} onChange={(e) => setLessonType(e.target.value)}>
              {codes.map((code) => <option key={code} value={code}>{LESSON_TYPE_LABELS[code] ?? code}</option>)}
            </Select>
            {gearboxes.length > 1 ? (
              <Segmented
                label="Gearbox"
                value={gearbox ?? "manual"}
                onChange={(value) => setTransmission(value)}
                options={[{ value: "manual", label: "Manual" }, { value: "auto", label: "Automatic" }]}
              />
            ) : null}
          </div>
        </Line>
        {paying.balances.length || paying.packages.length ? (
          <Line icon="card">
            <Select compact label="How they're paying" value={paidWith} onChange={(e) => setPaidWith(e.target.value as PaidWith)}>
              <option value="card">By card, when they confirm</option>
              {paying.balances.map((b) => (
                <option key={b.id} value={`hours:${b.id}`}>Their hours: {b.name}{b.hours_left_label ? `, ${b.hours_left_label} left` : ""}</option>
              ))}
              {paying.packages.map((p) => (
                <option key={p.id} value={`package:${p.id}`}>Paid you for: {p.name}{p.hours_label && p.hours_label !== p.name ? `, ${p.hours_label}` : ""}</option>
              ))}
            </Select>
          </Line>
        ) : null}
        {error ? <Notice tone="red" icon="alert">{error}</Notice> : null}
        <div className="flex items-center justify-between gap-3 pt-2">
          <p className="min-w-0 text-[13px] leading-[18px] text-fg2">We text them a link to confirm.</p>
          <Pill type="submit" small busy={busy} disabled={busy || !name.trim() || !mobile.trim() || !instructorId}>
            {busy ? "Holding…" : "Hold this time"}
          </Pill>
        </div>
      </div>
      {confirmBox}
    </form>
  );
}
