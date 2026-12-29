import MemberSickDays from "@/components/organisations/MemberSickDays";
import RemoveMemberButton from "@/components/organisations/RemoveMemberButton";
import SeatPauseButton from "@/components/organisations/SeatPauseButton";
import { diaryUpdatedLabel, formatPence, memberRecord90d, organisationTotals, seatLabel, type OpsOrganisationWithMembers } from "@/lib/ops/types";
import { prepaidText, shortDate, time } from "@/lib/organisations/format";
import { payoutsEmptyCopy, payoutsEmptyReason } from "@/lib/organisations/payouts";
import { unavailableNotice, type UnavailableOrganisation } from "@/lib/organisations/unavailable";
import { Card, CardHeader, EmptyCopy, KV, Notice, PageHeading, PillLink, Row, Stat, StatusPill } from "@/components/organisations/ui";

export default function OrganisationPortalClient({
  organisations,
  unavailable = [],
}: {
  organisations: OpsOrganisationWithMembers[];
  /** Schools of this admin that have been cancelled (#499). */
  unavailable?: UnavailableOrganisation[];
}) {
  const notice = unavailableNotice(unavailable);
  // Every school this login has is cancelled: say that, not a portal
  // of zeroes and "not linked to an organisation".
  if (!organisations.length && notice) {
    return (
      <Notice tone="amber" icon="alert" title={notice.title} titleAs="h2" role="status">
        <p>{notice.body}</p>
      </Notice>
    );
  }
  const allMembers = organisations.flatMap((organisation) => organisation.members);
  const totals = organisationTotals(allMembers);

  // An admin can be mapped to more than one school, so everything here sums
  // across them rather than assuming a single organisation.
  const window = organisations[0]?.activity?.window_days ?? 30;
  const rollup = organisations.reduce(
    (acc, org) => {
      const a = org.activity;
      if (a) {
        acc.completed += a.completed;
        acc.cancelled += a.cancelled;
        acc.no_show += a.no_show;
        acc.upcoming += a.upcoming;
        acc.revenue_pence += a.revenue_pence;
        acc.prepaid_lessons += a.prepaid_lessons ?? 0;
        acc.prepaid_value_pence += a.prepaid_value_pence ?? 0;
        acc.finished += a.completed + a.cancelled + a.no_show;
        a.series.forEach((day, i) => {
          acc.series[i] = acc.series[i]
            ? {
                date: day.date,
                lessons: acc.series[i].lessons + day.lessons,
                revenue_pence: acc.series[i].revenue_pence + day.revenue_pence,
              }
            : { ...day };
        });
      }
      acc.payouts_total_pence += org.payouts_total_pence ?? 0;
      return acc;
    },
    {
      completed: 0, cancelled: 0, no_show: 0, upcoming: 0, revenue_pence: 0,
      finished: 0, payouts_total_pence: 0, prepaid_lessons: 0, prepaid_value_pence: 0,
      series: [] as Array<{ date: string; lessons: number; revenue_pence: number }>,
      completion_rate: null as number | null,
    }
  );
  rollup.completion_rate = rollup.finished > 0 ? Math.round((rollup.completed / rollup.finished) * 100) : null;

  const peak = rollup.series.reduce((n, day) => Math.max(n, day.lessons), 0);
  const liveLessons = organisations.flatMap((org) => org.live_lessons ?? []);
  const upcoming = organisations
    .flatMap((org) => org.upcoming_today ?? [])
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const payouts = organisations
    .flatMap((org) => org.payouts ?? [])
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  const payoutsEmpty = payouts.length ? null : payoutsEmptyReason(organisations);
  const payoutsEmptyText = payoutsEmpty
    ? payoutsEmptyCopy(payoutsEmpty, organisations[0]?.payouts_window_days ?? 60)
    : null;
  const learners = organisations
    .flatMap((org) => org.learner_progress ?? [])
    .sort((a, b) => b.readiness_percent - a.readiness_percent);
  const testReady = learners.filter((l) => l.readiness_percent >= 85).length;

  return (
    <div className="space-y-6">
      <PageHeading title={organisations.length === 1 ? organisations[0]?.name ?? "Overview" : "Your schools"}>
        Who is out now, the last {window} days, and your instructors.
      </PageHeading>

      {notice && organisations.length ? (
        <Notice tone="amber" icon="alert" title={notice.title} role="status">
          <p>{notice.body}</p>
        </Notice>
      ) : null}

      {/* Now first, then the last month, then the people. A school opening
          this wants to know what is happening at this moment before it wants
          a total: a revenue figure answers a question nobody is asking at
          nine in the morning. The one highlight is "On the road now". */}
      <section aria-label="Right now and the last month" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="In a lesson now" value={String(totals.inLesson)} />
        <Stat label="Linked instructors" value={String(totals.instructors)} />
        <Stat
          label={`Completed, last ${window} days`}
          value={String(rollup.completed)}
          sub={rollup.completion_rate == null ? undefined : `${rollup.completion_rate}% of finished lessons`}
        />
        <Stat
          label={`Lesson revenue, last ${window} days`}
          value={formatPence(rollup.revenue_pence)}
          // Completed lessons only, so it differs from an instructor's own
          // takings, which add no-show and late-cancellation fees (QA #43).
          sub={[
            rollup.payouts_total_pence ? `Completed lessons, ${formatPence(rollup.payouts_total_pence)} paid out` : "Completed lessons only",
            prepaidText(rollup.prepaid_lessons, rollup.prepaid_value_pence) ? `Plus ${prepaidText(rollup.prepaid_lessons, rollup.prepaid_value_pence)}` : null,
          ].filter(Boolean).join(". ")}
        />
        <Stat label="Booked ahead" value={String(rollup.upcoming)} />
        <Stat label={`Cancelled, last ${window} days`} value={String(rollup.cancelled)} />
        <Stat label={`No-shows, last ${window} days`} value={String(rollup.no_show)} />
        <Stat label="Lifetime revenue" value={formatPence(totals.revenuePence)} />
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        {liveLessons.length ? (
          <Card tone="mint" aria-labelledby="overview-live">
            <CardHeader id="overview-live" title="On the road now" note={`${liveLessons.length} lesson${liveLessons.length === 1 ? "" : "s"}`} />
            <div className="mt-2">
              {liveLessons.map((lesson, index) => (
                <Row
                  key={lesson.id}
                  first={index === 0}
                  title={`${lesson.instructor_name} with ${lesson.learner_name}`}
                  sub={lesson.pickup_address || undefined}
                  right={`${timeOnly(lesson.starts_at)} to ${timeOnly(lesson.ends_at)}`}
                />
              ))}
            </div>
          </Card>
        ) : null}

        {upcoming.length ? (
          <Card aria-labelledby="overview-today">
            {/* upcoming_today runs to London midnight, not a rolling day. */}
            <CardHeader id="overview-today" title="Rest of today" note={upcoming.length > 8 ? `First 8 of ${upcoming.length}` : undefined} />
            <div className="mt-2">
              {upcoming.slice(0, 8).map((lesson, index) => (
                <Row
                  key={lesson.id}
                  first={index === 0}
                  title={`${lesson.instructor_name} with ${lesson.learner_name}`}
                  right={
                    <span className="flex items-center gap-2">
                      {lesson.status === "pending" ? <StatusPill label="Awaiting confirmation" tone="amber" /> : null}
                      {timeOnly(lesson.starts_at)}
                    </span>
                  }
                />
              ))}
            </div>
          </Card>
        ) : null}
      </div>

      {/* Thirty days, one bar a day. The shape is the point: one month's
          total hides a bad fortnight followed by a good one. */}
      {rollup.series.length ? (
        <Card aria-labelledby="overview-series">
          <CardHeader id="overview-series" title="Lessons a day" note={`Last ${window} days, busiest ${peak} in a day`} />
          <div className="mt-5 flex h-28 items-end gap-[3px]" role="img" aria-label={`Completed lessons a day over the last ${window} days, busiest ${peak}`}>
            {rollup.series.map((day) => (
              <div
                key={day.date}
                title={`${day.date}: ${day.lessons} lesson${day.lessons === 1 ? "" : "s"}, ${formatPence(day.revenue_pence)}`}
                className={`flex-1 rounded-t-[4px] ${day.lessons ? "bg-primary" : "bg-line"}`}
                // A day with nothing still gets a hairline, or the axis
                // vanishes and a quiet week reads as missing data.
                style={{ height: `${peak ? Math.max(2, Math.round((day.lessons / peak) * 100)) : 2}%` }}
              />
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[13px] text-fg3">
            <span>{dateOnly(rollup.series[0]?.date ?? "")}</span>
            <span>{dateOnly(rollup.series[rollup.series.length - 1]?.date ?? "")}</span>
          </div>
        </Card>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-2">
        {/* Learner progress rather than lesson notes. Notes are free text an
            instructor wrote about a named person, and a school does not need
            to read them to run itself. Readiness answers the same question,
            who is close and who is stuck, without handing over someone's
            written character assessment. */}
        {learners.length ? (
          <Card aria-labelledby="overview-learners">
            <CardHeader
              id="overview-learners"
              title="Learner progress"
              note={`${learners.length} learner${learners.length === 1 ? "" : "s"}${testReady ? `, ${testReady} near test standard` : ""}`}
            />
            <ul className="mt-4 space-y-4">
              {learners.slice(0, 20).map((learner) => (
                <li key={learner.id}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                    <p className="text-[15px] font-semibold">{learner.name}</p>
                    <p className="text-[13px] text-fg2">
                      {learner.skills_competent}/{learner.skills_total} skills, {learner.lessons_completed} lesson
                      {learner.lessons_completed === 1 ? "" : "s"}
                      {learner.last_lesson_at ? `, last ${dateOnly(learner.last_lesson_at)}` : ""}
                    </p>
                  </div>
                  <div
                    className="mt-1.5 h-2 overflow-hidden rounded-full bg-grey"
                    role="img"
                    aria-label={`${learner.name}, ${learner.readiness_percent}% test ready`}
                  >
                    {/* Mint only near test standard. A full-looking bar on a
                        learner at 30% would tell a school the opposite of the
                        truth at a glance. */}
                    <div
                      className={`h-full rounded-full ${learner.readiness_percent >= 85 ? "bg-primary" : "bg-fg3"}`}
                      style={{ width: `${Math.max(2, learner.readiness_percent)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        ) : null}

        {payouts.length ? (
          <Card aria-labelledby="overview-payouts">
            <CardHeader id="overview-payouts" title="Payouts" />
            <p className="mt-1 text-sm text-fg2">Paid by Stripe straight to each instructor&rsquo;s own account.</p>
            <div className="mt-2">
              {payouts.slice(0, 8).map((payout, index) => (
                <KV
                  key={`${payout.created_at}-${index}`}
                  first={index === 0}
                  label={`${payout.status === "paid" ? "Paid" : payout.status}${payout.arrival_date ? `, ${dateOnly(payout.arrival_date)}` : ""}`}
                  value={formatPence(payout.amount_pence)}
                />
              ))}
            </div>
          </Card>
        ) : payoutsEmptyText ? (
          // Why there is nothing to list (#876), not a section that silently
          // disappears and leaves the school wondering.
          <Card aria-labelledby="payouts-empty-heading">
            <CardHeader id="payouts-empty-heading" title="Payouts" />
            <p className="mt-3 text-[15px] font-semibold">{payoutsEmptyText.title}</p>
            <p className="mt-1 text-sm text-fg2">{payoutsEmptyText.body}</p>
          </Card>
        ) : null}
      </div>

      {organisations.map((organisation) => {
        const summary = organisationTotals(organisation.members);
        return (
          <Card key={organisation.id} aria-labelledby={`school-${organisation.id}`}>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 id={`school-${organisation.id}`} className="font-heading text-2xl leading-tight tracking-[-0.02em]">
                  {organisation.name}
                </h2>
                <p className="mt-1 text-sm text-fg2">
                  {summary.instructors} linked instructor{summary.instructors === 1 ? "" : "s"}, {summary.inLesson} in a lesson
                </p>
              </div>
              <StatusPill label={schoolStatusLabel(organisation.status)} tone={organisation.status === "active" ? "mint" : "grey"} />
            </div>

            {organisation.members.length === 0 ? (
              <EmptyCopy icon="users" title="No instructors yet" body="Instructors appear here once they join your school with its code in the app." />
            ) : (
              <ul className="mt-4" aria-label={`Instructors at ${organisation.name}`}>
                {organisation.members.map((member, index) => (
                  <li key={member.id} className={`py-4 ${index ? "border-t-[1.5px] border-line" : ""}`}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1.5">
                        <div>
                          <p className="text-base font-semibold">{member.display_name}</p>
                          <p className="text-sm text-fg2 [overflow-wrap:anywhere]">{member.email || member.instructor_id}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusPill label={presenceLabel(member.lesson_presence)} tone={member.lesson_presence === "in_lesson" ? "mint" : "grey"} />
                          {member.status !== "linked" ? <StatusPill label={memberStatusLabel(member.status)} tone="amber" /> : null}
                          {member.seat?.status === "paused" ? <StatusPill label={seatLabel(member.seat)} tone="amber" /> : null}
                          {member.assistant_linked ? <StatusPill label="WhatsApp" tone="mint" title="Keeps their Newdryve diary from WhatsApp" /> : null}
                        </div>
                        {member.seat?.status === "paused" && member.seat.paused_by ? (
                          <p className="text-sm text-fg2">{member.seat.paused_by === "instructor" ? "Paused by the instructor" : "Paused by your school"}</p>
                        ) : null}
                        {member.active_lesson_label ? <p className="text-sm text-fg2">{member.active_lesson_label}</p> : null}
                      </div>
                      <div className="flex flex-wrap items-start gap-2">
                        {member.seat ? (
                          <SeatPauseButton
                            endpoint={`/organisations/api/members/${encodeURIComponent(member.instructor_id)}/seat?organisation_id=${encodeURIComponent(organisation.id)}`}
                            seat={member.seat}
                            instructorName={member.display_name}
                          />
                        ) : null}
                        <MemberSickDays
                          instructorId={member.instructor_id}
                          instructorName={member.display_name}
                          organisationId={organisation.id}
                        />
                        <RemoveMemberButton
                          endpoint={`/organisations/api/members/${encodeURIComponent(member.instructor_id)}?organisation_id=${encodeURIComponent(organisation.id)}`}
                          instructorName={member.display_name}
                          organisationName={organisation.name}
                        />
                      </div>
                    </div>
                    <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4">
                      <MemberFact label="Lessons" value={String(member.lesson_count)} />
                      <MemberFact label="Revenue" value={formatPence(member.revenue_pence)} />
                      <MemberFact label="Last 90 days" value={memberRecord90d(member)} />
                      <MemberFact label="Diary updated" value={diaryUpdatedLabel(member)} />
                    </dl>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        );
      })}

      {organisations.length === 0 ? (
        <Card>
          <EmptyCopy
            icon="building"
            title="No school access yet"
            body="This account is signed in, but Newdryve has not linked it to a school."
            action={<PillLink href="/organisations/login" variant="secondary" small>Back to sign in</PillLink>}
          />
        </Card>
      ) : null}
    </div>
  );
}

function MemberFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[13px] text-fg2">{label}</dt>
      <dd className="text-[15px] font-semibold">{value}</dd>
    </div>
  );
}

function memberStatusLabel(status: string): string {
  if (status === "invited") return "Invited";
  if (status === "inactive") return "Inactive";
  return status;
}

function schoolStatusLabel(status: string): string {
  if (status === "active") return "Active";
  if (status === "closed") return "Cancelled";
  return status.charAt(0).toUpperCase() + status.slice(1);
}

// London time, whichever timezone the server renders in: these were showing
// UTC (an hour early all summer) when rendered on the server.
const timeOnly = (iso: string) => time(iso);
const dateOnly = (iso: string) => shortDate(iso);

function presenceLabel(value: string): string {
  if (value === "in_lesson") return "In lesson";
  if (value === "available") return "Available";
  if (value === "offline") return "Offline";
  return "Unknown";
}
