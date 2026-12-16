import type { LessonOverlap } from "@/lib/organisations/types";
import { day, londonDateOf, time } from "@/lib/organisations/format";
import { Notice } from "@/components/organisations/ui";

/**
 * Lessons one learner already holds at the same time (Newdryve #787).
 *
 * Nothing new can be booked over a learner's own lesson, so these were made
 * before that rule. Lessons still to come need one of them moved or
 * cancelled; two completed lessons only need checking (one may have been
 * recorded twice). Read-only: the school sorts it out with the instructors.
 * Renders nothing when there are none, or on an API that does not send them.
 */
const STATUS: Record<string, string> = {
  pending: "Requested",
  confirmed: "Confirmed",
  in_progress: "In progress",
  completed: "Completed",
};

function when(lesson: { starts_at: string; ends_at: string }): string {
  return `${day(londonDateOf(lesson.starts_at))}, ${time(lesson.starts_at)} to ${time(lesson.ends_at)}`;
}

export default function LessonOverlapsNotice({
  overlaps,
}: {
  overlaps?: LessonOverlap[] | null;
}) {
  const list = overlaps ?? [];
  if (!list.length) return null;
  const upcoming = list.filter((o) => !o.past);
  const past = list.filter((o) => o.past);
  const group = (title: string, help: string, items: LessonOverlap[]) =>
    items.length ? (
      <div className="mt-3">
        <p className="font-semibold">{title}</p>
        <p className="mt-0.5">{help}</p>
        <ul className="mt-2 space-y-2">
          {items.map((o) => (
            <li
              key={`${o.lessons[0].booking_id}:${o.lessons[1].booking_id}`}
              className="rounded-inner border border-line bg-card p-3"
            >
              <p className="font-bold">
                {o.learner_name}: {o.overlap_minutes}{" "}
                {o.overlap_minutes === 1 ? "minute" : "minutes"} overlap
              </p>
              <ul className="mt-1 space-y-0.5">
                {o.lessons.map((lesson) => (
                  <li key={lesson.booking_id}>
                    {when(lesson)} with {lesson.instructor_name} (
                    {STATUS[lesson.status] ?? "Booked"})
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>
    ) : null;
  return (
    <section role="status" aria-label="Overlapping lessons" className="mb-6">
      <Notice
        tone="amber"
        icon="alert"
        title={
          list.length === 1
            ? "1 learner has two lessons at the same time"
            : `${list.length} pairs of lessons overlap`
        }
      >
        <p>
          A learner can no longer book two lessons at once. These were booked
          before that changed, so nothing has been moved or cancelled for you.
        </p>
        {group(
          "Still to come",
          "Ask one of the instructors to move or cancel their lesson.",
          upcoming,
        )}
        {group(
          "Already taught",
          "Check both lessons really happened and were charged correctly.",
          past,
        )}
      </Notice>
    </section>
  );
}
