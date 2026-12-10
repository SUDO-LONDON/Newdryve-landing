import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const orgRead = vi.fn();
vi.mock("@/lib/organisations/portal", () => ({ orgRead: (...args: unknown[]) => orgRead(...args) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }), usePathname: () => "/organisations" }));

import ReassignPage from "@/app/organisations/(portal)/reassign/page";
import RequestPage from "@/app/organisations/(portal)/requests/[id]/page";

const ORG = "11111111-2222-4333-8444-555555555555";
const REQ = "aaaaaaaa-2222-4333-8444-555555555555";

afterEach(() => {
  orgRead.mockReset();
});

describe("Lessons to reassign page", () => {
  it("reads the school's instructors only when there is a lesson to give", async () => {
    orgRead.mockResolvedValueOnce({ organisation_id: ORG, items: [] });
    render(await ReassignPage());
    expect(orgRead).toHaveBeenCalledTimes(1);
    expect(orgRead.mock.calls[0]![0]).toBe("/v1/organisations/me/lessons-to-reassign");
    expect(screen.getByText(/Nothing to reassign/)).toBeTruthy();
  });

  it("offers the school's current instructors from its day", async () => {
    orgRead
      .mockResolvedValueOnce({
        organisation_id: ORG,
        items: [
          {
            booking_id: REQ, status: "confirmed", starts_at: "2026-12-09T10:00:00.000Z", ends_at: "2026-12-09T11:00:00.000Z", minutes: 60,
            learner_first_name: "Priya", former_instructor_first_name: "Anna", pickup_district: "NR2", package: null,
          },
        ],
      })
      .mockResolvedValueOnce({ date: "2026-12-04", organisation: { id: ORG, name: "Acme" }, instructors: [{ instructor_id: "i1", name: "Ben Hart", working_hours: [], items: [] }] });
    render(await ReassignPage());
    expect(orgRead.mock.calls[1]![0]).toMatch(/^\/v1\/organisations\/me\/calendar\?date=\d{4}-\d{2}-\d{2}$/);
    expect(screen.getByRole("option", { name: "Ben Hart" })).toBeTruthy();
  });
});

describe("Request page", () => {
  it("shows a request the API returns as no longer waiting as already dealt with, with what happened and nothing to book", async () => {
    orgRead.mockResolvedValueOnce({
      request: {
        id: REQ, organisation: { id: ORG, name: "Acme" }, learner: { name: "Priya S." },
        lesson: { code: "1h", label: "1 hour", duration_minutes: 60 },
        starts_at: "2026-12-09T10:00:00.000Z", ends_at: "2026-12-09T11:00:00.000Z", pickup_label: "Unthank Road, NR2",
        price_pence: 4000, status: "confirmed", waiting: false, expires_at: "2026-12-09T09:30:00.000Z", expired: false,
        requested_at: "2026-12-07T07:30:00.000Z", held_at: "2026-12-07T07:30:00.000Z", learner_chose: false,
        instructor: { id: "a", name: "Anna" }, passed_instructors: [],
        preferences: { transmission: "manual", language: null, gender_preference: null, test_centre: null },
        decision: "booked", outcome: "booked", decided_at: "2026-12-08T09:00:00.000Z", decided_by: "Sam", closed_at: "2026-12-08T09:00:00.000Z",
      },
      candidates: [],
      day: { date: "2026-12-09", organisation: { id: ORG, name: "Acme" }, instructors: [] },
    });
    render(await RequestPage({ params: Promise.resolve({ id: REQ }) }));
    expect(screen.getByText("Already dealt with")).toBeTruthy();
    expect(screen.getByRole("status", { name: "What happened to this request" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Book with/ })).toBeNull();
  });
});
