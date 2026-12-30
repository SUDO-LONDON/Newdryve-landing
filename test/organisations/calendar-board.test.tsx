import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SchoolCalendar } from "@/lib/organisations/calendar";
import type { DeskHold, DeskLearner, DeskSchool } from "@/lib/organisations/desk";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn() }), usePathname: () => "/organisations/calendar" }));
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
    <CalendarBoard school={school} initial={calendar} initialHolds={[hold]} learners={learners} view="week" date="2026-12-16" shown={[ANNA, BEN]} viewChosen now={NOW} {...over} />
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

/** Answers the questions the portal asks in its own box. */
async function answer(title: string | RegExp, button: string) {
  const box = await screen.findByRole("alertdialog", { name: title });
  fireEvent.click(within(box).getByRole("button", { name: button }));
}

describe("the school's calendar", () => {
  it("says what a Google Calendar event is, with its place and notes", () => {
    const google = { kind: "block" as const, id: null, source: "google_calendar" as const, starts_at: "2026-12-16T13:00:00.000Z", ends_at: "2026-12-16T14:00:00.000Z" };
    const [anna, ben] = calendar.instructors;
    board({
      initial: {
        ...calendar,
        instructors: [{
          ...anna!,
          days: anna!.days.map((d) => d.date === "2026-12-16" ? {
            ...d,
            items: [
              ...d.items,
              { ...google, title: "Dentist", location: "1 High St, Leeds", notes: "Bring the form\nBack by 2" },
              { ...google, title: "Busy in Google Calendar", location: null, notes: null },
            ],
          } : d),
        }, ben!],
      },
    });
    expect(screen.getByRole("button", { name: /^Busy in Google Calendar with Anna Smith/ })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Dentist with Anna Smith, 1:00pm to 2:00pm, From Google Calendar" }));
    const panel = screen.getByRole("dialog", { name: "Dentist" });
    expect(within(panel).getByText("1 High St, Leeds")).toBeTruthy();
    expect(within(panel).getByText(/Bring the form\s+Back by 2/)).toBeTruthy();
    expect(within(panel).getByText("This is changed in the instructor's Google Calendar.")).toBeTruthy();
    expect(within(panel).queryByText(/Lessons are changed by/)).toBeNull();
  });

  it("shows a week from Monday under its month, with every instructor's lessons, requests, holds and sick days", () => {
    board();
    expect(screen.getByRole("heading", { level: 1, name: "December 2026" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Week" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("button", { name: /^Priya S\. with Anna Smith, 10:00am to 11:00am, Confirmed$/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Tom B\. with Ben Jones, 11:00am to 12:00pm, Waiting for the instructor$/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Held for Maya Patel with Anna Smith, 3:00pm to 4:00pm, Held/ })).toBeTruthy();
    expect(screen.getByText("Ben off sick")).toBeTruthy();
    // Today's number is marked, and the time now is drawn on its column.
    expect(screen.getByRole("button", { name: "Open Mon 14 Dec" }).getAttribute("aria-current")).toBe("date");
    expect(document.querySelector(".bg-red-ink")).toBeTruthy();
  });

  it("gives each instructor their own colour: filled when booked, outlined when waiting", () => {
    board();
    expect(screen.getByRole("button", { name: /^Priya S\./ }).className).toMatch(/\bbg-cal-1\b/);
    const waiting = screen.getByRole("button", { name: /^Tom B\./ }).className;
    expect(waiting).toMatch(/\bborder-cal-2\b/);
    expect(waiting).not.toMatch(/\bbg-cal-2\b/);
  });

  it("opens with nobody ticked, to pick the one diary wanted", () => {
    board({ shown: [] });
    const box = (name: RegExp) => within(screen.getByRole("list", { name: "Instructors to show" })).getByLabelText(name) as HTMLInputElement;
    expect([box(/Anna Smith/).checked, box(/Ben Jones/).checked]).toEqual([false, false]);
    expect(screen.queryByRole("button", { name: /^Priya S\./ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Anna Smith" }));
    expect(screen.getByRole("button", { name: /^Priya S\./ })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Tom B\./ })).toBeNull();
    expect(window.location.search).toContain(`show=${ANNA}`);
    fireEvent.click(screen.getByRole("button", { name: "Untick everyone" }));
    expect(screen.getByText("Whose diary do you want to see?")).toBeTruthy();
  });

  it("a school with one instructor opens on their diary", () => {
    board({ shown: [], initial: { ...calendar, instructors: calendar.instructors.slice(0, 1) } });
    expect(screen.getByRole("button", { name: /^Priya S\./ })).toBeTruthy();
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
    expect(screen.getByRole("heading", { level: 1, name: "Wednesday 16 December 2026" })).toBeTruthy();
    expect(screen.getAllByText("Anna Smith").length).toBeGreaterThan(1);
    expect(screen.getByRole("button", { name: "Hold 9:00am, Anna Smith, Wed 16 Dec" })).toBeTruthy();
    // Ben's request at 11 leaves him free only at 9 and 10.
    expect(screen.getByRole("button", { name: "Hold 10:30am, Ben Jones, Wed 16 Dec" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Hold 11:00am, Ben Jones, Wed 16 Dec" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Hold 10:00am, Anna Smith, Wed 16 Dec" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Next day" }));
    expect(screen.getByRole("heading", { level: 1, name: "Thursday 17 December 2026" })).toBeTruthy();
  });

  it("a month shows each day's lessons, asks for its six weeks, and opens a day from its number", async () => {
    const empty = (from: string) => ({ ...calendar, from, to: from, instructors: calendar.instructors.map((i) => ({ ...i, days: [] })) });
    const fetchMock = vi.fn(async (url: string) => {
      const from = new URL(String(url), "https://portal.test").searchParams.get("from");
      return respond(from === "2026-12-14" ? calendar : empty(from ?? ""));
    });
    vi.stubGlobal("fetch", fetchMock);
    board();
    fireEvent.click(screen.getByRole("radio", { name: "Month" }));
    expect(screen.getByRole("heading", { level: 1, name: "December 2026" })).toBeTruthy();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(6));
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "2026-11-30", "2026-12-07", "2026-12-14", "2026-12-21", "2026-12-28", "2027-01-04",
    ].map((from) => `/organisations/api/desk/calendar?from=${from}&days=7`));
    expect(await screen.findByRole("button", { name: /^Priya S\. with Anna Smith, 10:00am to 11:00am, Confirmed$/ })).toBeTruthy();
    expect(screen.getByText("Ben off sick")).toBeTruthy();
    // A month has no times to hold; a day's number opens that day.
    expect(screen.queryByRole("button", { name: /^Hold / })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Open Wed 16 Dec" }));
    expect(screen.getByRole("heading", { level: 1, name: "Wednesday 16 December 2026" })).toBeTruthy();
  });

  it("opens a bigger school on today, a column each, unless the address chose a view", () => {
    const big: SchoolCalendar = {
      ...calendar,
      instructors: ["Anna Smith", "Ben Jones", "Cara Lee", "Dan Wood"].map((name, index) => ({ instructor_id: `${index}0000000-0000-4000-8000-000000000000`, name, days: calendar.instructors[0]!.days })),
    };
    const first = board({ initial: big, viewChosen: false });
    expect(screen.getByRole("radio", { name: "Day" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("heading", { level: 1, name: "Wednesday 16 December 2026" })).toBeTruthy();
    first.unmount();
    board({ initial: big, viewChosen: true });
    expect(screen.getByRole("radio", { name: "Week" }).getAttribute("aria-checked")).toBe("true");
  });

  it("takes a desktop calendar's keys, but not while typing", () => {
    board();
    fireEvent.keyDown(window, { key: "d" });
    expect(screen.getByRole("heading", { level: 1, name: "Wednesday 16 December 2026" })).toBeTruthy();
    fireEvent.keyDown(window, { key: "j" });
    expect(screen.getByRole("heading", { level: 1, name: "Thursday 17 December 2026" })).toBeTruthy();
    fireEvent.keyDown(window, { key: "k" });
    fireEvent.keyDown(window, { key: "t" });
    expect(screen.getByRole("heading", { level: 1, name: "Monday 14 December 2026" })).toBeTruthy();
    fireEvent.keyDown(window, { key: "w" });
    expect(screen.getByRole("radio", { name: "Week" }).getAttribute("aria-checked")).toBe("true");
    // With a pop-up open, a letter is a letter.
    fireEvent.click(screen.getByRole("button", { name: "Hold 9:00am, Wed 16 Dec" }));
    const name = within(screen.getByRole("dialog", { name: "New lesson" })).getByLabelText("Name");
    fireEvent.keyDown(name, { key: "d" });
    expect(screen.getByRole("radio", { name: "Week" }).getAttribute("aria-checked")).toBe("true");
  });

  it("shows a lesson's details beside it, with asking to move it and cancelling it the changes offered", () => {
    board();
    fireEvent.click(screen.getByRole("button", { name: /^Priya S\./ }));
    const panel = screen.getByRole("dialog", { name: "Priya S." });
    expect(within(panel).getByText("Anna Smith")).toBeTruthy();
    expect(within(panel).getByText("Wed 16 Dec, 10:00am to 11:00am")).toBeTruthy();
    expect(within(panel).getByText("N22")).toBeTruthy();
    expect(within(panel).getByText("Confirmed")).toBeTruthy();
    expect(within(panel).queryByRole("button", { name: /delete|let go/i })).toBeNull();
    // The owner, 30 Dec 2026: the school asks the learner to move it; nothing moves until they accept.
    expect(within(panel).getByRole("button", { name: "Ask to move this lesson" })).toBeTruthy();
    expect(within(panel).getByRole("button", { name: "Cancel this lesson" })).toBeTruthy();
    fireEvent.click(within(panel).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog", { name: "Priya S." })).toBeNull();
  });

  it("cancels a lesson only once a reason is typed, and sends it", async () => {
    const calls: Array<{ url: string; body: unknown }> = [];
    vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
      if (String(url).includes("/cancel")) {
        calls.push({ url: String(url), body: JSON.parse(String(init?.body)) });
        return respond({ booking: { id: "x", status: "cancelled_by_instructor" } });
      }
      return respond(calendar);
    }));
    board();
    fireEvent.click(screen.getByRole("button", { name: /^Priya S\./ }));
    const panel = screen.getByRole("dialog", { name: "Priya S." });
    fireEvent.click(within(panel).getByRole("button", { name: "Cancel this lesson" }));
    const confirm = within(panel).getByRole("button", { name: "Cancel the lesson" }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    fireEvent.change(within(panel).getByLabelText("Reason"), { target: { value: "  Anna is off that morning " } });
    expect(confirm.disabled).toBe(false);
    fireEvent.click(confirm);
    await waitFor(() => expect(calls).toHaveLength(1));
    expect(calls[0]!.url).toMatch(/^\/organisations\/api\/bookings\/[^/]+\/cancel$/);
    expect(calls[0]!.body).toEqual({ reason: "Anna is off that morning" });
  });

  it("a free time opens a new lesson for it; typing a known learner's name fills the form; holding it texts them", async () => {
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
    const panel = screen.getByRole("dialog", { name: "New lesson" });
    expect(within(panel).getByText("Wednesday 16 December, 9:00am")).toBeTruthy();
    // Anna and Ben are both free at 9.
    expect(within(panel).getByRole("option", { name: "Anna Smith" })).toBeTruthy();
    expect(within(panel).getByRole("option", { name: "Ben Jones" })).toBeTruthy();
    fireEvent.change(within(panel).getByLabelText("Name"), { target: { value: "may" } });
    fireEvent.mouseDown(within(within(panel).getByRole("listbox", { name: "Your learners" })).getByRole("option", { name: /Maya Patel/ }));
    expect((within(panel).getByLabelText("Name") as HTMLInputElement).value).toBe("Maya Patel");
    expect((within(panel).getByLabelText("Mobile") as HTMLInputElement).value).toBe("07700 900222");
    // The list keeps a postcode at most: where this lesson starts is typed in full.
    expect((within(panel).getByLabelText(/Pickup address/) as HTMLInputElement).value).toBe("");
    fireEvent.change(within(panel).getByLabelText(/Pickup address/), { target: { value: "N22 6PE" } });
    fireEvent.click(within(panel).getByRole("button", { name: "Hold this time" }));
    expect(within(panel).getByText("Type the full address with the postcode, like 12 Unthank Road, Norwich NR2 2PA.")).toBeTruthy();
    fireEvent.change(within(panel).getByLabelText(/Pickup address/), { target: { value: "8 Station Road, London n226pe" } });
    fireEvent.click(within(panel).getByRole("button", { name: "Hold this time" }));
    // Nothing is sent until the portal's own question is answered.
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === "POST")).toBe(false);
    await answer("Hold this time for Maya Patel?", "Hold it");

    await waitFor(() => expect(screen.getByRole("dialog", { name: "Held" })).toBeTruthy());
    const post = fetchMock.mock.calls.find(([url, init]) => url === "/organisations/api/desk/holds" && init?.method === "POST")!;
    expect(JSON.parse(String(post[1]!.body))).toMatchObject({
      starts_at: "2026-12-16T09:00:00.000Z", instructor_id: ANNA, learner_name: "Maya Patel", learner_phone: "07700 900222", pickup_postcode: "N22 6PE", pickup_address: "8 Station Road, London N22 6PE", lesson_type_code: "1h", transmission: "manual",
    });
    expect((post[1]!.headers as Record<string, string>)["idempotency-key"]).toMatch(/^calendar-hold-/);
    expect(screen.getByText(/We texted them a link to confirm/)).toBeTruthy();
  });

  it("holds nothing when the question is cancelled", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (String(url).startsWith("/organisations/api/desk/packages")) return respond({ packages: [], balances: [] });
      throw new Error(`unexpected ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);
    board();
    fireEvent.click(screen.getByRole("button", { name: "Hold 9:00am, Wed 16 Dec" }));
    const panel = screen.getByRole("dialog", { name: "New lesson" });
    fireEvent.change(within(panel).getByLabelText("Name"), { target: { value: "Sam" } });
    fireEvent.change(within(panel).getByLabelText("Mobile"), { target: { value: "07700 900333" } });
    fireEvent.change(within(panel).getByLabelText(/Pickup address/), { target: { value: "8 Station Road, London N22 6PE" } });
    fireEvent.click(within(panel).getByRole("button", { name: "Hold this time" }));
    await answer("Hold this time for Sam?", "Cancel");
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.getByRole("dialog", { name: "New lesson" })).toBeTruthy();
    expect(fetchMock.mock.calls.every(([url]) => String(url).startsWith("/organisations/api/desk/packages"))).toBe(true);
  });

  it("says why a time can't be held, in the API's words", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
      if (String(url).startsWith("/organisations/api/desk/packages")) return respond({ packages: [], balances: [] });
      if (init?.method === "POST") return respond({ error: "That time is too soon for the caller to confirm. Choose a later one.", code: "hold_too_soon" }, 422);
      throw new Error(`unexpected ${url}`);
    }));
    board();
    fireEvent.click(screen.getByRole("button", { name: "Hold 9:00am, Wed 16 Dec" }));
    const panel = screen.getByRole("dialog", { name: "New lesson" });
    fireEvent.change(within(panel).getByLabelText("Name"), { target: { value: "Sam" } });
    fireEvent.change(within(panel).getByLabelText("Mobile"), { target: { value: "07700 900333" } });
    fireEvent.change(within(panel).getByLabelText(/Pickup address/), { target: { value: "8 Station Road, London N22 6PE" } });
    fireEvent.click(within(panel).getByRole("button", { name: "Hold this time" }));
    await answer("Hold this time for Sam?", "Hold it");
    expect(await within(panel).findByText("That time is too soon for the caller to confirm. Choose a later one.")).toBeTruthy();
  });

  describe("a Google event the office marks Cancelled or Rescheduled (Newdryve ADR-120)", () => {
    const BLOCK = "44444444-4444-4444-8444-444444444444";
    function withGoogleLesson() {
      const [anna, ben] = calendar.instructors;
      const item = { kind: "block" as const, id: BLOCK, source: "google_calendar" as const, title: "Lesson Priya", starts_at: "2026-12-16T13:00:00.000Z", ends_at: "2026-12-16T14:00:00.000Z", location: null, notes: null };
      return { ...calendar, instructors: [{ ...anna!, days: anna!.days.map((d) => d.date === "2026-12-16" ? { ...d, items: [...d.items, item] } : d) }, ben!] };
    }
    const openIt = () => {
      fireEvent.click(screen.getByRole("button", { name: /^Lesson Priya with Anna Smith/ }));
      return screen.getByRole("dialog", { name: "Lesson Priya" });
    };

    it("Cancelled deletes it in Google and texts the learner when their mobile is typed", async () => {
      const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
        if (String(url) === `/organisations/api/desk/google-blocks/${BLOCK}/cancel`) {
          return respond({ outcome: "cancelled", instructor_first_name: "Anna", instructor_told: true, learner_texted: JSON.parse(String(init?.body)).learner_mobile ? true : null });
        }
        if (String(url).startsWith("/organisations/api/desk/calendar")) return respond(calendar);
        if (String(url) === "/organisations/api/desk/holds") return respond({ items: [] });
        throw new Error(`unexpected ${url}`);
      });
      vi.stubGlobal("fetch", fetchMock);
      board({ initial: withGoogleLesson() });
      const panel = openIt();
      fireEvent.click(within(panel).getByRole("button", { name: "Cancelled" }));
      fireEvent.change(within(panel).getByLabelText(/Learner's mobile/), { target: { value: "07700 900123" } });
      fireEvent.click(within(panel).getByRole("button", { name: "Cancel it" }));
      await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
        `/organisations/api/desk/google-blocks/${BLOCK}/cancel`,
        expect.objectContaining({ method: "POST", body: JSON.stringify({ learner_mobile: "07700 900123" }) }),
      ));
      expect(await screen.findByText("Cancelled. The time is free now. Anna has been told. The learner has been texted.")).toBeTruthy();
    });

    it("Rescheduled offers the instructor's next free times, or a picked day's, and moves it to the one chosen", async () => {
      const fetchMock = vi.fn(async (url: string) => {
        const u = String(url);
        if (u.startsWith(`/organisations/api/desk/google-blocks/${BLOCK}/free-times`)) {
          const date = new URL(u, "https://x.test").searchParams.get("date");
          return respond({
            event: { instructor_first_name: "Anna", when_label: "Wed 16 Dec 1pm" },
            slots: date === "2026-12-18"
              ? [{ starts_at: "2026-12-18T10:00:00.000Z", ends_at: "2026-12-18T11:00:00.000Z", when_label: "Fri 18 Dec 10am" }]
              : [{ starts_at: "2026-12-16T14:00:00.000Z", ends_at: "2026-12-16T15:00:00.000Z", when_label: "Wed 16 Dec 2pm" }],
          });
        }
        if (u === `/organisations/api/desk/google-blocks/${BLOCK}/reschedule`) {
          return respond({ outcome: "rescheduled", instructor_first_name: "Anna", instructor_told: true, learner_texted: null, new_when_label: "Fri 18 Dec 10am" });
        }
        if (u.startsWith("/organisations/api/desk/calendar")) return respond(calendar);
        if (u === "/organisations/api/desk/holds") return respond({ items: [] });
        throw new Error(`unexpected ${u}`);
      });
      vi.stubGlobal("fetch", fetchMock);
      board({ initial: withGoogleLesson() });
      const panel = openIt();
      fireEvent.click(within(panel).getByRole("button", { name: "Rescheduled" }));
      expect(await within(panel).findByRole("radio", { name: "Wed 16 Dec 2pm" })).toBeTruthy();
      expect(within(panel).getByText("Anna's next free times")).toBeTruthy();
      fireEvent.change(within(panel).getByLabelText("Another day"), { target: { value: "2026-12-18" } });
      fireEvent.click(await within(panel).findByRole("radio", { name: "Fri 18 Dec 10am" }));
      fireEvent.click(within(panel).getByRole("button", { name: "Move to Fri 18 Dec 10am" }));
      await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
        `/organisations/api/desk/google-blocks/${BLOCK}/reschedule`,
        expect.objectContaining({ method: "POST", body: JSON.stringify({ starts_at: "2026-12-18T10:00:00.000Z" }) }),
      ));
      expect(await screen.findByText("Moved to Fri 18 Dec 10am. Anna has been told.")).toBeTruthy();
    });
  });

  it("opens a held time from the side list, and lets it go once confirmed", async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (String(url) === `/organisations/api/desk/holds/${hold.id}` && init?.method === "DELETE") return respond({ ok: true });
      if (String(url).startsWith("/organisations/api/desk/calendar")) return respond(calendar);
      if (String(url) === "/organisations/api/desk/holds") return respond({ items: [] });
      throw new Error(`unexpected ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);
    board();
    fireEvent.click(within(screen.getByRole("list", { name: "Held times" })).getByRole("button", { name: /Maya Patel/ }));
    const panel = screen.getByRole("dialog", { name: "Held for Maya Patel" });
    expect(within(panel).getByRole("button", { name: "Resend the link" })).toBeTruthy();
    fireEvent.click(within(panel).getByRole("button", { name: "Let go" }));
    await answer("Let go of Maya Patel's time?", "Let go");
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(`/organisations/api/desk/holds/${hold.id}`, expect.objectContaining({ method: "DELETE" })));
    expect(await screen.findByText("Maya Patel's time is free again.")).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole("list", { name: "Held times" })).toBeNull());
    expect(refresh).toHaveBeenCalled();
  });

  it("Create offers the three jobs, each in its own box", () => {
    board();
    fireEvent.click(screen.getAllByRole("button", { name: "Create" })[0]!);
    const menu = screen.getByRole("menu", { name: "Create" });
    expect(within(menu).getAllByRole("menuitem").map((item) => item.textContent)).toEqual(["Book a lesson", "Add a learner", "Sell a package"]);
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Add a learner" }));
    expect(screen.queryByRole("menu")).toBeNull();
    const box = screen.getByRole("dialog", { name: "Add a learner" });
    expect(within(box).getByLabelText("Name")).toBeTruthy();
    expect(within(box).getByLabelText("Mobile")).toBeTruthy();
  });

  it("fetches the next week when moving on, titles a week that runs over two months, and says when there are no instructors", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      const from = new URL(String(url), "https://portal.test").searchParams.get("from")!;
      return respond({ ...calendar, from, to: from, instructors: calendar.instructors.map((i) => ({ ...i, days: [] })) });
    });
    vi.stubGlobal("fetch", fetchMock);
    const first = board();
    fireEvent.click(screen.getByRole("button", { name: "Next week" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/organisations/api/desk/calendar?from=2026-12-21&days=7", undefined));
    expect(screen.getByRole("heading", { level: 1, name: "December 2026" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Next week" }));
    expect(screen.getByRole("heading", { level: 1, name: "Dec 2026 to Jan 2027" })).toBeTruthy();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/organisations/api/desk/calendar?from=2026-12-28&days=7", undefined));
    first.unmount();

    board({ initial: { ...calendar, instructors: [] } });
    expect(screen.getByText("No instructors yet")).toBeTruthy();
  });
});
