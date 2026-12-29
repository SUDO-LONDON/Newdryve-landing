import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const orgRead = vi.fn();
let role: "admin" | "operator" = "admin";
vi.mock("@/lib/organisations/portal", () => ({ orgRead: (...args: unknown[]) => orgRead(...args) }));
vi.mock("@/lib/organisations/role-server", () => ({ getPortalRole: async () => role }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }), usePathname: () => "/organisations/website" }));

import WebsitePage from "@/app/organisations/(portal)/website/page";
import { NAV, navFor } from "@/components/organisations/PortalShell";
import WebsiteEditor from "@/components/organisations/WebsiteEditor";
import type { SchoolSite } from "@/lib/organisations/site";

const SAVED_AT = "2026-12-19T14:30:00.000Z";
function site(): SchoolSite {
  return {
    key: "chilled-driving",
    url: "https://www.chilleddriving.example/",
    updated_at: SAVED_AT,
    updated_by: { name: "Alan" },
    content: {
      version: 1,
      priceLists: [
        {
          id: "weekly", title: "Weekly manual lessons", note: "Prices are per block.",
          columns: [{ id: "a-off", label: "NR1–7, off-peak" }, { id: "a-peak", label: "NR1–7, peak" }],
          rows: [
            { id: "intro", label: "New pupil offer, 10 hours", prices: { "a-off": 40000, "a-peak": null } },
            { id: "single", label: "Single hour", prices: { "a-off": 4200, "a-peak": 4500 } },
          ],
        },
      ],
      events: [
        {
          id: "young-drivers", title: "Young Drivers days", times: ["09:00", "10:20", "11:40"],
          dates: [{ date: "2026-11-07", times: ["09:00"] }, { date: "2027-04-17", times: ["09:00", "11:40"] }],
        },
      ],
      areas: [{ id: "manual", title: "Manual lessons", note: "Where manual lessons are taught.", postcodes: ["NR1", "NR2", "NR10"] }],
    },
  };
}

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
const field = (name: string | RegExp) => screen.getByLabelText(name) as HTMLInputElement;
const saveButton = () => screen.getByRole("button", { name: "Save changes" }) as HTMLButtonElement;
const INTRO_OFF = "Weekly manual lessons: New pupil offer, 10 hours, NR1–7, off-peak (£)";
const INTRO_PEAK = "Weekly manual lessons: New pupil offer, 10 hours, NR1–7, peak (£)";
const editor = () => render(<WebsiteEditor site={site()} today="2026-12-19" />);

beforeEach(() => {
  role = "admin";
});
afterEach(() => {
  vi.unstubAllGlobals();
  orgRead.mockReset();
});

describe("Website nav item", () => {
  it("is in a school admin's menu and never in an operator's", () => {
    expect(navFor("admin").map((item) => item.label)).toContain("Website");
    expect(NAV.find((item) => item.label === "Website")?.href).toBe("/organisations/website");
    expect(navFor("operator").map((item) => item.label)).not.toContain("Website");
    expect(navFor("operator").some((item) => item.href === "/organisations/website")).toBe(false);
  });
});

describe("Website page", () => {
  it("tells an operator the website is the admin's, without asking the API", async () => {
    role = "operator";
    render(await WebsitePage());
    expect(screen.getByRole("heading", { name: "Only your school's admin can change the website" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Back to the calendar" }).getAttribute("href")).toBe("/organisations/calendar");
    expect(orgRead).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Save changes" })).toBeNull();
  });

  it("says so when the school has no website connected", async () => {
    orgRead.mockResolvedValueOnce({ site: null });
    render(await WebsitePage());
    expect(orgRead).toHaveBeenCalledWith("/v1/school-desk/site", { returnTo: "/organisations/website" });
    expect(screen.getByText("Your website is not connected yet. Ask Newdryve to connect it.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Save changes" })).toBeNull();
  });

  it("opens the editor on the school's site", async () => {
    orgRead.mockResolvedValueOnce({ site: site() });
    render(await WebsitePage());
    expect(screen.getByRole("heading", { level: 1, name: "Website" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Prices" })).toBeTruthy();
  });
});

describe("WebsiteEditor", () => {
  it("shows the site, when it was last saved and by whom, and the three sections", () => {
    editor();
    expect(screen.getByRole("link", { name: "chilleddriving.example" }).getAttribute("href")).toBe("https://www.chilleddriving.example/");
    expect(screen.getByText(/Last saved Sat 19 Dec 2026 at 2:30pm by Alan/)).toBeTruthy();
    for (const title of ["Prices", "Dates", "Areas"]) expect(screen.getByRole("heading", { level: 2, name: title })).toBeTruthy();

    expect(field(INTRO_OFF).value).toBe("£400.00");
    expect(field(INTRO_PEAK).value).toBe("");
    expect(field(INTRO_PEAK).placeholder).toBe("Not offered");

    // A past date is marked, and can still be removed.
    const past = screen.getByText("Sat 7 Nov 2026").closest("li")!;
    expect(within(past).getByText("Past")).toBeTruthy();
    expect(within(past).getByRole("button", { name: "Remove Sat 7 Nov 2026" })).toBeTruthy();
    const coming = screen.getByText("Sat 17 Apr 2027").closest("li")!;
    expect(within(coming).queryByText("Past")).toBeNull();
    expect((within(coming).getByLabelText("9:00am on Sat 17 Apr 2027") as HTMLInputElement).checked).toBe(true);
    expect((within(coming).getByLabelText("10:20am on Sat 17 Apr 2027") as HTMLInputElement).checked).toBe(false);

    // Districts in natural order.
    const chips = within(screen.getByRole("list", { name: "Manual lessons postcode districts" })).getAllByRole("button");
    expect(chips.map((chip) => chip.textContent)).toEqual(["NR1", "NR2", "NR10"]);
    expect(saveButton().disabled).toBe(true);
  });

  it("edits a price, adds and removes a date and a postcode, and saves the whole document with the updated_at it read", async () => {
    const after = site();
    after.updated_at = "2026-12-19T15:00:00.000Z";
    const calls = stubFetch((call) => {
      after.content = call.body!.content as SchoolSite["content"];
      return { status: 200, body: { site: after } };
    });
    editor();

    // Prices: one changed, one offered for the first time, one no longer offered.
    fireEvent.change(field(INTRO_OFF), { target: { value: "410" } });
    fireEvent.blur(field(INTRO_OFF));
    expect(field(INTRO_OFF).value).toBe("£410.00");
    fireEvent.change(field(INTRO_PEAK), { target: { value: "£45.5" } });
    fireEvent.change(field("Weekly manual lessons: Single hour, NR1–7, peak (£)"), { target: { value: "" } });
    expect(saveButton().disabled).toBe(false);

    // Dates: the past one goes, a new one comes with every time on, then one time off.
    fireEvent.click(screen.getByRole("button", { name: "Remove Sat 7 Nov 2026" }));
    expect(screen.queryByText("Sat 7 Nov 2026")).toBeNull();
    fireEvent.change(field("Add a date to Young Drivers days"), { target: { value: "2027-03-06" } });
    fireEvent.click(screen.getByRole("button", { name: "Add date" }));
    expect(screen.getAllByText(/^Sat \d+ \w+ 2027$/).map((el) => el.textContent)).toEqual(["Sat 6 Mar 2027", "Sat 17 Apr 2027"]);
    for (const time of ["9:00am", "10:20am", "11:40am"]) expect(field(`${time} on Sat 6 Mar 2027`).checked).toBe(true);
    fireEvent.click(field("10:20am on Sat 6 Mar 2027"));

    // Areas: one off, several on (any case, commas or spaces).
    fireEvent.click(screen.getByRole("button", { name: "Remove NR2 from Manual lessons" }));
    fireEvent.change(field("Add to Manual lessons"), { target: { value: "nr13, nr3 NR1" } });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(within(screen.getByRole("list", { name: "Manual lessons postcode districts" })).getAllByRole("button").map((c) => c.textContent)).toEqual(["NR1", "NR3", "NR10", "NR13"]);

    fireEvent.click(saveButton());
    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Saved. Your website shows the change within a minute."));

    expect(calls).toHaveLength(1);
    expect(calls[0]!.url).toBe("/organisations/api/desk/site");
    expect(calls[0]!.method).toBe("PUT");
    const before = site().content;
    expect(calls[0]!.body).toEqual({
      updated_at: SAVED_AT,
      content: {
        version: 1,
        priceLists: [
          {
            ...before.priceLists[0]!,
            rows: [
              { id: "intro", label: "New pupil offer, 10 hours", prices: { "a-off": 41000, "a-peak": 4550 } },
              { id: "single", label: "Single hour", prices: { "a-off": 4200, "a-peak": null } },
            ],
          },
        ],
        events: [
          {
            ...before.events[0]!,
            dates: [{ date: "2027-03-06", times: ["09:00", "11:40"] }, { date: "2027-04-17", times: ["09:00", "11:40"] }],
          },
        ],
        areas: [{ ...before.areas[0]!, postcodes: ["NR1", "NR3", "NR10", "NR13"] }],
      },
    });

    // The page now holds what was saved: nothing to save, and the next save sends the new updated_at.
    expect(saveButton().disabled).toBe(true);
    expect(screen.getByText(/Last saved Sat 19 Dec 2026 at 3:00pm/)).toBeTruthy();
    fireEvent.change(field(INTRO_OFF), { target: { value: "420" } });
    fireEvent.click(saveButton());
    await waitFor(() => expect(calls).toHaveLength(2));
    expect(calls[1]!.body!.updated_at).toBe("2026-12-19T15:00:00.000Z");
  });

  it("lets the admin rename or empty a price list's name on the website, only where the list has one", async () => {
    const named = site();
    named.content.priceLists[0]!.label = "2027";
    const calls = stubFetch((call) => ({ status: 200, body: { site: { ...named, content: call.body!.content } } }));
    render(<WebsiteEditor site={named} today="2026-12-19" />);
    const box = field("Weekly manual lessons: name on your website");
    expect(box.value).toBe("2027");
    fireEvent.change(box, { target: { value: "" } });
    expect(saveButton().disabled).toBe(false);
    fireEvent.click(saveButton());
    await waitFor(() => expect(calls).toHaveLength(1));
    expect((calls[0]!.body!.content as SchoolSite["content"]).priceLists[0]!.label).toBe("");
  });

  it("has no name box for a list without one", () => {
    editor();
    expect(screen.queryByLabelText("Weekly manual lessons: name on your website")).toBeNull();
  });

  it("is not changed by retyping the same price another way", () => {
    editor();
    fireEvent.change(field(INTRO_OFF), { target: { value: "400" } });
    expect(saveButton().disabled).toBe(true);
    fireEvent.change(field(INTRO_OFF), { target: { value: "400.5" } });
    expect(saveButton().disabled).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Undo changes" }));
    expect(field(INTRO_OFF).value).toBe("£400.00");
    expect(saveButton().disabled).toBe(true);
  });

  it("catches a bad price and a date with no start time before the API is asked", () => {
    const calls = stubFetch(() => ({ status: 200, body: { site: site() } }));
    editor();
    fireEvent.change(field(INTRO_OFF), { target: { value: "forty" } });
    fireEvent.blur(field(INTRO_OFF));
    expect(field(INTRO_OFF).getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText("Type a price in pounds, like 40 or 40.50.")).toBeTruthy();
    fireEvent.click(field("9:00am on Sat 7 Nov 2026"));

    fireEvent.click(saveButton());
    expect(calls).toHaveLength(0);
    expect(screen.getByText(/2 things need putting right before saving/)).toBeTruthy();
    expect(screen.getByText("Choose at least one start time for Sat 7 Nov 2026, or remove the date.")).toBeTruthy();
  });

  it("refuses a date already listed and what is not a postcode district, inline", () => {
    editor();
    fireEvent.change(field("Add a date to Young Drivers days"), { target: { value: "2027-04-17" } });
    fireEvent.click(screen.getByRole("button", { name: "Add date" }));
    expect(screen.getByText("Sat 17 Apr 2027 is already listed.")).toBeTruthy();

    fireEvent.change(field("Add to Manual lessons"), { target: { value: "NR4, norwich, NR1 2AB" } });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getByText(/norwich, 2AB are not postcode districts, so they were not added/)).toBeTruthy();
    // The good ones went in; the bad ones stay in the box to be put right.
    expect(field("Add to Manual lessons").value).toBe("norwich, 2AB");
    expect(within(screen.getByRole("list", { name: "Manual lessons postcode districts" })).getAllByRole("button").map((c) => c.textContent)).toEqual(["NR1", "NR2", "NR4", "NR10"]);

    fireEvent.change(field("Add to Manual lessons"), { target: { value: "nr2" } });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getByText("NR2 is already listed.")).toBeTruthy();
  });

  it("shows the API's own message when it refuses the save", async () => {
    stubFetch(() => ({ status: 422, body: { error: "The website's price lists cannot be changed here.", code: "site_structure_changed" } }));
    editor();
    fireEvent.change(field(INTRO_OFF), { target: { value: "410" } });
    fireEvent.click(saveButton());
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("The website's price lists cannot be changed here."));
    // The change is still on the page to try again.
    expect(field(INTRO_OFF).value).toBe("410");
    expect(saveButton().disabled).toBe(false);
  });

  it("says someone else saved first on a 409, and loads their version", async () => {
    const theirs = site();
    theirs.updated_at = "2026-12-19T16:00:00.000Z";
    theirs.updated_by = { name: "Sam" };
    theirs.content.priceLists[0]!.rows[0]!.prices["a-off"] = 39000;
    const calls = stubFetch((call) =>
      call.method === "PUT" ? { status: 409, body: { error: "The website changed.", code: "site_changed" } } : { status: 200, body: { site: theirs } }
    );
    editor();
    fireEvent.change(field(INTRO_OFF), { target: { value: "410" } });
    fireEvent.click(saveButton());
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Someone else saved changes first"));
    expect(saveButton().disabled).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Load the latest" }));
    await waitFor(() => expect(field(INTRO_OFF).value).toBe("£390.00"));
    expect(calls[1]).toMatchObject({ url: "/organisations/api/desk/site", method: "GET" });
    expect(screen.getByText(/Last saved Sat 19 Dec 2026 at 4:00pm by Sam/)).toBeTruthy();
    expect(screen.queryByText("Someone else saved changes first")).toBeNull();
    expect(saveButton().disabled).toBe(true);
  });

  it("warns before leaving with unsaved changes, and not otherwise", () => {
    editor();
    const leave = () => {
      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(leave()).toBe(false);
    fireEvent.change(field(INTRO_OFF), { target: { value: "410" } });
    expect(leave()).toBe(true);

    // A link to another portal page asks first; "no" stays on the page.
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const link = document.createElement("a");
    link.href = "/organisations/packages";
    document.body.appendChild(link);
    const click = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
    link.dispatchEvent(click);
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(click.defaultPrevented).toBe(true);
    link.remove();

    fireEvent.click(screen.getByRole("button", { name: "Undo changes" }));
    expect(leave()).toBe(false);
  });
});
