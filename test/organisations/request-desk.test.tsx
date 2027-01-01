import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));

import RequestDesk from "@/components/organisations/RequestDesk";
import RequestsView from "@/components/organisations/RequestsView";
import SchoolDayBoard from "@/components/organisations/SchoolDayBoard";
import { decisionText, londonMinutes, milesText, requestOutcome } from "@/lib/organisations/requests";
import type { DeskCandidate, RequestDetailResponse, RequestSummary, RequestsResponse, SchoolDay } from "@/lib/organisations/requests";

const ORG = "11111111-2222-4333-8444-555555555555";
const REQ = "aaaaaaaa-2222-4333-8444-555555555555";

function summary(overrides: Partial<RequestSummary> = {}): RequestSummary {
  return {
    id: REQ,
    organisation: { id: ORG, name: "Chilled Driving School" },
    learner: { name: "Priya S." },
    lesson: { code: "1h", label: "1 hour", duration_minutes: 60 },
    // Wednesday 18 November 2026, 10:00–11:00 London.
    starts_at: "2026-11-18T10:00:00.000Z",
    ends_at: "2026-11-18T11:00:00.000Z",
    pickup_label: "Unthank Road, NR2",
    price_pence: 4000,
    status: "pending",
    waiting: true,
    expires_at: "2026-11-18T09:30:00.000Z",
    expired: false,
    requested_at: "2026-11-16T07:30:00.000Z",
    held_at: "2026-11-16T07:30:00.000Z",
    learner_chose: false,
    instructor: { id: "a", name: "Anna" },
    passed_instructors: [],
    preferences: { transmission: "manual", language: null, gender_preference: null, test_centre: null },
    decision: null,
    decided_at: null,
    decided_by: null,
    ...overrides,
  };
}

function candidate(overrides: Partial<DeskCandidate> & { instructor_id: string; name: string }): DeskCandidate {
  return {
    available: true,
    unavailable_reason: null,
    warnings: [],
    recommended: false,
    current: false,
    learner_chose: false,
    miles: null,
    distance_from: null,
    previous_lesson: null,
    next_lesson: null,
    lessons_that_day: 0,
    price_pence: 4000,
    ...overrides,
  };
}

const DAY: SchoolDay = {
  date: "2026-11-18",
  organisation: { id: ORG, name: "Chilled Driving School" },
  instructors: [
    { instructor_id: "a", name: "Anna", working_hours: [{ start: "09:00", end: "17:00" }], items: [{ kind: "request", id: REQ, starts_at: "2026-11-18T10:00:00.000Z", ends_at: "2026-11-18T11:00:00.000Z", title: "Priya S.", held_by_school: true }] },
    { instructor_id: "b", name: "Ben", working_hours: [{ start: "09:00", end: "17:00" }], items: [{ kind: "lesson", id: "l1", starts_at: "2026-11-18T07:30:00.000Z", ends_at: "2026-11-18T08:30:00.000Z", title: "Sam T.", status: "confirmed" }] },
    { instructor_id: "c", name: "Cara", working_hours: [], items: [{ kind: "private", id: null, starts_at: "2026-11-18T14:00:00.000Z", ends_at: "2026-11-18T15:00:00.000Z", title: "Private lesson" }] },
  ],
};

function detail(): RequestDetailResponse {
  return {
    request: summary(),
    candidates: [
      candidate({ instructor_id: "b", name: "Ben", recommended: true, miles: 0.5, distance_from: { kind: "previous_lesson", label: "Earlham Road, NR2", at: "2026-11-18T08:30:00.000Z" }, lessons_that_day: 1 }),
      candidate({ instructor_id: "a", name: "Anna", current: true, miles: 2.4, distance_from: { kind: "test_centre", label: "Norwich (Peachman Way)", at: null } }),
      candidate({ instructor_id: "c", name: "Cara", available: false, unavailable_reason: "busy" }),
    ],
    day: DAY,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  refresh.mockReset();
});

describe("request desk helpers", () => {
  it("reads London minutes from instants and wall-clock times, and words distances", () => {
    expect(londonMinutes("09:30")).toBe(570);
    // British Summer Time: 08:00Z is 09:00 in London.
    expect(londonMinutes("2026-07-01T08:00:00.000Z")).toBe(540);
    expect(londonMinutes("2026-11-18T10:00:00.000Z")).toBe(600);
    expect(milesText(0.5)).toBe("0.5 miles");
    expect(milesText(1)).toBe("1 mile");
    expect(milesText(12.4)).toBe("12 miles");
    expect(milesText(null)).toBeNull();
    expect(decisionText(summary({ decision: "sent", status: "confirmed", instructor: { id: "b", name: "Ben" } }))).toBe("Ben accepted");
    expect(decisionText(summary({ decision: "booked", status: "confirmed", instructor: { id: "b", name: "Ben" } }))).toBe("Booked with Ben");
  });
});

describe("RequestDesk", () => {
  it("pre-selects the recommended instructor and books with them", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ booking: { id: REQ }, decision: "book" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    render(<RequestDesk data={detail()} />);
    expect(screen.getByText("Recommended")).toBeTruthy();
    expect(screen.getByText(/0.5 miles from their 8:30am drop-off \(Earlham Road, NR2\)/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Book with Ben" }));
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("Booked with Ben"));
    expect(fetchMock).toHaveBeenCalledWith(
      `/organisations/api/requests/${REQ}/decide`,
      expect.objectContaining({ method: "POST", body: JSON.stringify({ decision: "book", instructor_id: "b", organisation_id: ORG }) })
    );
  });

  it.each([
    ["refunded", "£90.00 is going back to Priya S.'s card"],
    ["failed", "the £90.00 refund didn't go through"],
  ])("says a paid trial is refunded before declining it, and what happened after (%s)", async (status, text) => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ decision: "decline", refund: { status, amount_pence: 9000 } }), { status: 200 })));
    const data = detail();
    data.request.decline_refund_pence = 9000;
    render(<RequestDesk data={data} />);
    fireEvent.click(screen.getByRole("button", { name: "Nobody can take it: decline" }));
    expect(screen.getByText(/This refunds £90.00 to Priya S\.'s card/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Reason"), { target: { value: "No automatic there" } });
    fireEvent.click(screen.getByRole("button", { name: "Decline and refund £90.00" }));
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain(text));
  });

  it("declines only with a reason, and sends it", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ booking: { id: REQ }, decision: "decline" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    render(<RequestDesk data={detail()} />);
    fireEvent.click(screen.getByRole("button", { name: "Nobody can take it: decline" }));
    const confirm = screen.getByRole("button", { name: "Decline the request" }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("Reason"), { target: { value: "No automatic car that week" } });
    fireEvent.click(confirm);
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("Declined."));
    expect(fetchMock).toHaveBeenCalledWith(
      `/organisations/api/requests/${REQ}/decide`,
      expect.objectContaining({ method: "POST", body: JSON.stringify({ decision: "decline", reason: "No automatic car that week", organisation_id: ORG }) })
    );
  });

  it("a booked lesson still to come can be cancelled with a reason; a past or finished one cannot", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ booking: { id: REQ } }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const ahead = new Date(Date.now() + 3 * 86_400_000).toISOString();
    const booked = { waiting: false, status: "confirmed", decision: "booked" as const, instructor: { id: "b", name: "Ben" } };
    const view = render(<RequestDesk data={{ ...detail(), request: summary({ ...booked, starts_at: ahead }), candidates: [] }} />);
    fireEvent.click(screen.getByRole("button", { name: "Cancel this lesson" }));
    fireEvent.change(screen.getByLabelText("Reason"), { target: { value: "Ben is unwell" } });
    fireEvent.click(screen.getByRole("button", { name: "Cancel the lesson" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
      `/organisations/api/bookings/${REQ}/cancel`,
      expect.objectContaining({ method: "POST", body: JSON.stringify({ reason: "Ben is unwell", organisation_id: ORG }) })
    ));
    view.unmount();
    render(<RequestDesk data={{ ...detail(), request: summary({ ...booked, starts_at: "2020-01-01T10:00:00.000Z" }), candidates: [] }} />);
    expect(screen.queryByRole("button", { name: "Cancel this lesson" })).toBeNull();
    cleanup();
    render(<RequestDesk data={{ ...detail(), request: summary({ ...booked, status: "completed", starts_at: ahead }), candidates: [] }} />);
    expect(screen.queryByRole("button", { name: "Cancel this lesson" })).toBeNull();
  });

  /** The same request for a lesson still to come: only those can be moved. */
  const upcoming = (): RequestDetailResponse => ({ ...detail(), request: { ...detail().request, starts_at: "2099-06-30T09:00:00.000Z", ends_at: "2099-06-30T10:00:00.000Z" } });

  it("asks the learner to move the lesson to another time, in London time, and shows their answer", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ reschedule_proposal: { id: "o1", status: "pending" } }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const view = render(<RequestDesk data={upcoming()} />);
    fireEvent.click(screen.getByRole("button", { name: "Ask to move this lesson" }));
    const send = screen.getAllByRole("button", { name: "Send to the learner" }).at(-1) as HTMLButtonElement;
    expect(send.disabled).toBe(true);
    // 1 July: British Summer Time, so 2:30pm in London is 13:30 UTC.
    fireEvent.change(screen.getByLabelText("New day"), { target: { value: "2027-07-01" } });
    fireEvent.change(screen.getByLabelText("New start time"), { target: { value: "14:30" } });
    fireEvent.change(screen.getByLabelText(/^Reason/), { target: { value: " Car is in for a service " } });
    fireEvent.click(send);
    await waitFor(() => expect(screen.getByText(/has been asked\. The lesson moves only if they accept/)).toBeTruthy());
    expect(fetchMock).toHaveBeenCalledWith(
      `/organisations/api/bookings/${REQ}/reschedule-offers`,
      expect.objectContaining({ method: "POST", body: JSON.stringify({ starts_at: "2027-07-01T13:30:00.000Z", note: "Car is in for a service", organisation_id: ORG }) })
    );
    view.unmount();

    const offer = { id: "o1", new_starts_at: "2027-07-01T13:30:00.000Z", original_starts_at: "2027-06-30T09:00:00.000Z", note: null };
    render(<RequestDesk data={{ ...upcoming(), reschedule_offer: { ...offer, status: "pending" } }} />);
    expect(screen.getByText(/to move this lesson to 1 July 2027, 2:30pm\. They haven't answered yet\./)).toBeTruthy();
    cleanup();
    render(<RequestDesk data={{ ...upcoming(), reschedule_offer: { ...offer, status: "declined" } }} />);
    expect(screen.getByText(/declined 1 July 2027, 2:30pm\. The lesson stays as booked\. You can ask again\./)).toBeTruthy();
  });

  it("says so when the instructor is not free at the new time", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: { code: "conflict", message: "x", details: { code: "slot_unavailable" } } }), { status: 409 })));
    render(<RequestDesk data={upcoming()} />);
    fireEvent.click(screen.getByRole("button", { name: "Ask to move this lesson" }));
    fireEvent.change(screen.getByLabelText("New day"), { target: { value: "2027-07-01" } });
    fireEvent.change(screen.getByLabelText("New start time"), { target: { value: "14:30" } });
    fireEvent.click(screen.getAllByRole("button", { name: "Send to the learner" }).at(-1)!);
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("The instructor is not free at that time"));
  });

  it("suggests a different pickup, and shows the learner's answer", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ pickup_proposal: { id: "p1", status: "pending" } }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const view = render(<RequestDesk data={detail()} />);
    const send = screen.getByRole("button", { name: "Send to the learner" }) as HTMLButtonElement;
    expect(send.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Pickup address"), { target: { value: " 40 Unthank Road, Norwich NR2 2RB " } });
    fireEvent.click(send);
    await waitFor(() => expect(screen.getByText(/You suggested 40 Unthank Road, Norwich NR2 2RB\./)).toBeTruthy());
    expect(fetchMock).toHaveBeenCalledWith(
      `/organisations/api/requests/${REQ}/pickup-proposals`,
      expect.objectContaining({ method: "POST", body: JSON.stringify({ pickup_address: "40 Unthank Road, Norwich NR2 2RB", organisation_id: ORG }) })
    );
    // Waiting on the learner: no second suggestion until they answer.
    expect(screen.queryByLabelText("Pickup address")).toBeNull();
    view.unmount();

    const proposal = { id: "p1", pickup_address: "40 Unthank Road", created_at: "2026-11-16T08:00:00.000Z", responded_at: "2026-11-16T08:05:00.000Z" };
    render(<RequestDesk data={{ ...detail(), pickup_proposal: { ...proposal, status: "declined" } }} />);
    expect(screen.getByText(/declined 40 Unthank Road\. Their own pickup stands\. You can suggest another\./)).toBeTruthy();
    expect(screen.getByLabelText("Pickup address")).toBeTruthy();
    cleanup();
    render(<RequestDesk data={{ ...detail(), pickup_proposal: { ...proposal, status: "accepted" } }} />);
    expect(screen.getByText(/accepted 40 Unthank Road\. That is the pickup now\./)).toBeTruthy();
  });

  it("explains a pickup that is too far in plain words", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: { code: "validation_failed", message: "x", details: { code: "pickup_too_far" } } }), { status: 422 })));
    render(<RequestDesk data={detail()} />);
    fireEvent.change(screen.getByLabelText("Pickup address"), { target: { value: "Somewhere across town" } });
    fireEvent.click(screen.getByRole("button", { name: "Send to the learner" }));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("more than half a mile"));
  });

  it("shows what was paid on the request itself, and no usual-price comparison against £0", () => {
    const paid = summary({ price_pence: 0, paid_with: { name: "2 hour trial lesson", price_pence: 9000, minutes_total: 120 }, lesson: { code: "2h", label: "2 hour lesson", duration_minutes: 120 } });
    render(<RequestDesk data={{ ...detail(), request: paid }} />);
    expect(screen.getByText(/£90\.00 paid · 2 hour trial lesson/)).toBeTruthy();
    expect(screen.queryByText(/£0\.00/)).toBeNull();
    expect(screen.queryByText(/usual price/)).toBeNull();
  });

  it("says when the office must tell the instructor itself, and keeps saying it once the page has refreshed", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ booking: { id: REQ }, decision: "book", instructor_told: false }), { status: 200 })));
    const view = render(<RequestDesk data={detail()} />);
    fireEvent.click(screen.getByRole("button", { name: "Book with Ben" }));
    await waitFor(() => expect(screen.getByText(/Ben has not: let them know yourself/)).toBeTruthy());
    view.rerender(<RequestDesk data={{ ...detail(), request: summary({ waiting: false, status: "confirmed", decision: "booked", instructor: { id: "b", name: "Ben" } }), candidates: [] }} />);
    expect(screen.getByText(/Ben has not: let them know yourself/)).toBeTruthy();
  });

  it("shows an operator the requests without who gets new ones", () => {
    const data: RequestsResponse = { generated_at: "", organisations: [{ id: ORG, name: "Chilled Driving School", request_routing: "school" }], waiting: [summary()], decided: [] };
    const admin = render(<RequestsView data={data} />);
    expect(screen.getByText(/New lesson requests go to/)).toBeTruthy();
    admin.unmount();
    render(<RequestsView data={data} canRoute={false} />);
    expect(screen.queryByText(/New lesson requests go to/)).toBeNull();
    expect(screen.getByText("Choose an instructor")).toBeTruthy();
  });

  it("sends to another chosen instructor, and explains a refusal in plain words", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ error: { code: "conflict", message: "x", details: { code: "slot_no_longer_free" } } }), { status: 409 })
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<RequestDesk data={detail()} />);
    // Anna from the list (the day board offers her too).
    fireEvent.click(screen.getAllByRole("button", { name: /^Anna/ })[0]!);
    fireEvent.click(screen.getByRole("button", { name: "Ask Anna to accept" }));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("That instructor is no longer free then. Choose someone else."));
    expect(fetchMock).toHaveBeenCalledWith(
      `/organisations/api/requests/${REQ}/decide`,
      expect.objectContaining({ body: JSON.stringify({ decision: "send", instructor_id: "a", organisation_id: ORG }) })
    );
    expect(refresh).toHaveBeenCalled();
  });

  it("offers nothing to book once the request has lapsed", () => {
    const data = detail();
    data.request = summary({ expired: true });
    render(<RequestDesk data={data} />);
    expect((screen.getByRole("button", { name: "Book with Ben" }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/too close to the lesson/)).toBeTruthy();
  });
});

describe("SchoolDayBoard", () => {
  it("shows every instructor, a held request as waiting for the school, and private lessons without names", () => {
    const { container } = render(<SchoolDayBoard day={DAY} />);
    expect(screen.getByText("Anna")).toBeTruthy();
    expect(screen.getByText("Ben")).toBeTruthy();
    expect(screen.getByText("Cara")).toBeTruthy();
    expect(container.querySelector('[title^="Priya S."]')!.getAttribute("title")).toBe("Priya S. 10:00am to 11:00am, waiting for you");
    expect(container.querySelector('[title^="Private lesson"]')).not.toBeNull();
    expect(screen.getByText("Waiting for you")).toBeTruthy();
  });
});

describe("RequestsView", () => {
  function data(overrides: Partial<RequestsResponse> = {}): RequestsResponse {
    return {
      generated_at: "2026-11-16T08:00:00.000Z",
      organisations: [{ id: ORG, name: "Chilled Driving School", request_routing: "school" }],
      waiting: [summary()],
      decided: [summary({ id: "done", decision: "booked", status: "confirmed", decided_by: "Office", decided_at: "2026-11-15T10:00:00.000Z", instructor: { id: "b", name: "Ben" } })],
      ...overrides,
    };
  }

  it("lists what is waiting and what was decided", () => {
    render(<RequestsView data={data()} />);
    expect(screen.getByRole("link", { name: /Priya S\./ }).getAttribute("href")).toBe(`/organisations/requests/${REQ}`);
    expect(screen.getByText("Choose an instructor")).toBeTruthy();
    expect(screen.getByText(/Booked with Ben · by Office/)).toBeTruthy();
  });

  // A lesson paid with hours is a £0 booking: the office saw "£0.00" for a
  // learner who had just paid £90 for a trial.
  it("shows what the learner paid for a trial or block, never £0.00", () => {
    const trial = summary({ lesson: { code: "2h", label: "2 hour lesson", duration_minutes: 120 }, price_pence: 0, paid_with: { name: "2 hour trial lesson", price_pence: 9000, minutes_total: 120 } });
    const { unmount } = render(<RequestsView data={data({ waiting: [trial], decided: [] })} />);
    expect(screen.getByText(/£90\.00 paid · 2 hour trial lesson/)).toBeTruthy();
    expect(screen.queryByText(/£0\.00/)).toBeNull();
    unmount();

    const block = summary({ price_pence: 0, paid_with: { name: "10 hour block", price_pence: 35000, minutes_total: 600 } });
    const blockView = render(<RequestsView data={data({ waiting: [block], decided: [] })} />);
    expect(screen.getByText(/Paid with 10 hour block \(£350\.00\)/)).toBeTruthy();
    blockView.unmount();

    const office = summary({ price_pence: 0, paid_with: { name: null, price_pence: null, minutes_total: 300 } });
    const officeView = render(<RequestsView data={data({ waiting: [office], decided: [] })} />);
    expect(screen.getByText(/Paid with lesson hours/)).toBeTruthy();
    officeView.unmount();

    render(<RequestsView data={data({ decided: [] })} />);
    expect(screen.getByText(/£40\.00/)).toBeTruthy();
  });

  it("will not hand requests back to instructors while some are waiting, and says why", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: "x", code: "requests_waiting" }), { status: 409 })));
    render(<RequestsView data={data()} />);
    fireEvent.click(screen.getByRole("radio", { name: "Instructors" }));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("Book, send or decline the requests waiting below first."));
    expect(screen.getByRole("radio", { name: "The office" }).getAttribute("aria-checked")).toBe("true");
  });
});

describe("request outcomes (#873)", () => {
  const ben = { id: "b", name: "Ben" };

  it("words every outcome, and reads the old decision field when outcome is absent", () => {
    const cases: Array<[Partial<RequestSummary>, string]> = [
      [{ outcome: "booked", decision: "booked", status: "confirmed", instructor: ben }, "Booked with Ben"],
      [{ outcome: "sent", decision: "sent", status: "pending", instructor: ben }, "Sent to Ben"],
      [{ outcome: "sent", decision: "sent", status: "confirmed", instructor: ben }, "Ben accepted"],
      [{ outcome: "declined", decision: "declined" }, "Declined"],
      [{ outcome: "learner_cancelled", waiting: false }, "The learner cancelled it"],
      [{ outcome: "cancelled", waiting: false }, "Cancelled"],
      [{ outcome: "lapsed", waiting: false }, "Lapsed: nobody decided in time"],
      [{ outcome: "closed", waiting: false }, "Closed"],
      [{ outcome: "waiting" }, "Waiting for you"],
      [{ decision: "declined", waiting: false }, "Declined"],
    ];
    for (const [overrides, text] of cases) expect(decisionText(summary(overrides))).toBe(text);
    expect(requestOutcome(summary({ waiting: false }))).toBe("closed");
    expect(requestOutcome(summary())).toBe("waiting");
  });

  it("shows a status for cancelled, lapsed and closed requests in Decided this week, never a blank", () => {
    const decided = [
      summary({ id: "d1", waiting: false, outcome: "learner_cancelled", closed_at: "2026-11-15T09:00:00.000Z" }),
      summary({ id: "d2", waiting: false, outcome: "cancelled", closed_at: "2026-11-15T09:00:00.000Z" }),
      summary({ id: "d3", waiting: false, outcome: "lapsed", closed_at: "2026-11-15T09:00:00.000Z" }),
      summary({ id: "d4", waiting: false, outcome: "closed", closed_at: null }),
    ];
    render(<RequestsView data={{ generated_at: "2026-11-16T08:00:00.000Z", organisations: [{ id: ORG, name: "Chilled", request_routing: "school" }], waiting: [], decided }} />);
    const list = screen.getByRole("region", { name: "Decided this week" });
    const statuses = Array.from(list.querySelectorAll("li > span:last-child")).map((el) => el.textContent?.trim());
    expect(statuses).toEqual([
      "The learner cancelled it · 15 Nov",
      "Cancelled · 15 Nov",
      "Lapsed: nobody decided in time · 15 Nov",
      "Closed",
    ]);
    expect(list.textContent).not.toContain("learner_cancelled");
  });

  it("shows a request that is no longer waiting with its outcome and no decide buttons", () => {
    const data = detail();
    data.request = summary({
      waiting: false, outcome: "booked", decision: "booked", status: "confirmed", instructor: ben,
      decided_by: "Office", decided_at: "2026-11-16T09:00:00.000Z", closed_at: "2026-11-16T09:00:00.000Z",
    });
    data.candidates = [];
    render(<RequestDesk data={data} />);
    const notice = screen.getByRole("status", { name: "What happened to this request" });
    expect(notice.textContent).toContain("Booked with Ben");
    expect(notice.textContent).toContain("By Office");
    expect(screen.queryByRole("button", { name: /Book with|Ask .* to accept|decline/ })).toBeNull();
    expect(screen.queryByText(/Nobody at your school is free/)).toBeNull();
    expect(screen.queryByText(/Decide before/)).toBeNull();
  });

  it("shows a lapsed request as lapsed, not as one to decide", () => {
    const data = detail();
    data.request = summary({ waiting: false, expired: true, outcome: "lapsed", closed_at: "2026-11-18T09:30:00.000Z" });
    data.candidates = [];
    render(<RequestDesk data={data} />);
    expect(screen.getByRole("status", { name: "What happened to this request" }).textContent).toContain("Lapsed: nobody decided in time");
    expect(screen.queryByRole("button", { name: /decline/ })).toBeNull();
  });

  it("keeps the decide buttons for a waiting request", () => {
    render(<RequestDesk data={detail()} />);
    expect(screen.getByRole("button", { name: "Book with Ben" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /decline/ })).toBeTruthy();
  });
});

