import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const orgRead = vi.fn();
let role: "admin" | "operator" = "admin";
vi.mock("@/lib/organisations/portal", () => ({ orgRead: (...args: unknown[]) => orgRead(...args) }));
vi.mock("@/lib/organisations/role-server", () => ({ getPortalRole: async () => role }));

import WebsiteStatsPage from "@/app/organisations/(portal)/website-stats/page";
import { isActive, navFor } from "@/components/organisations/PortalShell";
import { OrganisationPortalApiError } from "@/lib/organisations/api";
import { chartTop, number, pageName, periodFrom, versus, type SiteStats } from "@/lib/organisations/site-stats";

const stats = (over: Partial<SiteStats> = {}): SiteStats => ({
  updated_at: "2026-12-23T09:58:00.000Z", since: "2026-11-02", from: "2026-12-17", to: "2026-12-23", visits: 1240, views: 3095, previous: { visits: 1220, views: 3100 },
  days: ["17", "18", "19", "20", "21", "22", "23"].map((d, i) => ({ date: `2026-12-${d}`, visits: [0, 100, 200, 300, 400, 200, 40][i]!, views: i * 100 })),
  pages: [{ path: "/", visits: 900, views: 1500 }, { path: "/weekly-driving-lessons", visits: 300, views: 400 }],
  sources: [{ name: "Google", visits: 800 }, { name: "Typed in or a saved link", visits: 440 }],
  devices: [{ name: "Phone", visits: 1000 }, { name: "Computer", visits: 1 }],
  actions: { book: 90, call: 31, messages: 12, checkouts: 5, orders: 3 }, ...over,
});
const open = async (days?: string) => render(await WebsiteStatsPage({ searchParams: Promise.resolve({ days }) }));
const show = async (over: Partial<SiteStats> = {}, days = "7") => {
  orgRead.mockResolvedValueOnce({ connected: true, ready: true, stats: stats(over) });
  return open(days);
};

beforeEach(() => { role = "admin"; });
afterEach(() => { orgRead.mockReset(); });

describe("Website stats page", () => {
  it("is a school admin's nav item, never an operator's", () => {
    expect(navFor("admin").find((i) => i.label === "Website stats")?.href).toBe("/organisations/website-stats");
    expect(navFor("operator").some((i) => i.href === "/organisations/website-stats")).toBe(false);
    expect(isActive("/organisations/website-stats", "/organisations/website")).toBe(false);
  });

  it("tells an operator it is the admin's, without asking the API", async () => {
    role = "operator";
    await open();
    expect(screen.getByRole("heading", { name: "Only your school's admin can see website stats" })).toBeTruthy();
    expect(orgRead).not.toHaveBeenCalled();
  });

  it("covers 28 days unless the address says otherwise, and marks which", async () => {
    await show({}, "nonsense");
    expect(orgRead).toHaveBeenCalledWith("/v1/school-desk/site/stats?days=28", { returnTo: "/organisations/website-stats" });
    expect(screen.getByRole("link", { name: "Last 28 days" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "Last 90 days" }).getAttribute("href")).toBe("/organisations/website-stats?days=90");
    expect([periodFrom("90"), periodFrom("7"), periodFrom("7&x=1"), periodFrom(["7", "90"])]).toEqual([90, 7, 28, 28]);
  });

  it("shows the totals, what people did, where from and which pages", async () => {
    await show();
    for (const text of ["1,240", "20 more than the 7 days before", "3,095", "5 fewer than the 7 days before", "Tapped to book", "90", "Home page", "Weekly driving lessons", "Google"]) expect(screen.getByText(text)).toBeTruthy();
    expect(screen.getByText(/Phone: 1,000 visits\. Computer: 1 visit\. .*Updated at 9:58am\./)).toBeTruthy();
  });

  it("does not compare, and says when counting began, while it is new", async () => {
    await show({ since: "2026-12-22", previous: null });
    expect(screen.queryByText(/days before$/)).toBeNull();
    expect(screen.getByText("Counting began on 22 December 2026, so the days before that are empty.")).toBeTruthy();
  });

  it("says plainly when there is nothing: no visits, not on yet, not connected, not loaded", async () => {
    await show({ visits: 0, since: null });
    expect(screen.getByText("No visits counted yet")).toBeTruthy();
    await show({ visits: 0 });
    expect(screen.getByText("No visits in the last 7 days")).toBeTruthy();
    orgRead.mockResolvedValueOnce({ connected: true, ready: false, stats: null });
    await open();
    expect(screen.getByText("Website stats are not switched on yet. Newdryve is setting them up.")).toBeTruthy();
    orgRead.mockResolvedValueOnce({ connected: false, ready: false, stats: null });
    await open();
    expect(screen.getByText("Your website is not connected yet. Ask Newdryve to connect it.")).toBeTruthy();
    orgRead.mockRejectedValueOnce(new OrganisationPortalApiError("PostHog is down", 503));
    await open();
    expect(screen.getByText("Your website stats could not be loaded")).toBeTruthy();
    expect(screen.queryByText(/PostHog/)).toBeNull();
  });
});

describe("Visits per day", () => {
  it("names the busiest day, then the day picked with the keys", async () => {
    await show();
    const chart = screen.getByRole("slider", { name: "Visits per day" });
    expect(chart.getAttribute("aria-valuetext")).toBe("Mon 21 Dec: 400 visits, 400 pages viewed");
    expect(screen.getByText(/the busiest day/)).toBeTruthy();
    fireEvent.keyDown(chart, { key: "ArrowRight" });
    expect(chart.getAttribute("aria-valuetext")).toBe("Tue 22 Dec: 200 visits, 500 pages viewed");
    fireEvent.keyDown(chart, { key: "End" });
    fireEvent.keyDown(chart, { key: "ArrowRight" });
    expect(chart.getAttribute("aria-valuetext")).toMatch(/^Wed 23 Dec/);
    fireEvent.blur(chart);
    expect(chart.getAttribute("aria-valuetext")).toMatch(/^Mon 21 Dec/);
  });

  it("picks the day under the pointer", async () => {
    await show();
    const chart = screen.getByRole("slider");
    chart.getBoundingClientRect = () => ({ left: 100, width: 700 }) as DOMRect;
    fireEvent(chart, new MouseEvent("pointermove", { bubbles: true, clientX: 350 }));
    expect(chart.getAttribute("aria-valuetext")).toMatch(/^Sat 19 Dec: 200 visits/);
  });

  it("draws each day to scale, and has every day in a table, newest first", async () => {
    const { container } = await show();
    const height = (d: string) => (container.querySelector(`[data-day="${d}"] > span`) as HTMLElement).getAttribute("style");
    expect(height("2026-12-21")).toContain("100%");
    expect(height("2026-12-19")).toContain("50%");
    expect(height("2026-12-17")).not.toContain("%");
    const rows = within(container.querySelector("table")!).getAllByRole("row", { hidden: true }).slice(1);
    expect(rows.map((r) => r.textContent)).toHaveLength(7);
    expect(rows[0]!.textContent).toBe("Wed 23 Dec40600");
  });
});

describe("words and numbers", () => {
  it("are plain", () => {
    expect([number(0), number(999), number(1284), number(1234567)]).toEqual(["0", "999", "1,284", "1,234,567"]);
    expect([versus(5, 5, 7), versus(1, undefined, 7)]).toEqual(["Same as the 7 days before", undefined]);
    expect(["/", "/shop/thanks", "/faqs"].map(pageName)).toEqual(["Home page", "Shop, thanks", "Faqs"]);
    expect([0, 1, 3, 10, 11, 81, 450].map(chartTop)).toEqual([2, 2, 4, 10, 20, 100, 600]);
  });
});
