import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));

import PassRateSettings, { passRateText } from "@/components/organisations/PassRateSettings";
import type { PublicPassRate } from "@/lib/organisations/types";

const ORG = "11111111-2222-4333-8444-555555555555";
const OTHER = "22222222-3333-4444-8555-666666666666";
const RATE = { tests: 55, passes: 34, pass_rate: 62, window_months: 12, since: "2025-12-09" };

function setting(over: Partial<PublicPassRate> = {}): PublicPassRate {
  return { show_pass_rate: false, rate: RATE, shown: null, min_results: 10, window_months: 12, ...over };
}

type Call = { url: string; method: string; body: Record<string, unknown> | null };
function stubFetch(respond: () => { status: number; body: unknown }) {
  const calls: Call[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url, method: init?.method ?? "GET", body: init?.body ? JSON.parse(String(init.body)) : null });
      const { status, body } = respond();
      return new Response(JSON.stringify(body), { status });
    })
  );
  return calls;
}

afterEach(() => {
  vi.unstubAllGlobals();
  refresh.mockReset();
});

describe("Show our pass rate (#902)", () => {
  it("words a rate", () => {
    expect(passRateText(RATE)).toBe("62% · 34 passes from 55 tests since 9 December 2025");
    expect(passRateText({ ...RATE, passes: 1, tests: 10 })).toBe("62% · 1 pass from 10 tests since 9 December 2025");
  });

  it("previews the rate the listing would show while switched off, and switches it on for the school", async () => {
    const calls = stubFetch(() => ({ status: 200, body: { organisation_id: ORG, show_pass_rate: true } }));
    render(<PassRateSettings organisations={[{ id: ORG, name: "Acme", public_pass_rate: setting() }]} />);
    const toggle = screen.getByRole("switch", { name: "Show our pass rate" });
    expect(toggle.getAttribute("aria-checked")).toBe("false");
    expect(screen.getByText(/Your listing would show:/).parentElement!.textContent).toContain("62% · 34 passes from 55 tests");

    fireEvent.click(toggle);
    await waitFor(() => expect(toggle.getAttribute("aria-checked")).toBe("true"));
    expect(calls).toEqual([
      { url: "/organisations/api/test-results/public", method: "PUT", body: { show_pass_rate: true, organisation_id: ORG } },
    ]);
    expect(screen.getByText(/Your listing shows:/)).toBeTruthy();
    expect(refresh).toHaveBeenCalled();
  });

  it("switches it off", async () => {
    const calls = stubFetch(() => ({ status: 200, body: { organisation_id: ORG, show_pass_rate: false } }));
    render(<PassRateSettings organisations={[{ id: ORG, name: "Acme", public_pass_rate: setting({ show_pass_rate: true, shown: RATE }) }]} />);
    const toggle = screen.getByRole("switch", { name: "Show our pass rate" });
    expect(toggle.getAttribute("aria-checked")).toBe("true");
    fireEvent.click(toggle);
    await waitFor(() => expect(toggle.getAttribute("aria-checked")).toBe("false"));
    expect(calls[0]!.body).toEqual({ show_pass_rate: false, organisation_id: ORG });
  });

  it("says no rate shows until the school has enough results", () => {
    render(<PassRateSettings organisations={[{ id: ORG, name: "Acme", public_pass_rate: setting({ show_pass_rate: true, rate: null }) }]} />);
    expect(screen.getByText(/once your school has 10 test results in the last 12 months/)).toBeTruthy();
    expect(screen.queryByText(/Your listing shows:/)).toBeNull();
  });

  it("keeps the switch where it was and says why when the API refuses", async () => {
    stubFetch(() => ({ status: 403, body: { error: "Only a school's admins can change this." } }));
    render(<PassRateSettings organisations={[{ id: ORG, name: "Acme", public_pass_rate: setting() }]} />);
    const toggle = screen.getByRole("switch", { name: "Show our pass rate" });
    fireEvent.click(toggle);
    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("Only a school's admins can change this."));
    expect(toggle.getAttribute("aria-checked")).toBe("false");
    expect(refresh).not.toHaveBeenCalled();
  });

  it("gives each school its own switch, and none to a school from an API without the field", () => {
    render(
      <PassRateSettings
        organisations={[
          { id: ORG, name: "Acme", public_pass_rate: setting() },
          { id: OTHER, name: "Beta" },
        ]}
      />
    );
    expect(screen.getByRole("switch", { name: "Show our pass rate (Acme)" })).toBeTruthy();
    expect(screen.queryByRole("switch", { name: /Beta/ })).toBeNull();
  });

  it("renders nothing before the API sends public_pass_rate", () => {
    const { container } = render(<PassRateSettings organisations={[{ id: ORG, name: "Acme" }]} />);
    expect(container.innerHTML).toBe("");
  });
});
