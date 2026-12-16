"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Card, CardHeader, Checkbox, EmptyCopy, Field, Icon, Notice, Pill, Row, Segmented, Select, StatusPill, useConfirm } from "@/components/organisations/ui";
import { call, errorMessage as message } from "@/lib/organisations/call";
import { gbp, shortDate, time } from "@/lib/organisations/format";
import {
  DESK_LESSON_TIMES,
  LESSON_TYPE_LABELS,
  slotsQuery,
  ukMobile,
  type CallerPreferences,
  type DeskHold,
  type DeskHoldMade,
  type DeskLessonTime,
  type DeskPackagesResponse,
  type DeskSchool,
  type DeskSlot,
  type DeskSlotsResponse,
  PICKUP_ADDRESS_HELP,
  pickupAddressOf,
} from "@/lib/organisations/desk";

type Caller = { name: string; mobile: string; prefs: CallerPreferences };
/** How the caller pays: by card when they confirm, with hours they have, or with a package bought now. */
export type PaidWith = "card" | `hours:${string}` | `package:${string}`;

/** A learner the office already has, to start the caller's details from (ADR-109). */
export interface CallerPrefill {
  name?: string;
  mobile?: string;
  postcode?: string | null;
  transmission?: "manual" | "auto" | null;
}

/**
 * The desk in the portal (ADR-108): a new caller's details and preferences,
 * the earliest free times, a hold with a confirm step, and the link that was
 * texted. Below it, every time held at the school that is waiting for its
 * caller to confirm, with who held it.
 */
export default function DeskBoard({ school, holds }: { school: DeskSchool; holds: DeskHold[] }) {
  const router = useRouter();
  return (
    <div className="space-y-6">
      <HoldFlow school={school} />
      <Waiting holds={holds} onChange={() => router.refresh()} />
    </div>
  );
}

/**
 * Holding a first lesson: the caller's details and preferences, the earliest
 * free times, a hold with a confirm step, and the link that was texted.
 * `initial` starts from a learner the office already has (ADR-109).
 */
export function HoldFlow({
  school,
  initial,
  onClose,
  onHeld,
  flat = false,
}: {
  school: DeskSchool;
  initial?: CallerPrefill;
  onClose?: () => void;
  /** Told when a time is held, so a calendar behind it can draw it in. */
  onHeld?: () => void;
  /** Inside a pop-up, which is the frame already. */
  flat?: boolean;
}) {
  const router = useRouter();
  const [caller, setCaller] = useState<Caller | null>(null);
  const [made, setMade] = useState<DeskHoldMade | null>(null);

  return made ? (
    <HeldCard flat={flat} made={made} onNext={() => { setMade(null); setCaller(null); }} onClose={onClose} />
  ) : caller ? (
    <Times
      flat={flat}
      school={school}
      caller={caller}
      onBack={() => setCaller(null)}
      onHeld={(result) => { setMade(result); router.refresh(); onHeld?.(); }}
    />
  ) : (
    <NewCaller flat={flat} school={school} initial={initial} onSearch={setCaller} onClose={onClose} />
  );
}

function NewCaller({ school, initial, onSearch, onClose, flat = false }: { school: DeskSchool; initial?: CallerPrefill; onSearch: (caller: Caller) => void; onClose?: () => void; flat?: boolean }) {
  const codes = school.lesson_type_codes.length ? school.lesson_type_codes : ["1h"];
  const [name, setName] = useState(initial?.name ?? "");
  const [mobile, setMobile] = useState(initial?.mobile ?? "");
  const [mobileError, setMobileError] = useState<string | null>(null);
  const [address, setAddress] = useState("");
  const [addressError, setAddressError] = useState<string | null>(null);
  const [lessonType, setLessonType] = useState(codes[0]!);
  const [transmission, setTransmission] = useState<"any" | "manual" | "auto">(initial?.transmission ?? "any");
  const [instructor, setInstructor] = useState("");
  const [times, setTimes] = useState<DeskLessonTime[]>([]);
  const both = school.transmissions.includes("manual") && school.transmissions.includes("auto");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ukMobile(mobile)) {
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
    onSearch({
      name: name.trim(),
      mobile: mobile.trim(),
      prefs: {
        lesson_type_code: lessonType,
        ...(transmission !== "any" ? { transmission } : {}),
        ...(instructor ? { instructor_id: instructor } : {}),
        pickup_postcode: pickup.postcode,
        pickup_address: pickup.address,
        lesson_times: times,
      },
    });
  }

  if (!school.instructors.length) {
    return (
      <Card>
        <EmptyCopy icon="users" title="No instructors can take bookings" body="Instructors appear here once they join your school and can take lessons through it." />
      </Card>
    );
  }

  return (
    <Card flat={flat} aria-labelledby="caller-heading">
      <CardHeader
        id="caller-heading"
        title={initial?.name ? `A lesson for ${initial.name}` : flat ? "Book a lesson" : "New caller"}
        action={onClose && !flat ? <Pill variant="secondary" small icon="x" onClick={onClose}>Close</Pill> : undefined}
      />
      {flat ? <p className="mt-1 text-sm text-fg2">Their details and what suits them, then the earliest free times.</p> : null}
      <form className="mt-4 space-y-4" onSubmit={submit}>
        <div className="grid gap-4 sm:grid-cols-2">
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
          <Field
            label="Pickup address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            error={addressError}
            help="Where the lesson starts, with the postcode."
            required
            maxLength={300}
            autoComplete="off"
          />
          <Select label="Lesson" value={lessonType} onChange={(e) => setLessonType(e.target.value)}>
            {codes.map((code) => <option key={code} value={code}>{LESSON_TYPE_LABELS[code] ?? code}</option>)}
          </Select>
          <Select label="Instructor" value={instructor} onChange={(e) => setInstructor(e.target.value)}>
            <option value="">Whoever is free first</option>
            {school.instructors.map((i) => <option key={i.id} value={i.id}>{i.first_name}</option>)}
          </Select>
          {both ? (
            <div className="space-y-2">
              <p className="text-[15px] font-semibold">Gearbox</p>
              <Segmented
                label="Gearbox"
                value={transmission}
                onChange={setTransmission}
                options={[{ value: "any", label: "Either" }, { value: "manual", label: "Manual" }, { value: "auto", label: "Automatic" }]}
              />
            </div>
          ) : null}
        </div>
        <fieldset className="space-y-2">
          <legend className="text-[15px] font-semibold">When suits them</legend>
          <p className="text-sm text-fg2">Leave all clear for any time.</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {DESK_LESSON_TIMES.map((option) => (
              <Checkbox
                key={option.value}
                label={option.label}
                checked={times.includes(option.value)}
                onChange={(e) => setTimes((now) => (e.target.checked ? [...now, option.value] : now.filter((t) => t !== option.value)))}
              />
            ))}
          </div>
        </fieldset>
        <Pill type="submit" icon="search" disabled={!name.trim() || !mobile.trim()}>Find times</Pill>
      </form>
    </Card>
  );
}

function Times({
  school,
  caller,
  onBack,
  onHeld,
  flat = false,
}: {
  school: DeskSchool;
  caller: Caller;
  onBack: () => void;
  onHeld: (made: DeskHoldMade) => void;
  flat?: boolean;
}) {
  const [ask, confirmBox] = useConfirm();
  const [slots, setSlots] = useState<DeskSlot[] | null>(null);
  const [more, setMore] = useState(true);
  const [paying, setPaying] = useState<DeskPackagesResponse>({ packages: [], balances: [] });
  const [paidWith, setPaidWith] = useState<PaidWith>("card");
  const [busy, setBusy] = useState<string | null>("load");
  const [error, setError] = useState<string | null>(null);

  // The first times, and how the caller could pay, as soon as their details are in.
  useEffect(() => {
    let gone = false;
    call<DeskSlotsResponse>(`/organisations/api/desk/slots?${slotsQuery(caller.prefs)}`)
      .then((data) => { if (!gone) { setSlots(data.slots); setMore(data.slots.length > 0); } })
      .catch((e) => { if (!gone) { setSlots([]); setError(message(e)); } })
      .finally(() => { if (!gone) setBusy(null); });
    call<DeskPackagesResponse>(`/organisations/api/desk/packages?phone=${encodeURIComponent(caller.mobile)}`)
      .then((data) => { if (!gone) setPaying({ packages: data.packages ?? [], balances: data.balances ?? [] }); })
      .catch(() => {});
    return () => { gone = true; };
  }, [caller]);

  async function later(after: string) {
    setBusy("more");
    setError(null);
    try {
      const data = await call<DeskSlotsResponse>(`/organisations/api/desk/slots?${slotsQuery(caller.prefs, after)}`);
      setSlots((now) => [...(now ?? []), ...data.slots]);
      setMore(data.slots.length > 0);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(null);
    }
  }

  async function hold(slot: DeskSlot) {
    const ok = await ask({
      title: `Hold this time for ${caller.name}?`,
      body: `${slot.when_label} with ${slot.instructor_first_name}${caller.prefs.pickup_address ? `, from ${caller.prefs.pickup_address}` : ""}. We text them a link to confirm, and it's booked once they do.`,
      yes: "Hold it",
    });
    if (!ok) return;
    setBusy(`hold:${slot.starts_at}:${slot.instructor_id}`);
    setError(null);
    try {
      const made = await call<DeskHoldMade>("/organisations/api/desk/holds", {
        method: "POST",
        body: {
          lesson_type_code: caller.prefs.lesson_type_code,
          ...(caller.prefs.transmission ? { transmission: caller.prefs.transmission } : {}),
          ...(caller.prefs.pickup_postcode ? { pickup_postcode: caller.prefs.pickup_postcode } : {}),
          ...(caller.prefs.pickup_address ? { pickup_address: caller.prefs.pickup_address } : {}),
          ...(caller.prefs.lesson_times.length ? { lesson_times: caller.prefs.lesson_times } : {}),
          learner_name: caller.name,
          learner_phone: caller.mobile,
          starts_at: slot.starts_at,
          instructor_id: slot.instructor_id,
          ...(paidWith.startsWith("hours:") ? { learner_package_id: paidWith.slice(6) } : {}),
          ...(paidWith.startsWith("package:") ? { package_id: paidWith.slice(8) } : {}),
        },
      });
      onHeld(made);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(null);
    }
  }

  const lesson = LESSON_TYPE_LABELS[caller.prefs.lesson_type_code] ?? caller.prefs.lesson_type_code;
  const named = caller.prefs.instructor_id ? school.instructors.find((i) => i.id === caller.prefs.instructor_id)?.first_name : null;

  return (
    <Card flat={flat} aria-labelledby="times-heading">
      {confirmBox}
      <CardHeader
        id="times-heading"
        title={`Times for ${caller.name}`}
        action={<Pill variant="secondary" small icon="back" onClick={onBack}>Change details</Pill>}
      />
      <p className="mt-1 text-sm text-fg2">
        {lesson}{named ? ` with ${named}` : ""}{caller.prefs.pickup_address ? `, from ${caller.prefs.pickup_address}` : caller.prefs.pickup_postcode ? `, picked up in ${caller.prefs.pickup_postcode.toUpperCase()}` : ""}
      </p>

      {paying.balances.length || paying.packages.length ? (
        <div className="mt-4 max-w-md">
          <Select label="How they're paying" value={paidWith} onChange={(e) => setPaidWith(e.target.value as PaidWith)}>
            <option value="card">By card, when they confirm</option>
            {paying.balances.map((b) => (
              <option key={b.id} value={`hours:${b.id}`}>Their hours: {b.name}{b.hours_left_label ? `, ${b.hours_left_label} left` : ""}</option>
            ))}
            {paying.packages.map((p) => (
              <option key={p.id} value={`package:${p.id}`}>Paid you for: {p.name}{p.hours_label && p.hours_label !== p.name ? `, ${p.hours_label}` : ""}{p.postcode_areas ? `, ${p.postcode_areas}` : ""}</option>
            ))}
          </Select>
        </div>
      ) : null}

      {error ? <Notice tone="red" icon="alert" className="mt-4">{error}</Notice> : null}

      {slots === null ? (
        <p className="mt-4 text-sm text-fg2" role="status">Finding times…</p>
      ) : slots.length === 0 ? (
        <EmptyCopy icon="calendar" title="No free times" body="Nobody is free for that in the next two weeks. Try fewer preferences." />
      ) : (
        <ul className="mt-2" aria-label="Free times">
          {slots.map((slot, index) => {
            const key = `hold:${slot.starts_at}:${slot.instructor_id}`;
            return (
              <li key={`${slot.starts_at}-${slot.instructor_id}`}>
                <Row
                  first={index === 0}
                  title={slot.when_label}
                  sub={`With ${slot.instructor_first_name}${slot.price_pence != null && paidWith === "card" ? `, ${gbp(slot.price_pence)}` : ""}`}
                  right={
                    <Pill small busy={busy === key} disabled={busy !== null} onClick={() => hold(slot)} aria-label={`Hold ${slot.when_label} with ${slot.instructor_first_name}`}>
                      {busy === key ? "Holding…" : "Hold"}
                    </Pill>
                  }
                />
              </li>
            );
          })}
        </ul>
      )}
      {slots?.length && more ? (
        <div className="mt-3">
          <Pill variant="secondary" small busy={busy === "more"} disabled={busy !== null} onClick={() => later(slots[slots.length - 1]!.starts_at)}>
            {busy === "more" ? "Finding…" : "Later times"}
          </Pill>
        </div>
      ) : null}
    </Card>
  );
}

export function HeldCard({ made, onNext, onClose, flat = false }: { made: DeskHoldMade; onNext?: () => void; onClose?: () => void; flat?: boolean }) {
  const [copied, setCopied] = useState<"yes" | "failed" | null>(null);
  const { hold } = made;

  async function copy() {
    try {
      await navigator.clipboard.writeText(made.claim_url);
      setCopied("yes");
    } catch {
      setCopied("failed");
    }
  }

  return (
    <Card flat={flat} tone="mint" aria-labelledby="held-heading" role="status">
      {flat ? (
        <span aria-hidden className="mb-3 inline-flex size-11 items-center justify-center rounded-full bg-mint text-on-tint">
          <Icon name="check" size={22} />
        </span>
      ) : null}
      <CardHeader id="held-heading" title={`Held for ${hold.learner_name}`} />
      <p className="mt-2 text-[15px] leading-[22px]">
        {hold.when_label}{hold.instructor_first_name ? ` with ${hold.instructor_first_name}` : ""}.{" "}
        {made.texted
          ? "We texted them a link to confirm."
          : "The text didn't send, so send them this link yourself."}{" "}
        It&apos;s held until {time(hold.expires_at)} on {shortDate(hold.expires_at)}.
      </p>
      {made.package ? (
        <p className="mt-2 text-sm text-on-tint">Paid with {made.package.name}: {made.package.hours_left_label} left after this.</p>
      ) : null}
      <p className={`mt-3 rounded-field px-4 py-3 text-sm [overflow-wrap:anywhere] ${flat ? "bg-grey" : "bg-card"}`}>{made.claim_url}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Pill small icon={copied === "yes" ? "check" : "copy"} onClick={copy}>{copied === "yes" ? "Copied" : "Copy link"}</Pill>
        {onNext ? <Pill variant="outline" small icon="plus" onClick={onNext}>New caller</Pill> : null}
        {onClose ? <Pill variant="outline" small onClick={onClose}>Done</Pill> : null}
      </div>
      {copied === "failed" ? <p className="mt-2 text-sm text-red-ink" role="alert">Couldn&apos;t copy. Select the link and copy it.</p> : null}
    </Card>
  );
}

export function Waiting({ holds, onChange }: { holds: DeskHold[]; onChange: () => void }) {
  const live = holds.filter((h) => h.status === "held");
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<{ tone: "mint" | "red"; text: string } | null>(null);
  const [ask, confirmBox] = useConfirm();

  async function resend(hold: DeskHold) {
    setBusy(`resend:${hold.id}`);
    setNote(null);
    try {
      const data = await call<{ texted: boolean }>(`/organisations/api/desk/holds/${encodeURIComponent(hold.id)}/resend`, { method: "POST", body: {} });
      setNote(data.texted
        ? { tone: "mint", text: `We texted ${hold.learner_name} a new link. The old one no longer works.` }
        : { tone: "red", text: `The text to ${hold.learner_name} didn't send. Try again in a minute.` });
      onChange();
    } catch (e) {
      setNote({ tone: "red", text: message(e) });
    } finally {
      setBusy(null);
    }
  }

  async function letGo(hold: DeskHold) {
    const yes = await ask({
      title: `Let go of ${hold.learner_name}'s time?`,
      body: `${hold.when_label}. The time is free again and their link stops working.`,
      yes: "Let go",
      danger: true,
    });
    if (!yes) return;
    setBusy(`release:${hold.id}`);
    setNote(null);
    try {
      await call(`/organisations/api/desk/holds/${encodeURIComponent(hold.id)}`, { method: "DELETE" });
      onChange();
    } catch (e) {
      setNote({ tone: "red", text: message(e) });
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card aria-labelledby="waiting-heading">
      {confirmBox}
      <CardHeader id="waiting-heading" title="Waiting to confirm" note={live.length ? `${live.length} held` : undefined} />
      {note ? (
        <Notice tone={note.tone} icon={note.tone === "red" ? "alert" : "check"} role={note.tone === "red" ? "alert" : "status"} className="mt-4">
          {note.text}
        </Notice>
      ) : null}
      {live.length === 0 ? (
        <EmptyCopy icon="clock" title="Nothing held" body="Times you hold for callers wait here until they confirm." />
      ) : (
        <ul className="mt-2" aria-label="Held times">
          {live.map((hold, index) => (
            <li key={hold.id} className={`flex flex-wrap items-start justify-between gap-3 py-4 ${index ? "border-t-[1.5px] border-line" : ""}`}>
              <div className="min-w-0 space-y-1">
                <p className="text-base font-semibold">{hold.learner_name}</p>
                <p className="text-sm text-fg2">
                  {hold.when_label}{hold.instructor_first_name ? ` with ${hold.instructor_first_name}` : ""}
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <StatusPill label={`Until ${time(hold.expires_at)}, ${shortDate(hold.expires_at)}`} tone="amber" />
                  <StatusPill label={hold.held_by_you ? "Held by you" : hold.held_by_name ? `Held by ${hold.held_by_name}` : "Held by your office"} tone="grey" />
                  {hold.paid_with_package ? <StatusPill label="Paid with hours" tone="mint" /> : null}
                  {!hold.link_sent_at ? <StatusPill label="Text not sent" tone="red" /> : null}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Pill variant="secondary" small busy={busy === `resend:${hold.id}`} disabled={busy !== null} onClick={() => resend(hold)} aria-label={`Resend the link to ${hold.learner_name}`}>
                  {busy === `resend:${hold.id}` ? "Sending…" : "Resend"}
                </Pill>
                <Pill variant="danger" small busy={busy === `release:${hold.id}`} disabled={busy !== null} onClick={() => letGo(hold)} aria-label={`Let go of ${hold.learner_name}'s time`}>
                  {busy === `release:${hold.id}` ? "Letting go…" : "Let go"}
                </Pill>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
