import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { opsOrganisation } from "../fixtures";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));

const { default: OrganisationDetailClient } = await import("@/components/ops/OrganisationDetailClient");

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

function adminForm() {
  return {
    email: screen.getByLabelText("Admin email") as HTMLInputElement,
    password: screen.getByLabelText("Temporary password") as HTMLInputElement,
    submit: screen.getByRole("button", { name: "Create admin login" }),
  };
}

beforeEach(() => {
  refresh.mockReset();
  vi.unstubAllGlobals();
});

describe("ops organisation admin login", () => {
  it("adds the school to an existing login with no password, then re-reads the page", async () => {
    const calls = stubFetch(() => ({ status: 201, body: { ok: true, existing_login: true } }));
    render(<OrganisationDetailClient organisation={opsOrganisation()} />);
    expect(screen.getByText(/No one can sign in to this organisation yet/)).toBeTruthy();

    const form = adminForm();
    expect(form.password.required).toBe(false);
    fireEvent.change(form.email, { target: { value: "ana@other-school.test" } });
    fireEvent.click(form.submit);

    await waitFor(() => expect(screen.getByText(/already had a login, so it can now run .* too\. They sign in with their current password\./)).toBeTruthy());
    expect(calls[0]).toEqual({
      url: "/ops/api/organisations/11111111-2222-4333-8444-555555555555/admins",
      method: "POST",
      body: { email: "ana@other-school.test", display_name: null },
    });
    // The banner is server-rendered from admin_count: refreshing re-reads it.
    expect(refresh).toHaveBeenCalled();
  });

  it("asks for a password when the email is a new login", async () => {
    stubFetch(() => ({
      status: 422,
      body: { error: "Set a password for the new login", code: "password_required" },
    }));
    render(<OrganisationDetailClient organisation={opsOrganisation()} />);
    const form = adminForm();
    fireEvent.change(form.email, { target: { value: "new@acme.test" } });
    fireEvent.click(form.submit);
    await waitFor(() => expect(screen.getByText("That email has no login yet. Set a temporary password to create one.")).toBeTruthy());
    expect(refresh).not.toHaveBeenCalled();
  });

  it("says to add an instructor to the school first when they aren't in it", async () => {
    stubFetch(() => ({
      status: 409,
      body: { error: "That email is an instructor who is not in this school. Add them to the school first.", code: "instructor_not_in_school" },
    }));
    render(<OrganisationDetailClient organisation={opsOrganisation()} />);
    const form = adminForm();
    fireEvent.change(form.email, { target: { value: "teacher@elsewhere.test" } });
    fireEvent.click(form.submit);
    await waitFor(() => expect(screen.getByText("That email belongs to an instructor who isn't in this school. Add them to the school first, then make them an admin.")).toBeTruthy());
    expect(refresh).not.toHaveBeenCalled();
  });

  it("sends the password for a new login and refreshes", async () => {
    const calls = stubFetch(() => ({ status: 201, body: { ok: true, existing_login: false } }));
    render(<OrganisationDetailClient organisation={opsOrganisation()} />);
    const form = adminForm();
    fireEvent.change(form.email, { target: { value: "new@acme.test" } });
    fireEvent.change(form.password, { target: { value: "longenough1" } });
    fireEvent.click(form.submit);
    await waitFor(() => expect(screen.getByText("Admin login created.")).toBeTruthy());
    expect(calls[0]!.body).toEqual({ email: "new@acme.test", display_name: null, password: "longenough1" });
    expect(refresh).toHaveBeenCalled();
  });
});

describe("ops organisation status and details", () => {
  it("cannot pause a school, and cancels it after confirming that every seat ends", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    const calls = stubFetch(() => ({ status: 200, body: { organisation: { status: "closed" } } }));
    render(<OrganisationDetailClient organisation={opsOrganisation()} />);
    expect(screen.queryByRole("button", { name: "Reactivate" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Pause/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Cancel school" }));
    await waitFor(() => expect(screen.getByText("Acme Driving is cancelled. Its seats have ended.")).toBeTruthy());
    expect(confirm.mock.calls[0]![0]).toContain("Every instructor's seat ends now");
    expect(confirm.mock.calls[0]![0]).not.toMatch(/paused/i);
    expect(calls[0]).toMatchObject({ method: "PATCH", url: "/ops/api/organisations/11111111-2222-4333-8444-555555555555", body: { status: "closed" } });
    expect(refresh).toHaveBeenCalled();
  });

  it("does nothing when the change is not confirmed", () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    const calls = stubFetch(() => ({ status: 200, body: {} }));
    render(<OrganisationDetailClient organisation={opsOrganisation()} />);
    fireEvent.click(screen.getByRole("button", { name: "Cancel school" }));
    expect(calls).toHaveLength(0);
  });

  it("offers reactivation for a cancelled school", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const calls = stubFetch(() => ({ status: 200, body: {} }));
    render(<OrganisationDetailClient organisation={opsOrganisation({ status: "closed" })} />);
    expect(screen.getByText("Cancelled")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Cancel school" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Reactivate" }));
    await waitFor(() => expect(calls[0]?.body).toEqual({ status: "active" }));
  });

  it("saves name, legal name and contacts, blank fields as null", async () => {
    const calls = stubFetch(() => ({ status: 200, body: {} }));
    render(<OrganisationDetailClient organisation={opsOrganisation()} />);
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "  Acme Driving School " } });
    fireEvent.change(screen.getByLabelText("Legal name"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Contact phone"), { target: { value: "07700 900000" } });
    fireEvent.click(screen.getByRole("button", { name: "Save details" }));
    await waitFor(() => expect(screen.getByText("Details saved.")).toBeTruthy());
    expect(calls[0]!.body).toEqual({
      name: "Acme Driving School",
      legal_name: null,
      contact_name: "Ana",
      contact_email: "ana@acme.test",
      contact_phone: "07700 900000",
    });
  });

  it("refuses a malformed contact email before the round trip", () => {
    const calls = stubFetch(() => ({ status: 200, body: {} }));
    render(<OrganisationDetailClient organisation={opsOrganisation()} />);
    fireEvent.change(screen.getByLabelText("Contact email"), { target: { value: "ana@" } });
    fireEvent.submit(screen.getByRole("form", { name: "School details" }));
    expect(screen.getByText("The contact email doesn't look right.")).toBeTruthy();
    expect(calls).toHaveLength(0);
  });

  it("records the seat subscription status for a per-seat school and warns when the API drops it", async () => {
    const calls = stubFetch(() => ({ status: 200, body: { organisation: { subscription_status: null } } }));
    render(
      <OrganisationDetailClient
        organisation={opsOrganisation({ billing_mode: "per_seat", seats_purchased: 5, seat_price_pence: 2000 })}
      />
    );
    fireEvent.change(screen.getByLabelText(/^Seat subscription/), { target: { value: "active" } });
    fireEvent.click(screen.getByRole("button", { name: "Save billing terms" }));
    await waitFor(() => expect(screen.getByText(/did not record the seat subscription status/)).toBeTruthy());
    expect(calls[0]!.body).toMatchObject({ billing_mode: "per_seat", subscription_status: "active" });
  });
});

describe("ops organisation copy and member counts", () => {
  it("shows each member's 90-day record and the ADR-042 listing copy", () => {
    render(<OrganisationDetailClient organisation={opsOrganisation()} />);
    expect(screen.getByText("2 late cancellations · 1 sick day")).toBeTruthy();
    expect(document.body.textContent).not.toContain("never named");
    // The listing's explanation is behind its info button.
    fireEvent.click(screen.getByRole("button", { name: "More about the listing" }));
    expect(screen.getByRole("dialog").textContent).toContain("appear as cards a learner can pick");
    expect(document.body.textContent).not.toContain("never named");
  });
});

describe("ops revokes a school admin login", () => {
  const ORG_ID = "11111111-2222-4333-8444-555555555555";
  const admins = [
    { id: "aaaaaaaa-0000-4000-8000-000000000001", email: "owner@acme.test", display_name: "Owner", status: "active" as const, created_at: "2026-09-01T10:00:00Z", revoked_at: null },
    { id: "aaaaaaaa-0000-4000-8000-000000000002", email: "gone@acme.test", display_name: null, status: "revoked" as const, created_at: "2026-08-01T10:00:00Z", revoked_at: "2026-10-20T10:00:00Z" },
  ];

  it("shows each login, a revoked one as revoked with no button", () => {
    render(<OrganisationDetailClient organisation={opsOrganisation()} admins={admins} />);
    const list = screen.getByRole("list", { name: "Admin logins" });
    expect(list.textContent).toContain("owner@acme.test");
    expect(list.textContent).toContain("Revoked 20 October 2026");
    expect(screen.getByRole("button", { name: "Revoke access for owner@acme.test" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Revoke access for gone@acme.test" })).toBeNull();
  });

  it("revokes after confirming, then re-reads the page", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    const calls = stubFetch(() => ({ status: 200, body: { revoked: true, already_revoked: false } }));
    render(<OrganisationDetailClient organisation={opsOrganisation()} admins={admins} />);
    fireEvent.click(screen.getByRole("button", { name: "Revoke access for owner@acme.test" }));
    await waitFor(() => expect(screen.getByText("owner@acme.test can no longer sign in to Acme Driving.")).toBeTruthy());
    expect(confirm.mock.calls[0]![0]).toContain("Revoke owner@acme.test's access to Acme Driving?");
    expect(calls).toEqual([{ url: `/ops/api/organisations/${ORG_ID}/admins/${admins[0]!.id}`, method: "DELETE", body: null }]);
    expect(refresh).toHaveBeenCalled();
  });

  it("does nothing when not confirmed", () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    const calls = stubFetch(() => ({ status: 200, body: {} }));
    render(<OrganisationDetailClient organisation={opsOrganisation()} admins={admins} />);
    fireEvent.click(screen.getByRole("button", { name: "Revoke access for owner@acme.test" }));
    expect(calls).toHaveLength(0);
  });

  it("shows the API's refusal and leaves the page as it was", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    stubFetch(() => ({ status: 404, body: { error: "That admin login is not linked to this organisation", code: "admin_not_found" } }));
    render(<OrganisationDetailClient organisation={opsOrganisation()} admins={admins} />);
    fireEvent.click(screen.getByRole("button", { name: "Revoke access for owner@acme.test" }));
    await waitFor(() => expect(screen.getByText("That admin login is not linked to this organisation")).toBeTruthy());
    expect(refresh).not.toHaveBeenCalled();
  });

  it("says when the list could not be loaded", () => {
    render(<OrganisationDetailClient organisation={opsOrganisation()} admins={null} />);
    expect(screen.getByText(/list of admin logins couldn.t be loaded/)).toBeTruthy();
  });
});

describe("ops Diary on WhatsApp switch (ADR-070)", () => {
  it("turns it on with one PATCH and says so", async () => {
    const calls = stubFetch(() => ({ status: 200, body: { organisation: { assistant_enabled: true } } }));
    render(<OrganisationDetailClient organisation={opsOrganisation({ assistant_enabled: false })} />);
    const section = screen.getByRole("region", { name: "Diary on WhatsApp" });
    expect(section.textContent).toMatch(/Off/);
    fireEvent.click(screen.getByRole("button", { name: "Turn on" }));
    await waitFor(() => expect(screen.getByText(/Diary on WhatsApp is on for/)).toBeTruthy());
    expect(calls).toEqual([
      { url: "/ops/api/organisations/11111111-2222-4333-8444-555555555555", method: "PATCH", body: { assistant_enabled: true } },
    ]);
    expect(refresh).toHaveBeenCalled();
  });

  it("shows no switch when the API predates it", () => {
    render(<OrganisationDetailClient organisation={opsOrganisation({ assistant_enabled: null })} />);
    expect(screen.getByText("Not available from this API yet.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Turn on" })).toBeNull();
  });
});
