"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Card, Icon, Notice, Pill, PillLink, StatusPill, TextButton } from "@/components/organisations/ui";
import SchoolDayBoard from "@/components/organisations/SchoolDayBoard";
import CancelLessonForm from "@/components/organisations/CancelLessonForm";
import PickupSuggestion from "@/components/organisations/PickupSuggestion";
import MoveLessonForm, { rescheduleOfferText } from "@/components/organisations/MoveLessonForm";
import { day, gbp, londonDateOf, shortDate, time } from "@/lib/organisations/format";
import { apiError, readJson } from "@/lib/organisations/http";
import {
  decisionText,
  declinedText,
  milesText,
  warningText,
  type DeskCandidate,
  type DeskDecision,
  type RequestDetailResponse, requestPriceText } from "@/lib/organisations/requests";

const ERROR_TEXT: Record<string, string> = {
  slot_no_longer_free: "That instructor is no longer free then. Choose someone else.",
  booking_request_expired: "It's now too close to the lesson to book it.",
  request_not_waiting: "This request has already been dealt with.",
  pickup_proposal_pending: "The learner hasn't answered the pickup you suggested yet. You can book once they do.",
  lesson_type_not_offered: "That instructor doesn't teach this lesson at this length.",
  instructor_not_in_organisation: "That instructor can't take lessons for your school right now.",
};

/**
 * One request: who the system would give it to, every member ranked, the
 * whole school's day with the requested time marked, and the decision.
 */
export default function RequestDesk({ data }: { data: RequestDetailResponse }) {
  const router = useRouter();
  const { request, candidates } = data;
  const firstChoice = candidates.find((c) => c.recommended) ?? candidates.find((c) => c.current && c.available) ?? null;
  const [selectedId, setSelectedId] = useState<string | null>(firstChoice?.instructor_id ?? null);
  const [busy, setBusy] = useState<DeskDecision | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  // When the page was opened: the server refuses a lesson that has since started.
  const [openedAt] = useState(() => Date.now());

  const selected = candidates.find((c) => c.instructor_id === selectedId) ?? null;
  const available = candidates.filter((c) => c.available);
  const unavailable = candidates.filter((c) => !c.available);
  const date = londonDateOf(request.starts_at);
  // A decided, cancelled or lapsed request comes back 200 since Newdryve
  // issue 821; only one still waiting can be booked, sent or declined.
  const settled = request.waiting === false;
  const locked = Boolean(done) || request.expired || settled;

  const school = request.organisation ? { organisation_id: request.organisation.id } : {};
  const post = (url: string, body: Record<string, unknown>) =>
    fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  // Already with an instructor or confirmed, and still to come: the school can cancel it.
  const [moved, setMoved] = useState<string | null>(null);
  // "Can we do this time instead?": a booked lesson, or a request still with the school.
  const movable = !done && Date.parse(request.starts_at) > openedAt
    && (settled ? request.status === "confirmed" : !request.expired && request.status === "pending");
  const offerText = moved ? null : rescheduleOfferText(data.reschedule_offer, request.learner.name);
  const cancellable = settled && !done && (request.status === "pending" || request.status === "confirmed") && Date.parse(request.starts_at) > openedAt;

  async function decide(decision: Exclude<DeskDecision, "decline">) {
    if (busy || locked) return;
    if (!selected) return;
    setBusy(decision);
    setError(null);
    try {
      const response = await fetch(`/organisations/api/requests/${request.id}/decide`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ decision, instructor_id: selected!.instructor_id, ...school }),
      });
      const body = await readJson(response);
      if (!response.ok) {
        const info = apiError(body, response.status, "Could not save that.");
        setError((info.code && ERROR_TEXT[info.code]) || info.message);
        if (info.code === "slot_no_longer_free" || info.code === "request_not_waiting") router.refresh();
        return;
      }
      // False for a new learner's lesson (Newdryve ADR-135): the office tells the instructor.
      const instructorTold = (body as { instructor_told?: boolean } | null)?.instructor_told !== false;
      setDone(
        decision === "book"
          ? instructorTold
            ? `Booked with ${selected!.name}. ${request.learner.name} and ${selected!.name} have been told.`
            : `Booked with ${selected!.name}. ${request.learner.name} has been told. ${selected!.name} has not: let them know yourself. It's in their diary.`
          : `Sent to ${selected!.name} to accept. If they decline or don't answer within 90 minutes, it comes back here.`
      );
      router.refresh();
    } catch {
      setError("Could not reach the server. Check your connection.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <Link href="/organisations/requests" className="inline-flex min-h-11 items-center gap-1 text-[15px] font-semibold text-fg1 underline underline-offset-4">
        <Icon name="back" size={18} />
        All requests
      </Link>

      <Card>
        <p className="text-[15px] font-semibold leading-[21px]">{request.learner.name}</p>
        <p className="mt-1 font-heading text-[28px] leading-[32px] tracking-[-0.02em]">
          {day(date)}, {time(request.starts_at)} to {time(request.ends_at)}
        </p>
        <p className="mt-1 text-[15px] leading-[21px] text-fg2">
          {request.lesson?.label ?? "Lesson"}
          {request.pickup_label ? ` · pickup near ${request.pickup_label}` : ""} · {requestPriceText(request)}
        </p>
        <p className="mt-2 text-sm leading-5 text-fg2">
          {request.learner_chose
            ? `The learner asked for ${request.instructor.name}.`
            : `Newdryve matched ${request.instructor.name}; the slot is held with them until you decide.`}{" "}
          The learner&apos;s price stays the same whoever takes it.
          {request.expired || settled ? null : ` Decide before ${time(request.expires_at)} on ${day(londonDateOf(request.expires_at))}.`}
        </p>
        {request.passed_instructors.length ? (
          <p className="mt-1 text-sm leading-5 text-fg2">Already passed on it: {request.passed_instructors.map((p) => p.name).join(", ")}.</p>
        ) : null}
      </Card>

      {/* The page reads itself again once decided, so what to do next is said here too. */}
      {settled && done ? (
        <Notice tone="mint" icon="check" role="status">
          <p>{done}</p>
        </Notice>
      ) : null}
      {settled ? (
        <SettledNotice request={request} />
      ) : request.expired ? (
        <Notice tone="amber" icon="alert" role="status">
          <p>It&apos;s now too close to the lesson to book it. The learner has been told the request lapsed.</p>
        </Notice>
      ) : null}
      {!settled && !request.expired && !done ? (
        <PickupSuggestion
          requestId={request.id}
          organisationId={request.organisation?.id}
          learner={request.learner.name}
          proposal={data.pickup_proposal}
          onSent={() => router.refresh()}
        />
      ) : null}
      {movable ? (
        <Card className="space-y-3">
          {offerText ? (
            <Notice tone={data.reschedule_offer?.status === "declined" ? "amber" : "mint"} icon={data.reschedule_offer?.status === "pending" ? "clock" : "check"} role="status">
              <p>{offerText}</p>
            </Notice>
          ) : null}
          <MoveLessonForm
            bookingId={request.id}
            organisationId={request.organisation?.id}
            learner={request.learner.name}
            notFoundText="Only lessons booked through your school can be moved here."
            onDone={(message) => { setMoved(message); router.refresh(); }}
          />
          {moved ? (
            <Notice tone="mint" icon="check" role="status">
              <p>{moved}</p>
            </Notice>
          ) : null}
        </Card>
      ) : null}
      {cancellable ? (
        <Card>
          <CancelLessonForm
            openLabel="Cancel this lesson"
            confirmLabel="Cancel the lesson"
            busyLabel="Cancelling…"
            help={`${request.learner.name} and ${request.instructor.name} are sent your reason. The learner is not charged.`}
            notFoundText="Only lessons booked through your school can be cancelled here."
            send={(reason) => post(`/organisations/api/bookings/${request.id}/cancel`, { reason, ...school })}
            onDone={() => { setDone(`Cancelled. ${request.learner.name} and ${request.instructor.name} have been told why.`); router.refresh(); }}
          />
        </Card>
      ) : null}

      <div className={settled ? "space-y-3" : "grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]"}>
        {settled ? null : (
          <section aria-labelledby="who-heading" className="space-y-3">
            <h2 id="who-heading" className="font-heading text-xl leading-tight tracking-[-0.02em]">Who can take it</h2>
            {available.length ? (
              <ul className="space-y-2">
                {available.map((c) => (
                  <li key={c.instructor_id}>
                    <CandidateRow candidate={c} selected={selectedId === c.instructor_id} disabled={locked} onSelect={() => setSelectedId(c.instructor_id)} bookedPrice={request.paid_with ? null : request.price_pence} />
                  </li>
                ))}
              </ul>
            ) : (
              <Card as="div">
                <p className="text-[15px] leading-[21px] text-fg2">
                  Nobody at your school is free then. You can decline it, and the learner can ask for another time.
                </p>
              </Card>
            )}
            {unavailable.length ? (
              <div>
                <TextButton onClick={() => setShowAll((v) => !v)} aria-expanded={showAll}>
                  {`${showAll ? "Hide" : "Show"} ${unavailable.length} who can't`}
                </TextButton>
                {showAll ? (
                  <ul className="mt-2 space-y-1.5 text-[15px] leading-[21px] text-fg2">
                    {unavailable.map((c) => (
                      <li key={c.instructor_id} className="rounded-inner bg-grey px-4 py-2.5">
                        <span className="font-semibold text-fg1">{c.name}</span> ·{" "}
                        {c.unavailable_reason === "no_lesson_type" ? "doesn't teach this lesson" : "busy then"}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}

            {done ? (
              <Notice tone="mint" icon="check" role="status">
                <p>{done}</p>
                <PillLink href="/organisations/requests" small className="mt-3">
                  Next request
                </PillLink>
              </Notice>
            ) : (
              <Card as="div" pad="p-4" className="space-y-2">
                <Pill full onClick={() => decide("book")} disabled={!selected || Boolean(busy) || locked}>
                  {busy === "book" ? "Booking…" : selected ? `Book with ${selected.name}` : "Choose an instructor"}
                </Pill>
                <Pill variant="outline" full onClick={() => decide("send")} disabled={!selected || Boolean(busy) || locked}>
                  {busy === "send" ? "Sending…" : selected ? `Ask ${selected.name} to accept` : "Ask them to accept"}
                </Pill>
                <p className="text-sm leading-5 text-fg2">
                  Booking confirms it now and tells the learner. For a new learner, you tell the instructor; otherwise we do. Asking sends it to them to accept; if they don&apos;t, it comes back here.
                </p>
                <CancelLessonForm
                  openLabel="Nobody can take it: decline"
                  confirmLabel={request.decline_refund_pence ? `Decline and refund ${gbp(request.decline_refund_pence)}` : "Decline the request"}
                  busyLabel="Declining…"
                  help={`${request.decline_refund_pence ? `This refunds ${gbp(request.decline_refund_pence)} to ${request.learner.name}'s card from your Stripe account. ` : ""}${request.learner.name} is told nobody can take it. Your reason is kept on the request.`}
                  disabled={Boolean(busy) || Boolean(done)}
                  send={(reason) => post(`/organisations/api/requests/${request.id}/decide`, { decision: "decline", reason, ...school })}
                  onDone={(body) => { setDone(declinedText(request.learner.name, body)); router.refresh(); }}
                />
                {error ? (
                  <Notice tone="red" icon="alert">
                    <p>{error}</p>
                  </Notice>
                ) : null}
              </Card>
            )}
          </section>
        )}

        <section aria-labelledby="day-heading" className="min-w-0 space-y-3">
          <h2 id="day-heading" className="font-heading text-xl leading-tight tracking-[-0.02em]">Everyone&apos;s day, {day(date)}</h2>
          <p className="text-sm leading-5 text-fg2">
            {settled ? "The requested time is the pink band." : "The requested time is the pink band. Tap a free instructor to choose them."}
          </p>
          <SchoolDayBoard
            day={data.day}
            highlight={{ starts_at: request.starts_at, ends_at: request.ends_at }}
            candidates={candidates}
            selectedId={selectedId}
            onSelect={locked ? undefined : setSelectedId}
          />
        </section>
      </div>
    </div>
  );
}

/** What happened to a request that is no longer waiting, in place of the decision buttons. */
function SettledNotice({ request }: { request: RequestDetailResponse["request"] }) {
  const when = request.decided_at ?? request.closed_at ?? null;
  return (
    <Card role="status" aria-label="What happened to this request">
      <p className="text-base font-semibold leading-[21px]">{decisionText(request)}</p>
      {request.decided_by || when ? (
        <p className="mt-1 text-sm leading-5 text-fg2">
          {request.decided_by ? `By ${request.decided_by}` : ""}
          {request.decided_by && when ? " · " : ""}
          {when ? `${shortDate(when)}, ${time(when)}` : ""}
        </p>
      ) : null}
      <PillLink href="/organisations/requests" small className="mt-3">
        Back to requests
      </PillLink>
    </Card>
  );
}

function CandidateRow({
  candidate,
  selected,
  disabled,
  onSelect,
  bookedPrice,
}: {
  candidate: DeskCandidate;
  selected: boolean;
  disabled: boolean;
  onSelect: () => void;
  /** Null for a lesson paid with hours: it has no price of its own to compare. */
  bookedPrice: number | null;
}) {
  const miles = milesText(candidate.miles);
  const from = candidate.distance_from;
  const where =
    miles && from
      ? from.kind === "previous_lesson"
        ? `${miles} from their ${from.at ? `${time(from.at)} ` : ""}drop-off${from.label ? ` (${from.label})` : ""}`
        : `${miles} from ${from.label ?? "their test centre"}`
      : candidate.previous_lesson
        ? `Previous lesson ends ${time(candidate.previous_lesson.ends_at)}`
        : "No lessons before this one";
  const tags = [
    candidate.recommended ? "Recommended" : null,
    candidate.learner_chose ? "Learner's choice" : null,
    candidate.current && !candidate.learner_chose ? "Holding it now" : null,
  ].filter(Boolean) as string[];
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      aria-pressed={selected}
      className={`w-full rounded-tile border-[1.5px] p-4 text-left disabled:cursor-default ${
        selected ? "border-fg1 bg-mint-soft" : "border-line bg-card hover:border-fg1"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-base font-semibold leading-[21px]">{candidate.name}</span>
        <span className="flex flex-wrap justify-end gap-1">
          {tags.map((tag) => (
            <StatusPill key={tag} label={tag} tone={tag === "Recommended" ? "forest" : "grey"} />
          ))}
        </span>
      </div>
      <p className="mt-1 text-sm leading-5 text-fg2">{where}</p>
      <p className="mt-0.5 text-sm leading-5 text-fg2">
        {candidate.lessons_that_day === 0 ? "No other lessons that day" : `${candidate.lessons_that_day} other ${candidate.lessons_that_day === 1 ? "lesson" : "lessons"} that day`}
        {candidate.next_lesson ? ` · next at ${time(candidate.next_lesson.starts_at)}${milesText(candidate.next_lesson.miles_from_pickup) ? `, ${milesText(candidate.next_lesson.miles_from_pickup)} on` : ""}` : ""}
      </p>
      {candidate.warnings.length ? (
        <p className="mt-1 text-sm font-semibold leading-5 text-amber-ink">{candidate.warnings.map(warningText).join(" · ")}</p>
      ) : null}
      {bookedPrice != null && candidate.price_pence != null && candidate.price_pence !== bookedPrice ? (
        <p className="mt-1 text-sm leading-5 text-fg2">
          Their usual price is {gbp(candidate.price_pence)}; this lesson stays at {gbp(bookedPrice)}.
        </p>
      ) : null}
    </button>
  );
}
