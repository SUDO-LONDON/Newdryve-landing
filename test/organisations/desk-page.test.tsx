import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { safeSlotsQuery, slotsQuery, ukMobile, type DeskHold, type DeskSchool } from "@/lib/organisations/desk";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));
const { default: DeskBoard } = await import("@/components/organisations/DeskBoard");

const school: DeskSchool = {
  organisation: { id: "org-1", name: "Chilled Driving" },
  instructors: [
    { id: "11111111-1111-4111-8111-111111111111", first_name: "Anna", transmissions: ["manual"], gender: "female" },
    { id: "22222222-2222-4222-8222-222222222222", first_name: "Ben", transmissions: ["auto"], gender: "male" },
  ],
  lesson_type_codes: ["1h", "2h"],
  transmissions: ["auto", "manual"],
};

const hold = (over: Partial<DeskHold> = {}): DeskHold => ({
  id: "33333333-3333-4333-8333-333333333333",
  status: "held",
  starts_at: "2026-12-16T10:00:00.000Z",
  ends_at: "2026-12-16T11:00:00.000Z",
  when_label: "Wed 16 Dec 10am",
  lesson_type_code: "1h",
  instructor_id: school.instructors[0]!.id,
  instructor_first_name: "Anna",
  learner_name: "Priya Shah",
  expires_at: "2026-12-15T14:00:00.000Z",
  link_sent_at: "2026-12-14T14:00:00.000Z",
  paid_with_package: false,
  created_at: "2026-12-14T14:00:00.000Z",
  held_by_you: false,
  held_by_name: "Jo Office",
  ...over,
});

const slot = { starts_at: "2026-12-16T10:00:00.000Z", ends_at: "2026-12-16T11:00:00.000Z", when_label: "Wed 16 Dec 10am", instructor_id: school.instructors[0]!.id, instructor_first_name: "Anna", price_pence: 4200 };

function respond(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

function routed(routes: Record<string, () => Response>) {
  return vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async (url) => {
    const key = Object.keys(routes).find((prefix) => String(url).startsWith(prefix));
    if (!key) throw new Error(`unexpected ${url}`);
    return routes[key]!();
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  refresh.mockReset();
});

describe("desk helpers", () => {
  it("reads a UK mobile, and nothing else", () => {
    expect(ukMobile("07700 900123")).toBe("+447700900123");
    expect(ukMobile("+44 7700 900123")).toBe("+447700900123");
    expect(ukMobile("020 7946 0000")).toBeNull();
  });

  it("sends only the slot keys the API takes", () => {
    expect(slotsQuery({ lesson_type_code: "2h", transmission: "auto", lesson_times: ["weekend"], pickup_postcode: " n22 " }))
      .toBe("lesson_type_code=2h&limit=6&transmission=auto&pickup_postcode=n22&lesson_times=weekend");
    expect(safeSlotsQuery(new URLSearchParams("lesson_type_code=1h&learner_phone=07700900123&evil=1"))).toBe("lesson_type_code=1h");
  });
});

/** Answers the question the portal asks in its own box. */
async function answer(title: string | RegExp, button: string) {
  const box = await screen.findByRole("alertdialog", { name: title });
  fireEvent.click(within(box).getByRole("button", { name: button }));
  return box;
}

describe("the desk page (ADR-108)", () => {
  it("finds times for a caller, holds one after a confirm, and shows the link it texted", async () => {
    const fetchMock = routed({
      "/organisations/api/desk/slots": () => respond({ slots: [slot], search_until: "2026-12-28T00:00:00.000Z", pickup: { postcode: null, located: false } }),
      "/organisations/api/desk/packages": () => respond({ packages: [], balances: [] }),
      "/organisations/api/desk/holds": () => respond({ hold: hold({ held_by_you: true }), claim_url: "https://newdryve.com/claim/abc", texted: true, price_pence: 4200, package: null }, 201),
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<DeskBoard school={school} holds={[]} />);

    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Priya Shah" } });
    fireEvent.change(screen.getByLabelText("Mobile"), { target: { value: "07700 900123" } });
    fireEvent.change(screen.getByLabelText(/Pickup address/), { target: { value: "8 Station Road, London N22 6PE" } });
    fireEvent.change(screen.getByLabelText("Lesson"), { target: { value: "1h" } });
    fireEvent.click(screen.getByRole("button", { name: "Find times" }));

    const times = await screen.findByRole("list", { name: "Free times" });
    expect(within(times).getByText("Wed 16 Dec 10am")).toBeTruthy();
    expect(within(times).getByText("With Anna, £42.00")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Hold Wed 16 Dec 10am with Anna" }));
    const box = await answer("Hold this time for Priya Shah?", "Hold it");
    expect(box.textContent).toContain("Wed 16 Dec 10am with Anna, from 8 Station Road, London N22 6PE. We text them a link to confirm, and it's booked once they do.");
    expect(await screen.findByRole("heading", { name: "Held for Priya Shah" })).toBeTruthy();
    expect(screen.getByText("https://newdryve.com/claim/abc")).toBeTruthy();
    expect(document.body.textContent).toContain("We texted them a link to confirm.");

    const holdCall = fetchMock.mock.calls.find(([url]) => url === "/organisations/api/desk/holds") as unknown as [string, RequestInit];
    expect(JSON.parse(String(holdCall[1].body))).toEqual({
      lesson_type_code: "1h",
      pickup_postcode: "N22 6PE",
      pickup_address: "8 Station Road, London N22 6PE",
      learner_name: "Priya Shah",
      learner_phone: "07700 900123",
      starts_at: slot.starts_at,
      instructor_id: slot.instructor_id,
    });
    expect(refresh).toHaveBeenCalled();
  });

  it("holds nothing when the confirm is cancelled", async () => {
    const fetchMock = routed({
      "/organisations/api/desk/slots": () => respond({ slots: [slot], search_until: "x", pickup: { postcode: null, located: false } }),
      "/organisations/api/desk/packages": () => respond({ packages: [], balances: [] }),
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<DeskBoard school={school} holds={[]} />);
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Priya" } });
    fireEvent.change(screen.getByLabelText("Mobile"), { target: { value: "07700900123" } });
    fireEvent.change(screen.getByLabelText(/Pickup address/), { target: { value: "8 Station Road, London N22 6PE" } });
    fireEvent.click(screen.getByRole("button", { name: "Find times" }));
    fireEvent.click(await screen.findByRole("button", { name: "Hold Wed 16 Dec 10am with Anna" }));
    await answer("Hold this time for Priya?", "Cancel");
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(fetchMock.mock.calls.some(([url]) => url === "/organisations/api/desk/holds")).toBe(false);
  });

  it("refuses a number that isn't a UK mobile before searching", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<DeskBoard school={school} holds={[]} />);
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Priya" } });
    fireEvent.change(screen.getByLabelText("Mobile"), { target: { value: "020 7946 0000" } });
    fireEvent.change(screen.getByLabelText(/Pickup address/), { target: { value: "8 Station Road, London N22 6PE" } });
    fireEvent.click(screen.getByRole("button", { name: "Find times" }));
    expect(screen.getByText("Type a UK mobile, like 07700 900123.")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("asks where the lesson starts in full before searching", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<DeskBoard school={school} holds={[]} />);
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Priya" } });
    fireEvent.change(screen.getByLabelText("Mobile"), { target: { value: "07700 900123" } });
    fireEvent.change(screen.getByLabelText(/Pickup address/), { target: { value: "N22 6PE" } });
    fireEvent.click(screen.getByRole("button", { name: "Find times" }));
    expect(screen.getByText("Type the full address with the postcode, like 12 Unthank Road, Norwich NR2 2PA.")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("pays with the caller's hours when the office picks them", async () => {
    const fetchMock = routed({
      "/organisations/api/desk/slots": () => respond({ slots: [slot], search_until: "x", pickup: { postcode: null, located: false } }),
      "/organisations/api/desk/packages": () => respond({ packages: [], balances: [{ id: "44444444-4444-4444-8444-444444444444", name: "10 hours manual", hours_left_label: "6 hours" }] }),
      "/organisations/api/desk/holds": () => respond({ hold: hold(), claim_url: "https://newdryve.com/claim/x", texted: true, price_pence: 0, package: { name: "10 hours manual", hours_left_label: "5 hours" } }, 201),
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<DeskBoard school={school} holds={[]} />);
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Priya" } });
    fireEvent.change(screen.getByLabelText("Mobile"), { target: { value: "07700900123" } });
    fireEvent.change(screen.getByLabelText(/Pickup address/), { target: { value: "8 Station Road, London N22 6PE" } });
    fireEvent.click(screen.getByRole("button", { name: "Find times" }));
    const paying = await screen.findByLabelText("How they're paying");
    fireEvent.change(paying, { target: { value: "hours:44444444-4444-4444-8444-444444444444" } });
    fireEvent.click(screen.getByRole("button", { name: "Hold Wed 16 Dec 10am with Anna" }));
    await answer("Hold this time for Priya?", "Hold it");
    expect(await screen.findByText("Paid with 10 hours manual: 5 hours left after this.")).toBeTruthy();
    const holdCall = fetchMock.mock.calls.find(([url]) => url === "/organisations/api/desk/holds") as unknown as [string, RequestInit];
    expect(JSON.parse(String(holdCall[1].body)).learner_package_id).toBe("44444444-4444-4444-8444-444444444444");
  });

  it("lists every held time with who held it, and resends or lets go", async () => {
    const fetchMock = routed({
      "/organisations/api/desk/holds/33333333-3333-4333-8333-333333333333/resend": () => respond({ texted: true }, 200),
      "/organisations/api/desk/holds/33333333-3333-4333-8333-333333333333": () => respond({ released: true }),
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<DeskBoard school={school} holds={[hold(), hold({ id: "55555555-5555-4555-8555-555555555555", learner_name: "Tom Reid", held_by_you: true, link_sent_at: null })]} />);
    const list = screen.getByRole("list", { name: "Held times" });
    expect(within(list).getByText("Held by Jo Office")).toBeTruthy();
    expect(within(list).getByText("Held by you")).toBeTruthy();
    expect(within(list).getByText("Text not sent")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Resend the link to Priya Shah" }));
    expect((await screen.findByRole("status")).textContent).toContain("We texted Priya Shah a new link.");

    fireEvent.click(screen.getByRole("button", { name: "Let go of Priya Shah's time" }));
    // Nothing is let go until the question is answered.
    expect(fetchMock.mock.calls.some(([, init]) => (init as RequestInit | undefined)?.method === "DELETE")).toBe(false);
    await answer("Let go of Priya Shah's time?", "Let go");
    await waitFor(() => expect(fetchMock.mock.calls.some(([, init]) => (init as RequestInit | undefined)?.method === "DELETE")).toBe(true));
    expect(refresh).toHaveBeenCalled();
  });

  it("says nothing is held", () => {
    render(<DeskBoard school={school} holds={[]} />);
    expect(screen.getByText("Nothing held")).toBeTruthy();
  });
});
