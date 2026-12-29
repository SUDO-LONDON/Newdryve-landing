"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { day, londonDateOf, shortDate, time } from "@/lib/organisations/format";
import { apiError, readJson } from "@/lib/organisations/http";
import { Card, CardHeader, Notice, Segmented, StatusPill } from "@/components/organisations/ui";
import { decisionText, outcomeTone, requestOutcome, requestPriceText, type RequestRouting, type RequestSummary, type RequestsResponse } from "@/lib/organisations/requests";

/** Forest for a lesson that happened, amber for one nobody took, secondary otherwise. */
const OUTCOME_CLASS = {
  good: "text-success",
  warn: "text-amber-ink",
  muted: "text-fg2",
} as const;

/**
 * Waiting requests first, soonest first; then what happened to the rest this
 * week. Who gets new requests is the admin's to change: an operator
 * (`canRoute` false) isn't shown it, and has no bell.
 */
export default function RequestsView({ data, canRoute = true }: { data: RequestsResponse; canRoute?: boolean }) {
  const schools = data.organisations;
  const multi = schools.length > 1;
  return (
    <div className="space-y-8">
      {(canRoute ? schools : []).map((school) => (
        <RoutingCard key={school.id} school={school} showName={multi} waiting={data.waiting.filter((r) => r.organisation?.id === school.id && !r.expired).length} />
      ))}

      <section aria-labelledby="waiting-heading">
        <h2 id="waiting-heading" className="font-heading text-xl leading-tight tracking-[-0.02em]">
          Waiting for you {data.waiting.length ? <span className="text-fg2">({data.waiting.length})</span> : null}
        </h2>
        {data.waiting.length ? (
          <ul className="mt-3 space-y-3">
            {data.waiting.map((request) => (
              <li key={request.id}>
                <WaitingCard request={request} showSchool={multi} />
              </li>
            ))}
          </ul>
        ) : (
          <Card as="div" className="mt-3">
            <p className="px-4 py-6 text-center text-[15px] leading-[21px] text-fg2">No requests waiting. {canRoute ? "New ones appear here and in the bell." : "New ones appear here."}</p>
          </Card>
        )}
      </section>

      {data.decided.length ? (
        <Card aria-labelledby="decided-heading">
          <CardHeader id="decided-heading" title="Decided this week" />
          <ul className="mt-2 divide-y-[1.5px] divide-line">
            {data.decided.map((request) => (
              <li key={request.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 text-[15px] leading-[21px]">
                <span>
                  <span className="font-semibold">{request.learner.name}</span>{" "}
                  <span className="text-fg2">
                    {day(londonDateOf(request.starts_at))} {time(request.starts_at)}
                  </span>
                </span>
                <span className={`font-semibold ${OUTCOME_CLASS[outcomeTone(requestOutcome(request))]}`}>
                  {decisionText(request)}
                  {request.decided_by ? ` · by ${request.decided_by}` : ""}
                  {(request.decided_at ?? request.closed_at) ? ` · ${shortDate((request.decided_at ?? request.closed_at)!)}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}

function WaitingCard({ request, showSchool }: { request: RequestSummary; showSchool: boolean }) {
  const date = londonDateOf(request.starts_at);
  const prefs = [
    request.preferences.transmission ? (request.preferences.transmission === "auto" ? "Automatic" : "Manual") : null,
    request.preferences.language,
    request.preferences.test_centre ? `Test centre: ${request.preferences.test_centre}` : null,
  ].filter(Boolean);
  return (
    <Link href={`/organisations/requests/${request.id}`} className="block rounded-card border-[1.5px] border-line bg-card p-5 hover:border-fg1">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[15px] font-semibold leading-[21px]">
            {request.learner.name}
            {showSchool && request.organisation?.name ? <span className="font-normal text-fg2"> · {request.organisation.name}</span> : null}
          </p>
          <p className="mt-1 font-heading text-2xl leading-tight tracking-[-0.02em]">
            {day(date)}, {time(request.starts_at)} to {time(request.ends_at)}
          </p>
          <p className="mt-1 text-sm leading-5 text-fg2">
            {request.lesson?.label ?? "Lesson"}
            {request.pickup_label ? ` · pickup near ${request.pickup_label}` : ""} · {requestPriceText(request)}
          </p>
          {prefs.length ? <p className="mt-1 text-sm leading-5 text-fg2">Asked for: {prefs.join(" · ")}</p> : null}
        </div>
        <div className="space-y-1.5 sm:text-right">
          {request.expired ? (
            <StatusPill label="Too late to book" tone="amber" className="sm:ml-auto" />
          ) : (
            <StatusPill label="Choose an instructor" tone="pink" className="sm:ml-auto" />
          )}
          <p className="text-sm leading-5 text-fg2">
            {request.learner_chose ? "Learner asked for" : "Suggested"}: <span className="font-semibold text-fg1">{request.instructor.name}</span>
          </p>
          {request.passed_instructors.length ? (
            <p className="text-sm leading-5 text-fg2">Already passed: {request.passed_instructors.map((p) => p.name).join(", ")}</p>
          ) : null}
        </div>
      </div>
    </Link>
  );
}

/** Who decides the school's requests: the school (here) or each instructor. */
function RoutingCard({
  school,
  showName,
  waiting,
}: {
  school: { id: string; name: string; request_routing: RequestRouting };
  showName: boolean;
  waiting: number;
}) {
  const router = useRouter();
  const [routing, setRouting] = useState<RequestRouting>(school.request_routing);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function change(next: RequestRouting) {
    if (busy || next === routing) return;
    if (next === "instructor" && !window.confirm("Send new requests straight to the instructor the learner picked or the system matched?")) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/organisations/api/request-routing", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ routing: next, organisation_id: school.id }),
      });
      const body = await readJson(response);
      if (!response.ok) {
        const info = apiError(body, response.status, "Could not change this.");
        setError(info.code === "requests_waiting" ? "Book, send or decline the requests waiting below first." : info.message);
        return;
      }
      setRouting(next);
      router.refresh();
    } catch {
      setError("Could not reach the server. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card aria-label={`Who decides requests${showName ? ` for ${school.name}` : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-base font-semibold leading-[21px]">
            New lesson requests go to{showName ? ` (${school.name})` : ""}
          </p>
          <p className="mt-0.5 text-sm leading-5 text-fg2">
            {routing === "school"
              ? "You. Instructors only see a lesson once you book it or send it to them."
              : "The instructor the learner picked, or the one Newdryve matched."}
          </p>
        </div>
        <div aria-busy={busy || undefined}>
          <Segmented
            label="Who gets new requests"
            value={routing}
            onChange={(value) => void change(value)}
            options={[
              { value: "school", label: "The office" },
              { value: "instructor", label: "Instructors" },
            ]}
          />
        </div>
      </div>
      {routing === "instructor" && waiting > 0 ? (
        <p className="mt-2 text-sm leading-5 text-fg2">{waiting} still waiting below from before.</p>
      ) : null}
      {error ? (
        <Notice tone="red" icon="alert" className="mt-3">
          <p>{error}</p>
        </Notice>
      ) : null}
    </Card>
  );
}
