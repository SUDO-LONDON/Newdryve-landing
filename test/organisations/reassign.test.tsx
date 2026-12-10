import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));

import ReassignLessons from "@/components/organisations/ReassignLessons";
import { assignedText, lessonLength, packageText, reasonText, type LessonToReassign, type ReassignMember } from "@/lib/organisations/reassign";

const ORG = "11111111-2222-4333-8444-555555555555";
const LESSON = "bbbbbbbb-2222-4333-8444-555555555555";
const OTHER = "cccccccc-2222-4333-8444-555555555555";
const BEN = "dddddddd-2222-4333-8444-555555555555";
const CARA = "eeeeeeee-2222-4333-8444-555555555555";

function lesson(over: Partial<LessonToReassign> = {}): LessonToReassign {
  return {
    booking_id: LESSON,
    status: "confirmed",
    // Wednesday 9 December 2026, 10:00–11:00 London.
    starts_at: "2026-12-09T10:00:00.000Z",
    ends_at: "2026-12-09T11:00:00.000Z",
    minutes: 60,
    learner_first_name: "Priya",
    former_instructor_first_name: "Anna",
    pickup_district: "NR2",
    package: { name: "10 hours intro", transmission: "manual" },
    ...over,
  };
}

const members: ReassignMember[] = [
  { instructor_id: BEN, name: "Ben Hart" },
  { instructor_id: CARA, name: "Cara Lee" },
];

type Call = { url: string; method: string; body: Record<string, unknown> | null };
function stubFetch(respond: (call: Call) => { status: number; body: unknown }) {
  const calls: Call[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const call = { url, method: init?.method ?? "GET", body: init?.body ? JSON.parse(String(init.body)) : null };
      calls.push(call);
      const { status, body } = respond(call);
      return new Response(JSON.stringify(body), { status });
    })
  );
  return calls;
}

afterEach(() => {
  vi.unstubAllGlobals();
  refresh.mockReset();
});

describe("lessons to reassign helpers", () => {
  it("words lengths, packages and what happened", () => {
    expect(lessonLength(60)).toBe("1 h");
    expect(lessonLength(90)).toBe("1 h 30 min");
    expect(lessonLength(45)).toBe("45 min");
    expect(packageText({ name: "Towing day", transmission: null })).toBe("Towing day");
    expect(packageText({ name: "10 hours", transmission: "auto" })).toBe("10 hours · automatic");
    expect(packageText(null)).toBeNull();
    expect(assignedText(lesson(), members[0]!)).toBe("Given to Ben Hart. Priya and Ben Hart have been told.");
    expect(assignedText(lesson({ status: "pending" }), members[0]!)).toBe("Sent to Ben Hart to accept. Priya has been told it is now with them.");
  });
});

describe("ReassignLessons", () => {
  it("shows each lesson with first names, the district and the package, never a price", () => {
    const { container } = render(<ReassignLessons organisationId={ORG} items={[lesson()]} members={members} />);
    expect(screen.getByText("Priya")).toBeTruthy();
    expect(screen.getByText("1 h · pickup in NR2 · 10 hours intro · manual")).toBeTruthy();
    expect(screen.getByText("Booked · was with Anna")).toBeTruthy();
    expect(container.textContent).not.toContain("£");
  });

  it("gives a lesson to the chosen instructor, naming the school, and takes it off the list", async () => {
    const calls = stubFetch(() => ({ status: 200, body: { booking: { id: LESSON, status: "confirmed" } } }));
    render(<ReassignLessons organisationId={ORG} items={[lesson(), lesson({ booking_id: OTHER, learner_first_name: "Noah" })]} members={members} />);
    const button = screen.getAllByRole("button", { name: "Give lesson" })[0]!;
    // Nothing to send until someone is chosen.
    expect((button as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("New instructor for Priya's lesson"), { target: { value: CARA } });
    fireEvent.click(button);

    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Given to Cara Lee. Priya and Cara Lee have been told."));
    expect(calls).toEqual([
      { url: `/organisations/api/lessons-to-reassign/${LESSON}/assign`, method: "POST", body: { instructor_id: CARA, organisation_id: ORG } },
    ]);
    expect(screen.queryByText("Priya")).toBeNull();
    expect(screen.getByText("Noah")).toBeTruthy();
    expect(refresh).toHaveBeenCalled();
  });

  it("explains a refusal in plain words and keeps the lesson", async () => {
    stubFetch(() => ({ status: 422, body: { error: "This learner's hours are for manual lessons…", code: "package_transmission" } }));
    render(<ReassignLessons organisationId={ORG} items={[lesson()]} members={members} />);
    fireEvent.change(screen.getByLabelText("New instructor for Priya's lesson"), { target: { value: BEN } });
    fireEvent.click(screen.getByRole("button", { name: "Give lesson" }));
    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toBe("This learner's hours are for a car that instructor doesn't teach. Choose someone else.")
    );
    expect(screen.getByText("Priya")).toBeTruthy();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("reads the list again when the lesson is no longer waiting", async () => {
    stubFetch(() => ({ status: 404, body: { error: "That lesson is not waiting for a new instructor", code: "lesson_not_reassignable" } }));
    render(<ReassignLessons organisationId={ORG} items={[lesson()]} members={members} />);
    fireEvent.change(screen.getByLabelText("New instructor for Priya's lesson"), { target: { value: BEN } });
    fireEvent.click(screen.getByRole("button", { name: "Give lesson" }));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toMatch(/already has a new instructor/));
    expect(refresh).toHaveBeenCalled();
  });

  it("shows the API's own message for a refusal it has no words for", async () => {
    stubFetch(() => ({ status: 409, body: { error: "This learner already has a lesson at that time.", code: "learner_lesson_clash" } }));
    render(<ReassignLessons organisationId={ORG} items={[lesson()]} members={members} />);
    fireEvent.change(screen.getByLabelText("New instructor for Priya's lesson"), { target: { value: BEN } });
    fireEvent.click(screen.getByRole("button", { name: "Give lesson" }));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("This learner already has a lesson at that time."));
  });

  it("says so when there is nothing to reassign", () => {
    render(<ReassignLessons organisationId={ORG} items={[]} members={[]} />);
    expect(screen.getByText(/Nothing to reassign/)).toBeTruthy();
  });

  it("lists the school's instructors to choose from", () => {
    render(<ReassignLessons organisationId={ORG} items={[lesson()]} members={members} />);
    const select = screen.getByLabelText("New instructor for Priya's lesson");
    expect(within(select).getAllByRole("option").map((o) => o.textContent)).toEqual(["Choose…", "Ben Hart", "Cara Lee"]);
  });
});

describe("why a lesson needs a new instructor (#875)", () => {
  it("words instructor_left and seat_paused, and treats a missing reason as a leaver's", () => {
    expect(reasonText({ reason: "instructor_left", former_instructor_first_name: "Anna" })).toEqual({ tag: "Left the school", detail: "Anna has left your school." });
    expect(reasonText({ reason: "seat_paused", former_instructor_first_name: "Anna" })).toEqual({
      tag: "Seat paused",
      detail: "Anna's seat is paused. Leave it and it stays with Anna once the pause ends.",
    });
    expect(reasonText({ former_instructor_first_name: null }).tag).toBe("Left the school");
    expect(reasonText({ reason: "seat_paused", former_instructor_first_name: null }).detail).toMatch(/^Their instructor's seat is paused/);
  });

  it("tells a paused seat's lesson apart from a leaver's on the list", () => {
    const { container } = render(
      <ReassignLessons
        organisationId={ORG}
        items={[
          lesson({ reason: "instructor_left" }),
          lesson({ booking_id: OTHER, learner_first_name: "Noah", former_instructor_first_name: "Ben", reason: "seat_paused" }),
        ]}
        members={members}
      />
    );
    const [left, paused] = screen.getAllByRole("listitem");
    expect(within(left!).getByText("Left the school")).toBeTruthy();
    expect(within(left!).getByText("Booked · was with Anna")).toBeTruthy();
    expect(within(left!).getByText("Anna has left your school.")).toBeTruthy();
    expect(within(paused!).getByText("Seat paused")).toBeTruthy();
    expect(within(paused!).getByText("Booked · with Ben")).toBeTruthy();
    expect(within(paused!).getByText(/Ben's seat is paused/)).toBeTruthy();
    expect(container.textContent).not.toMatch(/instructor_left|seat_paused/);
  });
});

