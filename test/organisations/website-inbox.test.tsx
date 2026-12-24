import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const orgRead = vi.fn();
let role: "admin" | "operator" = "admin";
vi.mock("@/lib/organisations/portal", () => ({ orgRead: (...args: unknown[]) => orgRead(...args) }));
vi.mock("@/lib/organisations/role-server", () => ({ getPortalRole: async () => role }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }), usePathname: () => "/organisations/website-enquiries", redirect: (to: string) => { throw new Error(`redirect ${to}`); } }));

import OrdersPage from "@/app/organisations/(portal)/orders/page";
import PaymentsPage from "@/app/organisations/(portal)/payments/page";
import WebsiteEnquiriesPage from "@/app/organisations/(portal)/website-enquiries/page";
import PortalShell, { isActive, navFor } from "@/components/organisations/PortalShell";
import WebsiteInbox from "@/components/organisations/WebsiteInbox";
import WebsiteOrders from "@/components/organisations/WebsiteOrders";
import { OrganisationPortalApiError } from "@/lib/organisations/api";
import { mailHref, telHref, type SiteEnquiry, type SiteOrder } from "@/lib/organisations/site-inbox";

const enquiry = (id: string, over: Partial<SiteEnquiry> = {}): SiteEnquiry => ({
  id, created_at: "2026-12-22T09:05:00Z", name: "Test Pupil", email: "pupil@example.com", phone: "07700 900001", postcode: "NR1",
  topic: "Weekly lessons", message: "Do you have Saturdays?\nThanks", page: "/contact-us", emailed: true, handled_at: null, handled_by: null, ...over,
});
const order = (id: string, over: Partial<SiteOrder> = {}): SiteOrder => ({
  id, created_at: "2026-12-21T09:00:00Z", status: "paid", total_pence: 7300, refunded_pence: 0,
  items: [{ name: "Standard manual experience", quantity: 1, total_pence: 6900 }, { name: "Postage: First class", quantity: 1, total_pence: 400 }],
  slot: { date: "2027-04-17", time: "09:00" }, detail: { label: "Name of the young driver", value: "Test Child" },
  customer: { name: "Test Buyer", email: "buyer@example.com", phone: "+447700900002" }, address: ["1 Test Street", "Norwich", "NR1 1AA"], ...over,
});
const inbox = (enquiries: SiteEnquiry[] = [], more = false) => render(<WebsiteInbox enquiries={{ connected: true, enquiries, more }} />);
const list = (orders: SiteOrder[]) => render(<WebsiteOrders data={{ connected: true, orders, more: false }} refunds="" />);

beforeEach(() => { role = "admin"; });
afterEach(() => { vi.unstubAllGlobals(); orgRead.mockReset(); });

describe("Website enquiries nav item", () => {
  it("is a school admin's, never an operator's, and does not light up Website", () => {
    expect(navFor("admin").find((i) => i.label === "Website enquiries")?.href).toBe("/organisations/website-enquiries");
    expect(navFor("operator").some((i) => i.href.includes("website"))).toBe(false);
    expect(isActive("/organisations/website-enquiries", "/organisations/website")).toBe(false);
  });
});

describe("Website enquiries page", () => {
  it("tells an operator it is the admin's, without asking the API", async () => {
    role = "operator";
    render(await WebsiteEnquiriesPage());
    expect(screen.getByRole("heading", { name: "Only your school's admin can see website enquiries" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "See orders" }).getAttribute("href")).toBe("/organisations/orders");
    expect(orgRead).not.toHaveBeenCalled();
  });

  it("says so when the school has no website connected", async () => {
    orgRead.mockResolvedValueOnce({ connected: false, enquiries: [], more: false });
    render(await WebsiteEnquiriesPage());
    expect(screen.getByText("Your website is not connected yet. Ask Newdryve to connect it.")).toBeTruthy();
  });

  it("shows the messages, asking for nothing else, and says when they could not be read", async () => {
    orgRead.mockResolvedValueOnce({ connected: true, enquiries: [enquiry("e1")], more: false });
    const first = render(await WebsiteEnquiriesPage());
    expect(screen.getByRole("article", { name: "Enquiry from Test Pupil" })).toBeTruthy();
    expect(orgRead.mock.calls.map((c) => c[0])).toEqual(["/v1/school-desk/site/enquiries"]);
    first.unmount();
    orgRead.mockRejectedValueOnce(new OrganisationPortalApiError("Down", 502));
    render(await WebsiteEnquiriesPage());
    expect(screen.getByRole("alert").textContent).toContain("Your website enquiries could not be loaded");
  });

  it("lets a sign-in redirect through", async () => {
    orgRead.mockRejectedValue(new Error("NEXT_REDIRECT"));
    await expect(WebsiteEnquiriesPage()).rejects.toThrow("NEXT_REDIRECT");
  });
});

describe("enquiries", () => {
  it("shows who wrote, what they asked and how to reach them, those waiting apart from those dealt with", () => {
    inbox([enquiry("e1"), enquiry("e2", { name: "Done Person", handled_at: "2026-12-22T11:00:00Z", handled_by: { name: "Alan" } })]);
    expect(screen.getByRole("heading", { name: "Waiting for a reply (1)" })).toBeTruthy();
    const card = within(screen.getByRole("article", { name: "Enquiry from Test Pupil" }));
    expect(card.getByText(/Do you have Saturdays\?/)).toBeTruthy();
    expect(card.getByText("Tue 22 Dec 2026, 9:05am · NR1")).toBeTruthy();
    expect(card.getByText("Weekly lessons")).toBeTruthy();
    expect(card.getByText("Sent from /contact-us")).toBeTruthy();
    expect(card.getByRole("link", { name: "07700 900001" }).getAttribute("href")).toBe("tel:07700900001");
    expect(card.getByRole("link", { name: "pupil@example.com" }).getAttribute("href")).toBe("mailto:pupil@example.com");
    expect(within(screen.getByRole("article", { name: "Enquiry from Done Person" })).getByText(/Dealt with by Alan/)).toBeTruthy();
  });

  it("says when one was never emailed to the office", () => {
    inbox([enquiry("e1", { emailed: false }), enquiry("e2")]);
    expect(screen.getAllByText("This one was not emailed to your office, so it is only here.")).toHaveLength(1);
  });

  it("shows what was typed as plain text", () => {
    const { container } = inbox([enquiry("e1", { name: "<b>Bold</b>", message: "<img src=x onerror=alert(1)>" })]);
    expect(container.querySelector("img, b")).toBeNull();
    expect(screen.getByText("<img src=x onerror=alert(1)>")).toBeTruthy();
    expect(mailHref("a@b.com?bcc=c@d.com&body=x")).toBe("mailto:a@b.com%3Fbcc%3Dc%40d.com%26body%3Dx");
    expect(telHref("call me")).toBeNull();
  });

  it("moves one to dealt with, and says when that did not save", async () => {
    const calls: Array<{ url: string; init: RequestInit }> = [];
    let fail = true;
    vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return fail
        ? new Response(JSON.stringify({ error: "Could not reach Newdryve. Try again." }), { status: 502 })
        : new Response(JSON.stringify({ enquiry: enquiry("e1", { handled_at: "2026-12-22T11:00:00Z", handled_by: { name: "Alan" } }) }), { status: 200 });
    }));
    inbox([enquiry("e1")]);
    fireEvent.click(screen.getByRole("button", { name: "Mark as dealt with" }));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("Could not reach Newdryve. Try again."));
    fail = false;
    fireEvent.click(screen.getByRole("button", { name: "Mark as dealt with" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Move back to waiting" })).toBeTruthy());
    expect(calls[1]).toMatchObject({ url: "/organisations/api/desk/site/enquiries/e1", init: { method: "PATCH", body: JSON.stringify({ handled: true }) } });
    expect(screen.getByText("Nothing waiting. You have dealt with every enquiry.")).toBeTruthy();
  });

  it("says when there are none", () => {
    inbox();
    expect(screen.getByText("No enquiries yet")).toBeTruthy();
  });
});

describe("orders", () => {
  it("shows what was bought, for when, for whom and where it goes", () => {
    list([order("o1")]);
    const card = within(screen.getByRole("article", { name: "Order from Test Buyer" }));
    for (const text of ["£73.00", "Paid", "Standard manual experience", "£69.00", "Sat 17 Apr 2027, 9:00am", "Name of the young driver:", "Test Child", "1 Test Street, Norwich, NR1 1AA"]) {
      expect(card.getByText(text)).toBeTruthy();
    }
    expect(card.getByRole("link", { name: "+447700900002" }).getAttribute("href")).toBe("tel:+447700900002");
  });

  it("says when money went back or is not in yet", () => {
    list([order("a", { status: "part_refunded", refunded_pence: 1000 }), order("b", { status: "processing" }), order("c", { status: "refunded", refunded_pence: 7300 })]);
    expect(screen.getByText("Part refunded")).toBeTruthy();
    expect(screen.getByText("£10.00")).toBeTruthy();
    expect(screen.getByText("Payment processing")).toBeTruthy();
    expect(screen.getByText("Refunded")).toBeTruthy();
  });
});

describe("the admin's Orders page", () => {
  const open = async () => render(<PortalShell email="boss@school.test" role="admin">{await OrdersPage()}</PortalShell>);

  it("is in the admin's menu and lists what was bought, with how to refund it", async () => {
    expect(navFor("admin").find((i) => i.label === "Orders")?.href).toBe("/organisations/orders");
    orgRead.mockResolvedValueOnce({ connected: true, orders: [order("o1")], more: false });
    await open();
    expect(screen.getByRole("heading", { level: 1, name: "Orders" })).toBeTruthy();
    expect(screen.getByRole("article", { name: "Order from Test Buyer" })).toBeTruthy();
    expect(screen.getByText(/To refund an order, open it in your Stripe dashboard\./)).toBeTruthy();
  });

  it("says when there is no website, or the orders could not be read", async () => {
    orgRead.mockResolvedValueOnce({ connected: false, orders: [], more: false });
    const first = await open();
    expect(screen.getByText("Your website is not connected yet. Ask Newdryve to connect it.")).toBeTruthy();
    first.unmount();
    orgRead.mockRejectedValueOnce(new OrganisationPortalApiError("Stripe is down", 502));
    await open();
    expect(screen.getByRole("alert").textContent).toContain("Your website orders could not be loaded");
  });
});

describe("an operator's Orders tab", () => {
  const open = async () => render(<PortalShell email="jo@school.test" role="operator">{await OrdersPage()}</PortalShell>);
  beforeEach(() => { role = "operator"; });

  it("lists what was bought, asks for orders only, and leaves refunds to the admin", async () => {
    orgRead.mockResolvedValueOnce({ connected: true, orders: [order("o1")], more: false });
    await open();
    expect(screen.getByRole("heading", { level: 1, name: "Orders" })).toBeTruthy();
    expect(screen.getByRole("article", { name: "Order from Test Buyer" })).toBeTruthy();
    expect(screen.getByText(/Refunds are made by your school's admin\./)).toBeTruthy();
    expect(orgRead.mock.calls.map((c) => c[0])).toEqual(["/v1/school-desk/site/orders"]);
  });

  it("says when there are none, no website, or they could not be read", async () => {
    orgRead.mockResolvedValueOnce({ connected: true, orders: [], more: false });
    const first = await open();
    expect(screen.getByText("No orders yet")).toBeTruthy();
    first.unmount();
    orgRead.mockResolvedValueOnce({ connected: false, orders: [], more: false });
    const second = await open();
    expect(screen.getByText(/website is not connected yet/)).toBeTruthy();
    second.unmount();
    orgRead.mockRejectedValueOnce(new OrganisationPortalApiError("Stripe is down", 502));
    await open();
    expect(screen.getByRole("alert").textContent).toContain("Your website orders could not be loaded");
  });

  it("takes the place of Payments: an old link lands on it, and an admin goes to their own pages", async () => {
    expect(navFor("operator").map((i) => i.label)).toEqual(["Calendar", "Students", "Packages", "Orders"]);
    await expect(PaymentsPage()).rejects.toThrow("redirect /organisations/orders");
    role = "admin";
    await expect(PaymentsPage()).rejects.toThrow("redirect /organisations/settings#payments");
  });
});
