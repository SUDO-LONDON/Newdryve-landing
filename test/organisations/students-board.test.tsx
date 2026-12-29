import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { DeskLearner, DeskPackage, DeskSchool, SoldHours } from "@/lib/organisations/desk";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn() }), usePathname: () => "/organisations/students" }));
const { default: StudentsBoard } = await import("@/components/organisations/StudentsBoard");
const { default: OperatorPackages } = await import("@/components/organisations/OperatorPackages");
const { default: PortalShell } = await import("@/components/organisations/PortalShell");
const { default: AppBar } = await import("@/components/organisations/AppBar");

const school: DeskSchool = {
  organisation: { id: "org-1", name: "Chilled Driving" },
  instructors: [{ id: "11111111-1111-4111-8111-111111111111", first_name: "Anna", transmissions: ["manual", "auto"], gender: "female" }],
  lesson_type_codes: ["1h"],
  transmissions: ["manual", "auto"],
};

const maya: DeskLearner = {
  key: "n:+447700900222", name: "Maya Patel", has_account: false, phone_last_digits: "222", phone_e164: "+447700900222",
  pickup_postcode: "N22 6PE", transmission: "auto", last_activity_at: "2026-12-14T10:00:00.000Z",
  upcoming: [], waiting_to_confirm: [], hours: [{ name: "10 hours", hours_left_label: "8 hours", expires_at: null }],
};
const priya: DeskLearner = {
  ...maya, key: "p:priya", name: "Priya Shah", has_account: true, phone_last_digits: "123", phone_e164: "+447700900123", pickup_postcode: null, transmission: null, hours: [],
  upcoming: [{ booking_id: "b1", starts_at: "2026-12-16T10:00:00.000Z", when_label: "Wed 16 Dec 10am", instructor_first_name: "Anna", status: "confirmed" }],
};
const packages: DeskPackage[] = [{ id: "pkg-10", name: "10 hours", hours_label: "10 hours", category_label: "Weekly manual", price_pence: 30000, valid_months: 12 }];

function respond(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  refresh.mockReset();
});

const students = () => render(<StudentsBoard school={school} learners={[maya, priya]} packages={packages} holds={[]} />);

/** Answers the question the portal asks in its own box. */
async function answer(title: string, button: string) {
  const box = await screen.findByRole("alertdialog", { name: title });
  fireEvent.click(within(box).getByRole("button", { name: button }));
  return box;
}

describe("Students", () => {
  it("lists the school's learners with their mobile, next lesson and hours left", () => {
    students();
    const list = screen.getByRole("list", { name: "Your learners" });
    expect(within(list).getByText("Maya Patel")).toBeTruthy();
    expect(within(list).getByText("07700 900222, N22 6PE")).toBeTruthy();
    expect(within(list).getByText("10 hours: 8 hours left")).toBeTruthy();
    expect(within(list).getByText("Next: Wed 16 Dec 10am with Anna")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Waiting to confirm" })).toBeTruthy();
  });

  it("opens a learner's record from their name", () => {
    students();
    expect(screen.getByRole("link", { name: /Maya Patel/ }).getAttribute("href")).toBe("/organisations/students/n%3A%2B447700900222");
  });

  it("finds a learner by name or mobile a moment after typing", async () => {
    const fetchMock = vi.fn(async () => respond({ items: [priya] }));
    vi.stubGlobal("fetch", fetchMock);
    students();
    fireEvent.change(screen.getByLabelText("Find a learner"), { target: { value: "pri" } });
    expect(await screen.findByRole("list", { name: "Learners found" })).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith("/organisations/api/desk/learners?q=pri", undefined);
    expect(screen.queryByText("Maya Patel")).toBeNull();
  });

  it("adds a learner to the list", async () => {
    const fetchMock = vi.fn(async () => respond({ learner: { id: "l1", key: "n:+447700900444", name: "Sam Lee", phone_e164: "+447700900444", pickup_postcode: null, transmission: "manual" }, already_listed: false }, 201));
    vi.stubGlobal("fetch", fetchMock);
    students();
    fireEvent.click(screen.getByRole("button", { name: "Add a learner" }));
    const form = screen.getByRole("dialog", { name: "Add a learner" });
    fireEvent.change(within(form).getByLabelText("Name"), { target: { value: "Sam Lee" } });
    fireEvent.change(within(form).getByLabelText("Mobile"), { target: { value: "07700 900444" } });
    fireEvent.click(within(form).getByRole("radio", { name: "Manual" }));
    fireEvent.click(within(form).getByRole("button", { name: "Add learner" }));
    expect(await screen.findByText("Sam Lee is on your list.")).toBeTruthy();
    // The box closes; what happened is said at the bottom of the page.
    expect(screen.queryByRole("dialog", { name: "Add a learner" })).toBeNull();
    expect(JSON.parse(String((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body))).toEqual({ name: "Sam Lee", mobile: "07700 900444", transmission: "manual" });
    expect(refresh).toHaveBeenCalled();
  });

  it("refuses a mobile that can't be one, without calling the API", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    students();
    fireEvent.click(screen.getByRole("button", { name: "Add a learner" }));
    const form = screen.getByRole("dialog", { name: "Add a learner" });
    fireEvent.change(within(form).getByLabelText("Name"), { target: { value: "Sam" } });
    fireEvent.change(within(form).getByLabelText("Mobile"), { target: { value: "020 7946 0000" } });
    fireEvent.click(within(form).getByRole("button", { name: "Add learner" }));
    expect(within(form).getByText("Type a UK mobile, like 07700 900123.")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sells a package to a learner from their row, once confirmed, with a retry key", async () => {
    const fetchMock = vi.fn(async () => respond({ learner_package: { id: "lp1" } }, 201));
    vi.stubGlobal("fetch", fetchMock);
    students();
    fireEvent.click(screen.getByRole("button", { name: "Sell Maya Patel a package" }));
    const form = screen.getByRole("dialog", { name: "Sell a package" });
    expect((within(form).getByLabelText("Name") as HTMLInputElement).value).toBe("Maya Patel");
    expect(within(form).getByText("10 hours, Weekly manual, valid for 12 months")).toBeTruthy();
    fireEvent.click(within(form).getByRole("button", { name: "Record the sale" }));
    // Nothing is recorded until the question is answered.
    expect(fetchMock).not.toHaveBeenCalled();
    const box = await answer("Record this sale?", "Yes, record it");
    expect(box.textContent).toContain("Maya Patel paid you for 10 hours (£300.00). Nothing is charged through Newdryve.");
    expect(await screen.findByText(/10 hours recorded for Maya Patel/)).toBeTruthy();
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/organisations/api/desk/learner-packages");
    expect(JSON.parse(String(init.body))).toEqual({ learner_name: "Maya Patel", mobile: "07700 900222", package_id: "pkg-10" });
    expect((init.headers as Record<string, string>)["idempotency-key"]).toMatch(/^sale-/);
  });

  it("records no sale when the question is cancelled", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    students();
    fireEvent.click(screen.getByRole("button", { name: "Sell Maya Patel a package" }));
    fireEvent.click(within(screen.getByRole("dialog", { name: "Sell a package" })).getByRole("button", { name: "Record the sale" }));
    await answer("Record this sale?", "Cancel");
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog", { name: "Sell a package" })).toBeTruthy();
  });

  it("books a lesson for a learner with their details already in", () => {
    students();
    fireEvent.click(screen.getByRole("button", { name: "Book a lesson for Maya Patel" }));
    const card = screen.getByRole("dialog", { name: "A lesson for Maya Patel" });
    expect((within(card).getByLabelText("Mobile") as HTMLInputElement).value).toBe("07700 900222");
    // Where this lesson starts is asked in full; the list only keeps a postcode.
    expect((within(card).getByLabelText(/Pickup address/) as HTMLInputElement).value).toBe("");
    expect(within(card).getByRole("radio", { name: "Automatic" }).getAttribute("aria-checked")).toBe("true");
  });
});

describe("Packages for an operator", () => {
  const sold: SoldHours[] = [
    { id: "lp1", name: "10 hours", category_label: "Weekly manual", learner_name: "Maya Patel", has_account: false, phone_last_digits: "222", hours_total_label: "10 hours", hours_left_label: "8 hours", minutes_left: 480, expires_at: "2027-12-14T00:00:00.000Z", state: "active", sold_on: "2026-12-14T10:00:00.000Z" },
    { id: "lp2", name: "Intensive", category_label: "Intensive", learner_name: "Tom Brown", has_account: true, phone_last_digits: "999", hours_total_label: "20 hours", hours_left_label: "0 hours", minutes_left: 0, expires_at: null, state: "used_up", sold_on: "2026-11-01T10:00:00.000Z" },
  ];

  it("shows what the school sells and who has which hours, read only", () => {
    render(<OperatorPackages packages={packages} sold={sold} />);
    expect(screen.getByText("£300.00")).toBeTruthy();
    expect(screen.getByText(/10 hours: 8 hours left of 10 hours, use by 14 December 2027/)).toBeTruthy();
    expect(screen.getByText("All used")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /cancel|adjust|correct|edit/i })).toBeNull();
  });

  it("sells a package from there too, when the school is known", async () => {
    const fetchMock = vi.fn(async () => respond({ learner_package: { id: "lp3" } }, 201));
    vi.stubGlobal("fetch", fetchMock);
    render(<OperatorPackages school={school} packages={packages} sold={sold} learners={[maya]} />);
    fireEvent.click(screen.getByRole("button", { name: "Sell a package" }));
    const form = screen.getByRole("dialog", { name: "Sell a package" });
    fireEvent.change(within(form).getByLabelText("Learner"), { target: { value: maya.key } });
    fireEvent.click(within(form).getByRole("button", { name: "Record the sale" }));
    await answer("Record this sale?", "Yes, record it");
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(JSON.parse(String((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body))).toEqual({ learner_name: "Maya Patel", mobile: "07700 900222", package_id: "pkg-10" });
    expect(refresh).toHaveBeenCalled();
  });

  it("finds a learner's hours by name or the end of their mobile", () => {
    render(<OperatorPackages packages={packages} sold={sold} />);
    fireEvent.change(screen.getByLabelText("Find a learner"), { target: { value: "tom" } });
    expect(screen.queryByText("Maya Patel")).toBeNull();
    fireEvent.change(screen.getByLabelText("Find a learner"), { target: { value: "222" } });
    expect(screen.getByText("Maya Patel")).toBeTruthy();
    expect(screen.queryByText("Tom Brown")).toBeNull();
  });
});

describe("the portal for an operator", () => {
  it("shows only Calendar, Students, Packages and Orders, and no bell", () => {
    vi.stubGlobal("fetch", vi.fn(async () => respond({ items: [], unread: 0 })));
    render(<PortalShell email="jo@school.test" role="operator"><p>page</p></PortalShell>);
    const nav = screen.getAllByRole("navigation", { name: "Portal sections" })[0]!;
    expect(within(nav).getAllByRole("link").map((a) => a.textContent)).toEqual(["Calendar", "Students", "Requests", "Enquiries", "Packages", "Orders"]);
    expect(screen.queryByRole("button", { name: /notifications/i })).toBeNull();
  });

  it("has the operator's own top bar: the three tabs, the page's controls and the account", () => {
    render(
      <PortalShell email="jo@school.test" role="operator">
        <AppBar><button type="button">Today</button></AppBar>
        <p>page</p>
      </PortalShell>
    );
    // One bar, not the fallback and the page's own.
    expect(screen.getAllByRole("banner")).toHaveLength(1);
    const students = within(screen.getAllByRole("navigation", { name: "Portal sections" })[0]!).getByRole("link", { name: "Students" });
    expect(students.getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("button", { name: "Today" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Account, jo@school.test" }));
    const menu = screen.getByRole("menu", { name: "Account" });
    expect(within(menu).getByText("jo@school.test")).toBeTruthy();
    expect(within(menu).getAllByRole("menuitem").map((item) => item.textContent?.trim())).toEqual(["Link WhatsApp", "WhatsApp questions", "Sign out"]);
    expect(within(menu).getByRole("menuitem", { name: "Sign out" }).closest("form")?.getAttribute("action")).toBe("/organisations/auth/signout");
    expect(within(menu).getByRole("menuitem", { name: "WhatsApp questions" }).getAttribute("href")).toBe("https://newdryve.com/faq#schools-whatsapp-desk");
  });

  it("an admin keeps the whole portal, with Students and Calendar in it", () => {
    vi.stubGlobal("fetch", vi.fn(async () => respond({ items: [], unread_count: 0 })));
    render(<PortalShell email="owner@school.test" role="admin"><p>page</p></PortalShell>);
    const nav = screen.getAllByRole("navigation", { name: "Portal sections" })[0]!;
    const labels = within(nav).getAllByRole("link").map((a) => a.textContent);
    expect(labels).toEqual(expect.arrayContaining(["Overview", "Students", "Calendar", "Operators", "Settings"]));
    expect(labels).not.toContain("Desk");
    expect(labels).not.toContain("Diary");
  });
});
