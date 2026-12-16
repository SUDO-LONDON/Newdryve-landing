import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import LessonOverlapsNotice from "@/components/organisations/LessonOverlapsNotice";
import type { LessonOverlap } from "@/lib/organisations/types";

// Newdryve #787: the school is shown lessons one learner already holds at
// the same time (GET /v1/organisations/me/learners `lesson_overlaps`).
const lesson = (id: string, instructor: string, startsAt: string, endsAt: string, status = "confirmed") => ({
  booking_id: id, instructor_id: `i-${id}`, instructor_name: instructor, organisation_id: "org", starts_at: startsAt, ends_at: endsAt, status,
});
const UPCOMING: LessonOverlap = {
  student_id: "ella", learner_name: "Ella Learner", past: false, overlap_minutes: 15,
  overlap_starts_at: "2026-12-10T19:30:00.000Z", overlap_ends_at: "2026-12-10T19:45:00.000Z",
  lessons: [
    lesson("beth", "Beth Instructor", "2026-12-10T18:45:00Z", "2026-12-10T19:45:00Z"),
    lesson("aaron", "Aaron Instructor", "2026-12-10T19:30:00Z", "2026-12-10T20:30:00Z", "pending"),
  ],
};
const PAST: LessonOverlap = {
  student_id: "noah", learner_name: "Noah Learner", past: true, overlap_minutes: 1,
  // British Summer Time: 09:00 UTC is 10:00 in London.
  overlap_starts_at: "2026-07-01T09:59:00.000Z", overlap_ends_at: "2026-07-01T10:00:00.000Z",
  lessons: [
    lesson("one", "Beth Instructor", "2026-07-01T09:00:00Z", "2026-07-01T10:00:00Z", "completed"),
    lesson("two", "Aaron Instructor", "2026-07-01T09:59:00Z", "2026-07-01T11:00:00Z", "completed"),
  ],
};

describe("LessonOverlapsNotice", () => {
  it("renders nothing with no overlaps, or on an API that sends none", () => {
    expect(render(<LessonOverlapsNotice overlaps={[]} />).container.innerHTML).toBe("");
    expect(render(<LessonOverlapsNotice overlaps={undefined} />).container.innerHTML).toBe("");
    expect(render(<LessonOverlapsNotice overlaps={null} />).container.innerHTML).toBe("");
  });

  it("names the learner, both instructors and both London times of a lesson still to come", () => {
    render(<LessonOverlapsNotice overlaps={[UPCOMING]} />);
    const notice = screen.getByRole("status", { name: "Overlapping lessons" });
    expect(within(notice).getByText("1 learner has two lessons at the same time")).toBeTruthy();
    expect(within(notice).getByText("Still to come")).toBeTruthy();
    expect(within(notice).getByText("Ella Learner: 15 minutes overlap")).toBeTruthy();
    expect(within(notice).getByText("Thu 10 Dec, 6:45pm to 7:45pm with Beth Instructor (Confirmed)")).toBeTruthy();
    expect(within(notice).getByText("Thu 10 Dec, 7:30pm to 8:30pm with Aaron Instructor (Requested)")).toBeTruthy();
    expect(within(notice).queryByText("Already taught")).toBeNull();
  });

  it("lists completed pairs apart, to be checked rather than moved", () => {
    render(<LessonOverlapsNotice overlaps={[UPCOMING, PAST]} />);
    const notice = screen.getByRole("status", { name: "Overlapping lessons" });
    expect(within(notice).getByText("2 pairs of lessons overlap")).toBeTruthy();
    expect(within(notice).getByText("Already taught")).toBeTruthy();
    expect(within(notice).getByText("Noah Learner: 1 minute overlap")).toBeTruthy();
    expect(within(notice).getByText("Wed 1 Jul, 10:00am to 11:00am with Beth Instructor (Completed)")).toBeTruthy();
    // It offers nothing that changes a lesson.
    expect(within(notice).queryAllByRole("button")).toHaveLength(0);
    expect(within(notice).queryAllByRole("link")).toHaveLength(0);
  });
});
