import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { opsOrganisation } from "../fixtures";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));
const { default: OrganisationPortalClient } = await import("@/components/organisations/OrganisationPortalClient");

describe("portal overview", () => {
  it("says the school has been cancelled instead of 'not linked'", () => {
    render(<OrganisationPortalClient organisations={[]} unavailable={[{ id: "o1", name: "Acme", status: "closed" }]} />);
    expect(screen.getByRole("heading", { name: "This school has been cancelled" })).toBeTruthy();
    expect(document.body.textContent).not.toContain("not linked");
    expect(document.body.textContent).not.toContain("No school access");
  });

  it("keeps the plain 'not linked' copy when no school is cancelled", () => {
    render(<OrganisationPortalClient organisations={[]} />);
    expect(screen.getByText("No school access yet")).toBeTruthy();
  });

  it("shows each member's 90-day record, today's lessons as 'Rest of today', and a cancelled second school", () => {
    render(
      <OrganisationPortalClient
        organisations={[
          opsOrganisation({
            upcoming_today: [{ id: "b1", instructor_name: "Sam Driver", learner_name: "Lee", starts_at: "2026-10-20T15:00:00.000Z", status: "confirmed" }],
          }),
        ]}
        unavailable={[{ id: "o2", name: "Beta School", status: "closed" }]}
      />
    );
    expect(screen.getByText("2 late cancellations · 1 sick day")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Rest of today" })).toBeTruthy();
    expect(screen.queryByText("Next 24 hours")).toBeNull();
    expect(screen.getByRole("status").textContent).toContain("Beta School has been cancelled");
  });

  it("shows when each member's diary was updated and a WhatsApp pill for a linked member (ADR-071)", () => {
    render(<OrganisationPortalClient organisations={[opsOrganisation()]} />);
    expect(screen.getAllByText("Diary updated").length).toBe(opsOrganisation().members.length);
    expect(screen.getByTitle("Keeps their Newdryve diary from WhatsApp").textContent).toBe("WhatsApp");
  });

  it("says the revenue figure counts completed lessons only (QA #43)", () => {
    render(<OrganisationPortalClient organisations={[opsOrganisation()]} />);
    expect(document.body.textContent).toMatch(/Completed lessons/);
  });
});

describe("payouts empty state (#876)", () => {
  const cases = [
    ["no_instructors", "No instructors yet"],
    ["no_payout_accounts", "No payout accounts connected"],
    ["none_recent", "No payouts in the last 60 days"],
  ] as const;

  for (const [reason, title] of cases) {
    it(`says why there are no payouts: ${reason}`, () => {
      render(<OrganisationPortalClient organisations={[opsOrganisation({ payouts: [], payouts_empty_reason: reason, payouts_window_days: 60 })]} />);
      const section = screen.getByRole("region", { name: "Payouts" });
      expect(section.textContent).toContain(title);
      expect(document.body.textContent).not.toContain(reason);
    });
  }

  it("keeps the section hidden when the API does not say why (before the release)", () => {
    render(<OrganisationPortalClient organisations={[opsOrganisation({ payouts: [] })]} />);
    expect(screen.queryByRole("heading", { name: "Payouts" })).toBeNull();
  });

  it("lists payouts, not an empty state, when there are some", () => {
    render(
      <OrganisationPortalClient
        organisations={[
          opsOrganisation({
            payouts: [{ amount_pence: 4500, status: "paid", arrival_date: "2026-12-01", created_at: "2026-11-30T10:00:00.000Z" }],
            payouts_empty_reason: null,
          }),
        ]}
      />
    );
    expect(screen.getByRole("heading", { name: "Payouts" })).toBeTruthy();
    expect(screen.queryByText(/No payout accounts connected|No instructors yet/)).toBeNull();
  });
});

describe("payoutsEmptyReason across schools", () => {
  it("takes the furthest-along school's reason, and null once any school has payouts", async () => {
    const { payoutsEmptyReason } = await import("@/lib/organisations/payouts");
    expect(payoutsEmptyReason([
      opsOrganisation({ payouts: [], payouts_empty_reason: "no_instructors" }),
      opsOrganisation({ payouts: [], payouts_empty_reason: "no_payout_accounts" }),
    ])).toBe("no_payout_accounts");
    expect(payoutsEmptyReason([
      opsOrganisation({ payouts: [], payouts_empty_reason: "none_recent" }),
      opsOrganisation({ payouts: [], payouts_empty_reason: "no_instructors" }),
    ])).toBe("none_recent");
    expect(payoutsEmptyReason([opsOrganisation({ payouts: [], payouts_empty_reason: null })])).toBeNull();
    expect(payoutsEmptyReason([
      opsOrganisation({ payouts: [], payouts_empty_reason: "no_payout_accounts" }),
      opsOrganisation({ payouts: [{ amount_pence: 1, status: "paid", arrival_date: null, created_at: "2026-12-01T00:00:00Z" }], payouts_empty_reason: null }),
    ])).toBeNull();
  });
});
