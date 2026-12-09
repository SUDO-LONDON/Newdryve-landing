import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { seatLabel } from "@/lib/ops/types";
import { opsOrganisation } from "../fixtures";

// Each instructor holds a seat; the school can pause one for a month or
// resume it early (Newdryve ADR-060). The school itself is never paused.
const SCHOOL = "11111111-2222-4333-8444-555555555555";
const INSTRUCTOR = "22222222-3333-4444-8555-666666666666";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));
vi.mock("@/lib/organisations/supabase-server", () => ({ getOrganisationAccessToken: async () => "token" }));
vi.mock("@/lib/organisations/school", () => ({ getChosenSchool: async () => null }));

const { default: SeatPauseButton } = await import("@/components/organisations/SeatPauseButton");
const { default: OrganisationPortalClient } = await import("@/components/organisations/OrganisationPortalClient");

let calls: Array<{ url: string; method: string }> = [];
/** Each request as it was sent: its JSON body (null when none) and its content type (null when none). */
let sent: Array<{ body: unknown; contentType: string | null }> = [];
/** Answers each request in turn; the last answer repeats. */
function stubFetchEach(answers: Array<{ status: number; body: unknown }>) {
  calls = [];
  sent = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit) => {
      const answer = answers[Math.min(calls.length, answers.length - 1)]!;
      calls.push({ url, method: String(init?.method) });
      sent.push({
        body: typeof init?.body === "string" ? JSON.parse(init.body) : null,
        contentType: new Headers(init?.headers).get("content-type"),
      });
      return new Response(JSON.stringify(answer.body), { status: answer.status });
    })
  );
}
const stubFetch = (status: number, body: unknown) => stubFetchEach([{ status, body }]);

// Newdryve #807: what the portal's proxy hands the browser when the API holds
// a pause back because lessons or desk holds fall before it would end.
const LESSONS = { total: 3, school_hours: 2, other: 1, pending: 1, desk_holds: 1 };
const HAS_LESSONS = {
  status: 409,
  body: {
    error:
      "3 lessons are booked before the pause would end, and 1 held time would be let go. 2 lessons paid with the school's hours would go on its list to give to another instructor. 1 other lesson stays booked with the instructor. Confirm to pause the seat.",
    code: "seat_pause_has_lessons",
    details: { code: "seat_pause_has_lessons", lessons: LESSONS, paused_until: "2026-11-20T09:00:00.000Z" },
  },
};

beforeEach(() => refresh.mockReset());
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("seat label", () => {
  it("reads active, paused until a London date, or not available", () => {
    expect(seatLabel({ status: "active", paused_until: null, paused_by: null })).toBe("Active");
    expect(seatLabel({ status: "paused", paused_until: "2026-11-20T09:00:00.000Z", paused_by: "organisation_admin" })).toBe("Paused until 20 Nov 2026");
    expect(seatLabel(null)).toBe("Not available");
  });
});

describe("pause and resume a member's seat", () => {
  const endpoint = `/organisations/api/members/${INSTRUCTOR}/seat?organisation_id=${SCHOOL}`;

  it("pauses for 1 month only after the admin confirms, then refreshes", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    stubFetch(200, { seat: { status: "paused" } });
    render(<SeatPauseButton endpoint={endpoint} seat={{ status: "active", paused_until: null, paused_by: null }} instructorName="Sam" />);
    fireEvent.click(screen.getByRole("button", { name: "Pause Sam's seat for 1 month" }));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(confirm.mock.calls[0]![0]).toContain("Pause Sam's seat for 1 month?");
    expect(confirm.mock.calls[0]![0]).toContain("They stay linked to your school");
    expect(calls).toEqual([{ url: `/organisations/api/members/${INSTRUCTOR}/seat/pause?organisation_id=${SCHOOL}`, method: "POST" }]);
    expect(sent).toEqual([{ body: null, contentType: null }]);
    expect(confirm).toHaveBeenCalledTimes(1);
  });

  it("asks once more when lessons are booked, then pauses with confirm_lessons", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    stubFetchEach([HAS_LESSONS, { status: 200, body: { seat: { status: "paused" }, lessons: LESSONS } }]);
    render(<SeatPauseButton endpoint={endpoint} seat={{ status: "active", paused_until: null, paused_by: null }} instructorName="Sam" />);
    fireEvent.click(screen.getByRole("button", { name: "Pause Sam's seat for 1 month" }));
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(confirm.mock.calls[1]![0]).toBe(
      "Sam has 3 lessons booked before 20 Nov 2026, when the pause would end. " +
        "2 lessons paid with your school's hours go on your school's list to give to another instructor while the seat is paused. " +
        "1 other lesson stays booked with Sam. 1 held time would be let go. Nothing is cancelled." +
        "\n\nPause Sam's seat anyway?"
    );
    const url = `/organisations/api/members/${INSTRUCTOR}/seat/pause?organisation_id=${SCHOOL}`;
    expect(calls).toEqual([{ url, method: "POST" }, { url, method: "POST" }]);
    expect(sent).toEqual([
      { body: null, contentType: null },
      { body: { confirm_lessons: true }, contentType: "application/json" },
    ]);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("keeps the seat active when the admin says no to the second question", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(true).mockReturnValueOnce(false);
    stubFetchEach([HAS_LESSONS]);
    render(<SeatPauseButton endpoint={endpoint} seat={{ status: "active", paused_until: null, paused_by: null }} instructorName="Sam" />);
    fireEvent.click(screen.getByRole("button", { name: "Pause Sam's seat for 1 month" }));
    await waitFor(() => expect(confirm).toHaveBeenCalledTimes(2));
    await waitFor(() => expect((screen.getByRole("button", { name: "Pause Sam's seat for 1 month" }) as HTMLButtonElement).disabled).toBe(false));
    expect(calls).toHaveLength(1);
    expect(refresh).not.toHaveBeenCalled();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("words the second question for one lesson, for none of the school's hours, and without counts", async () => {
    const question = async (details: Record<string, unknown>, error = HAS_LESSONS.body.error) => {
      const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(true).mockReturnValueOnce(false);
      stubFetchEach([{ status: 409, body: { error, code: "seat_pause_has_lessons", details: { code: "seat_pause_has_lessons", ...details } } }]);
      const view = render(<SeatPauseButton endpoint={endpoint} seat={{ status: "active", paused_until: null, paused_by: null }} instructorName="Sam" />);
      fireEvent.click(screen.getByRole("button", { name: "Pause Sam's seat for 1 month" }));
      await waitFor(() => expect(confirm).toHaveBeenCalledTimes(2));
      const text = String(confirm.mock.calls[1]![0]);
      view.unmount();
      confirm.mockRestore();
      return text;
    };
    expect(await question({ lessons: { total: 1, school_hours: 1, other: 0, pending: 0, desk_holds: 0 }, paused_until: "2026-11-20T09:00:00.000Z" })).toBe(
      "Sam has 1 lesson booked before 20 Nov 2026, when the pause would end. 1 lesson paid with your school's hours goes on your school's list to give to another instructor while the seat is paused. Nothing is cancelled.\n\nPause Sam's seat anyway?"
    );
    expect(await question({ lessons: { total: 2, school_hours: 0, other: 2, pending: 0, desk_holds: 0 } })).toBe(
      "Sam has 2 lessons booked before the pause would end. They stay booked with Sam. Nothing is cancelled.\n\nPause Sam's seat anyway?"
    );
    expect(await question({ lessons: { total: 0, school_hours: 0, other: 0, pending: 0, desk_holds: 2 } })).toBe(
      "2 held times would be let go. Nothing is cancelled.\n\nPause Sam's seat anyway?"
    );
    expect(await question({}, "Lessons are booked. Confirm to pause the seat.")).toBe(
      "Lessons are booked. Confirm to pause the seat.\n\nPause Sam's seat anyway?"
    );
  });

  it("shows a different refusal as an error, also after the second question", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    stubFetchEach([HAS_LESSONS, { status: 409, body: { error: "This seat is already paused", code: "seat_already_paused" } }]);
    render(<SeatPauseButton endpoint={endpoint} seat={{ status: "active", paused_until: null, paused_by: null }} instructorName="Sam" />);
    fireEvent.click(screen.getByRole("button", { name: "Pause Sam's seat for 1 month" }));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("That seat was changed meanwhile. Refresh to see it."));
    expect(calls).toHaveLength(2);
    expect(refresh).not.toHaveBeenCalled();
  });

  it("does not ask a third time when the API still wants a confirmation", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    stubFetchEach([HAS_LESSONS]);
    render(<SeatPauseButton endpoint={endpoint} seat={{ status: "active", paused_until: null, paused_by: null }} instructorName="Sam" />);
    fireEvent.click(screen.getByRole("button", { name: "Pause Sam's seat for 1 month" }));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe(HAS_LESSONS.body.error));
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(calls).toHaveLength(2);
  });

  it("sends a second click nothing while the first is on its way", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    stubFetch(200, { seat: { status: "paused" } });
    render(<SeatPauseButton endpoint={endpoint} seat={{ status: "active", paused_until: null, paused_by: null }} instructorName="Sam" />);
    const button = screen.getByRole("button", { name: "Pause Sam's seat for 1 month" });
    fireEvent.click(button);
    fireEvent.click(button);
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(calls).toHaveLength(1);
  });

  it("does nothing when not confirmed", () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    stubFetch(200, {});
    render(<SeatPauseButton endpoint={endpoint} seat={{ status: "active", paused_until: null, paused_by: null }} instructorName="Sam" />);
    fireEvent.click(screen.getByRole("button", { name: "Pause Sam's seat for 1 month" }));
    expect(calls).toHaveLength(0);
  });

  it("resumes a paused seat, and says so when it changed meanwhile", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    stubFetch(409, { error: "This seat is not paused", code: "seat_not_paused" });
    render(
      <SeatPauseButton endpoint={endpoint} seat={{ status: "paused", paused_until: "2026-11-20T09:00:00.000Z", paused_by: "instructor" }} instructorName="Sam" />
    );
    fireEvent.click(screen.getByRole("button", { name: "Resume Sam's seat" }));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("That seat was changed meanwhile. Refresh to see it."));
    expect(calls[0]!.url).toBe(`/organisations/api/members/${INSTRUCTOR}/seat/resume?organisation_id=${SCHOOL}`);
    expect(sent).toEqual([{ body: null, contentType: null }]);
    expect(refresh).not.toHaveBeenCalled();
  });

  it("shows each member's seat on the roster, with who paused it", () => {
    const org = opsOrganisation();
    org.members[0]!.seat = { status: "paused", paused_until: "2026-11-20T09:00:00.000Z", paused_by: "instructor" };
    render(<OrganisationPortalClient organisations={[org]} />);
    expect(screen.getByText("Paused until 20 Nov 2026")).toBeTruthy();
    expect(screen.getByText("Paused by the instructor")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Resume .*'s seat/ })).toBeTruthy();
  });
});

describe("seat route", () => {
  async function load() {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_PRODUCT_SUPABASE_URL", "https://supabase.test");
    vi.stubEnv("NEXT_PUBLIC_PRODUCT_SUPABASE_ANON_KEY", "anon");
    vi.stubEnv("NEWDRYVE_API_ORIGIN", "https://api.test");
    return import("@/app/organisations/api/members/[instructorId]/seat/[action]/route");
  }
  const post = (action: string, id = INSTRUCTOR, headers: Record<string, string> = {}) =>
    new Request(`http://internal:3000/organisations/api/members/${id}/seat/${action}?organisation_id=${SCHOOL}`, {
      method: "POST",
      headers: { host: "newdryve.com", ...headers },
    });

  it("proxies pause and resume to the school's seat API", async () => {
    const { POST } = await load();
    stubFetch(200, { seat: { status: "paused" } });
    const response = await POST(post("pause"), { params: Promise.resolve({ instructorId: INSTRUCTOR, action: "pause" }) });
    expect(response.status).toBe(200);
    expect(calls[0]).toEqual({ url: `https://api.test/v1/organisations/me/members/${INSTRUCTOR}/seat/pause?organisation_id=${SCHOOL}`, method: "POST" });
  });

  it("forwards confirm_lessons to the API as JSON, and a first pause with no body", async () => {
    const { POST } = await load();
    stubFetch(200, { seat: { status: "paused" } });
    const confirmed = new Request(`http://internal:3000/organisations/api/members/${INSTRUCTOR}/seat/pause?organisation_id=${SCHOOL}`, {
      method: "POST",
      headers: { host: "newdryve.com", "content-type": "application/json" },
      body: JSON.stringify({ confirm_lessons: true }),
    });
    expect((await POST(confirmed, { params: Promise.resolve({ instructorId: INSTRUCTOR, action: "pause" }) })).status).toBe(200);
    expect(sent[0]).toEqual({ body: { confirm_lessons: true }, contentType: "application/json" });

    stubFetch(200, { seat: { status: "paused" } });
    await POST(post("pause"), { params: Promise.resolve({ instructorId: INSTRUCTOR, action: "pause" }) });
    expect(sent[0]).toEqual({ body: null, contentType: null });
  });

  it("hands the browser the lesson counts when the API wants a confirmation", async () => {
    const { POST } = await load();
    stubFetch(409, {
      error: { code: "conflict", message: HAS_LESSONS.body.error, details: HAS_LESSONS.body.details },
    });
    const response = await POST(post("pause"), { params: Promise.resolve({ instructorId: INSTRUCTOR, action: "pause" }) });
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual(HAS_LESSONS.body);
  });

  it("passes the API's code through", async () => {
    const { POST } = await load();
    stubFetch(409, { error: { code: "conflict", message: "This seat is already paused", details: { code: "seat_already_paused" } } });
    const response = await POST(post("pause"), { params: Promise.resolve({ instructorId: INSTRUCTOR, action: "pause" }) });
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ code: "seat_already_paused" });
  });

  it("refuses an unknown action or id without calling the API", async () => {
    const { POST } = await load();
    stubFetch(200, {});
    expect((await POST(post("delete"), { params: Promise.resolve({ instructorId: INSTRUCTOR, action: "delete" }) })).status).toBe(404);
    expect((await POST(post("pause", "x"), { params: Promise.resolve({ instructorId: "x", action: "pause" }) })).status).toBe(404);
    expect(calls).toHaveLength(0);
  });
});
