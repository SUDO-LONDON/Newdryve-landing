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
    expect(document.body.textContent).not.toContain("No organisation access");
  });

  it("keeps the plain 'not linked' copy when no school is cancelled", () => {
    render(<OrganisationPortalClient organisations={[]} />);
    expect(screen.getByText("No organisation access yet")).toBeTruthy();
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

  it("shows a Diary updated column and a WhatsApp pill for a linked member (ADR-071)", () => {
    render(<OrganisationPortalClient organisations={[opsOrganisation()]} />);
    expect(screen.getByRole("columnheader", { name: "Diary updated" })).toBeTruthy();
    expect(screen.getByTitle("Keeps their Newdryve diary from WhatsApp").textContent).toBe("WhatsApp");
  });

  it("says the revenue figure counts completed lessons only (QA #43)", () => {
    render(<OrganisationPortalClient organisations={[opsOrganisation()]} />);
    expect(document.body.textContent).toMatch(/Completed lessons/);
  });
});
