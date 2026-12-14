import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SchoolCalendar } from "@/lib/organisations/calendar";
import type { DeskHold, DeskLearner, DeskSchool } from "@/lib/organisations/desk";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));
const { default: CalendarBoard } = await import("@/components/organisations/CalendarBoard");

const ANNA = "11111111-1111-4111-8111-111111111111";
const BEN = "22222222-2222-4222-8222-222222222222";
const week = ["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20"];

const school: DeskSchool = {
  organisation: { id: "org-1", name: "Chilled Driving" },
  instructors: [
    { id: ANNA, first_name: "Anna", transmissions: ["manual"], gender: "female" },
    { id: BEN, first_name: "Ben", transmissions: ["manual", "auto"], gender: "male" },
  ],
  lesson_type_codes: ["1h", "2h"],
  transmissions: ["manual", "auto"],
};

const calendar: SchoolCalendar = {
  from: week[0]!,
  to: week[6]!,
  organisation: { id: "org-1", name: "Chilled Driving" },
  instructors: [
    {
      instructor_id: ANNA,
      name: "Anna Smith",
      days: week.map((date) => ({
        date,
        working_hours: date === "2026-12-16" ? [{ start: "09:00", end: "17:00" }] : [],
        items: date === "2026-12-16"
          ? [{ kind: "lesson" as const, id: "b1", title: "Priya S.", starts_at: "2026-12-16T10:00:00.000Z", ends_at: "2026-12-16T11:00:00.000Z", status: "confirmed", pickup_label: "N22" }]
          : [],
      })),
    },
    {
      instructor_id: BEN,
      name: "Ben Jones",
      days: week.map((date) => ({
        date,
        working_hours: date === "2026-12-16" ? [{ start: "09:00", end: "12:00" }] : [],
        items: date === "2026-12-17"
          ? [{ kind: "sick" as const, id: null, title: "Off sick", starts_at: "2026-12-17T00:00:00.000Z", ends_at: "2026-12-18T00:00:00.000Z" }]
          : date === "2026-12-16"
            ? [{ kind: "request" as const, id: "r1", title: "Tom B.", starts_at: "2026-12-16T11:00:00.000Z", ends_at: "2026-12-16T12:00:00.000Z", status: "pending" }]
            : [],
      })),
    },
  ],
};

const hold: DeskHold = {
  id: "33333333-3333-4333-8333-333333333333", status: "held", starts_at: "2026-12-16T15:00:00.000Z", ends_at: "2026-12-16T16:00:00.000Z",
  when_label: "Wed 16 Dec 3pm", lesson_type_code: "1h", instructor_id: ANNA, instructor_first_name: "Anna", learner_name: "Maya Patel",
  expires_at: "2026-12-15T15:00:00.000Z", link_sent_at: "2026-12-14T10:00:00.000Z", paid_with_package: false, created_at: "2026-12-14T10:00:00.000Z",
};

const learners: DeskLearner[] = [{
  key: "n:+447700900222", name: "Maya Patel", has_account: false, phone_last_digits: "222", phone_e164: "+447700900222",
  pickup_postcode: "N22 6PE", transmission: "manual", last_activity_at: null, upcoming: [], waiting_to_confirm: [], hours: [],
}];

// Monday 14 December 2026, 9am London.
const NOW = Date.parse("2026-12-14T09:00:00.000Z");

function board(over: Partial<Parameters<typeof CalendarBoard>[0]> = {}) {
  return render(
    <CalendarBoard school={school} initial={calendar} initialHolds={[hold]} learners={learners} view="week" date="2026-12-16" hidden={[]} viewChosen now={NOW} {...over} />
  );
}

function respond(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  refresh.mockReset();
});

describe("the school's calendar", () => {
  it("shows a week from Monday with every instructor's lessons, requests, holds and sick days", () => {
    board();
    expect(screen.getByRole("heading", { name: "14 to 20 Dec 2026" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Priya S\. with Anna Smith, 10:00am to 11:00am, Confirmed$/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Tom B\. with Ben Jones, 11:00am to 12:00pm, Waiting for the instructor$/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Held for Maya Patel with Anna Smith, 3:00pm to 4:00pm, Held/ })).toBeTruthy();
    expect(screen.getByText("Ben off sick")).toBeTruthy();
    // The time now, on today's column.
    expect(document.querySelector(".bg-red-ink")).toBeTruthy();
  });

  it("hides an instructor's lessons when they are unticked, and shows them again", () => {
    board();
    const people = screen.getByRole("list", { name: "Instructors to show" });
    fireEvent.click(within(people).getByLabelText(/Ben Jones/));
    expect(screen.queryByRole("button", { name: /^Tom B\./ })).toBeNull();
    expect(screen.getByRole("button", { name: /^Priya S\./ })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Show everyone" }));
    expect(screen.getByRole("button", { name: /^Tom B\./ })).toBeTruthy();
  });

  it("a day has a column per instructor, and moves a day at a time", () => {
    board();
    fireEvent.click(screen.getByRole("radio", { name: "Day" }));
    expect(screen.getByRole("heading", { name: "Wed 16 Dec 2026" })).toBeTruthy();
    expect(screen.getAllByText("Anna Smith").length).toBeGreaterThan(1);
    expect(screen.getByRole("button", { name: "Hold 9:00am, Anna Smith, Wed 16 Dec" })).toBeTruthy();
    // Ben's request at 11 leaves him free only at 9 and 10.
    expect(screen.getByRole("button", { name: "Hold 10:30am, Ben Jones, Wed 16 Dec" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Hold 11:00am, Ben Jones, Wed 16 Dec" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Hold 10:00am, Anna Smith, Wed 16 Dec" })).toBeNull();
  });

  it("shows a lesson's details, view only", () => {
    board();
    fireEvent.click(screen.getByRole("button", { name: /^Priya S\./ }));
    const panel = screen.getByRole("dialog", { name: "Priya S." });
    expect(within(panel).getByText("Anna Smith")).toBeTruthy();
    expect(within(panel).getByText("Wed 16 Dec, 10:00am to 11:00am")).toBeTruthy();
    expect(within(panel).getByText("N22")).toBeTruthy();
    expect(within(panel).queryByRole("button", { name: /cancel|move|delete/i })).toBeNull();
  });

  it("a free time opens the booking panel for it; a known learner fills the form; holding it texts them", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (String(url).startsWith("/organisations/api/desk/packages")) return respond({ packages: [], balances: [] });
      if (String(url) === "/organisations/api/desk/holds" && init?.method === "POST") {
        return respond({ hold: { ...hold, starts_at: "2026-12-16T09:00:00.000Z", when_label: "Wed 16 Dec 9am" }, claim_url: "https://app.newdryve.test/c/x", texted: true, price_pence: 4200, package: null }, 201);
      }
      if (String(url).startsWith("/organisations/api/desk/calendar")) return respond(calendar);
      if (String(url) === "/organisations/api/desk/holds") return respond({ items: [hold] });
      throw new Error(`unexpected ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);
    board();
    fireEvent.click(screen.getByRole("button", { name: "Hold 9:00am, Wed 16 Dec" }));
    const panel = screen.getByRole("dialog", { name: "Hold this time" });
    // Anna and Ben are both free at 9.
    expect(within(panel).getByRole("option", { name: "Anna Smith" })).toBeTruthy();
    expect(within(panel).getByRole("option", { name: "Ben Jones" })).toBeTruthy();
    fireEvent.change(within(panel).getByLabelText("Learner"), { target: { value: "n:+447700900222" } });
    expect((within(panel).getByLabelText("Name") as HTMLInputElement).value).toBe("Maya Patel");
    expect((within(panel).getByLabelText("Mobile") as HTMLInputElement).value).toBe("07700 900222");
    expect((within(panel).getByLabelText(/Pickup postcode/) as HTMLInputElement).value).toBe("N22 6PE");
    fireEvent.click(within(panel).getByRole("button", { name: "Hold this time" }));

    await waitFor(() => expect(screen.getByRole("dialog", { name: "Held" })).toBeTruthy());
    const post = fetchMock.mock.calls.find(([url, init]) => url === "/organisations/api/desk/holds" && init?.method === "POST")!;
    expect(JSON.parse(String(post[1]!.body))).toMatchObject({
      starts_at: "2026-12-16T09:00:00.000Z", instructor_id: ANNA, learner_name: "Maya Patel", learner_phone: "07700 900222", pickup_postcode: "N22 6PE", lesson_type_code: "1h", transmission: "manual",
    });
    expect((post[1]!.headers as Record<string, string>)["idempotency-key"]).toMatch(/^calendar-hold-/);
    expect(screen.getByText(/We texted them a link to confirm/)).toBeTruthy();
  });

  it("says why a time can't be held, in the API's words", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
      if (String(url).startsWith("/organisations/api/desk/packages")) return respond({ packages: [], balances: [] });
      if (init?.method === "POST") return respond({ error: "That time is too soon for the caller to confirm. Choose a later one.", code: "hold_too_soon" }, 422);
      throw new Error(`unexpected ${url}`);
    }));
    board();
    fireEvent.click(screen.getByRole("button", { name: "Hold 9:00am, Wed 16 Dec" }));
    const panel = screen.getByRole("dialog", { name: "Hold this time" });
    fireEvent.change(within(panel).getByLabelText("Name"), { target: { value: "Sam" } });
    fireEvent.change(within(panel).getByLabelText("Mobile"), { target: { value: "07700 900333" } });
    fireEvent.click(within(panel).getByRole("button", { name: "Hold this time" }));
    expect(await within(panel).findByText("That time is too soon for the caller to confirm. Choose a later one.")).toBeTruthy();
  });

  it("fetches the next week when moving on, and says when there are no instructors", async () => {
    const fetchMock = vi.fn(async () => respond({ ...calendar, from: "2026-12-21", to: "2026-12-27", instructors: calendar.instructors.map((i) => ({ ...i, days: [] })) }));
    vi.stubGlobal("fetch", fetchMock);
    board();
    fireEvent.click(screen.getByRole("button", { name: "Next week" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/organisations/api/desk/calendar?from=2026-12-21&days=7", undefined));
    expect(screen.getByRole("heading", { name: "21 to 27 Dec 2026" })).toBeTruthy();

    board({ initial: { ...calendar, instructors: [] } });
    expect(screen.getByText("No instructors yet")).toBeTruthy();
  });
});
