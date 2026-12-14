import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const requestHeaders = vi.hoisted(() => ({ current: new Headers() }));
vi.mock("next/headers", () => ({ headers: async () => requestHeaders.current }));
vi.mock("@/components/instructor/fonts", () => ({ themeFontVariables: "" }));

import ConnectReturnPage from "@/app/connect/return/page";
import { appSchemeFor, payoutReturnAppLink, requestHost } from "@/lib/app-link";
import { appVariantFor } from "@/apps/marketing/src/lib/app-links";

afterEach(cleanup);

async function show(headers: Record<string, string>) {
  requestHeaders.current = new Headers(headers);
  render(await ConnectReturnPage());
}

describe("the page Stripe returns an instructor to after payout setup (Newdryve #936)", () => {
  it("offers a way back to the app the instructor started in", async () => {
    // The landing router calls Next on its own address and passes the public one on.
    await show({ host: "127.0.0.1:4301", "x-forwarded-host": "newdryve.com" });
    const open = screen.getByRole("link", { name: "Open the Newdryve app" });
    expect(open.getAttribute("href")).toBe("newdryve://connect/return");
    // The website is still one tap away for someone who finished on a computer.
    expect(screen.getByRole("link", { name: "Go to the Newdryve website" }).getAttribute("href")).toBe("/");
    expect(screen.getByText(/If the app does not open, switch back to it yourself\./)).toBeTruthy();
  });

  it("opens the staging build from any host that is not the live site", async () => {
    await show({ host: "staging.newdryve.com" });
    expect(screen.getByRole("link", { name: "Open the Newdryve app" }).getAttribute("href")).toBe(
      "newdryve-staging://connect/return",
    );
  });

  it("does not say Stripe accepted the details", async () => {
    await show({ host: "newdryve.com" });
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("setup submitted");
    expect(document.body.textContent).toMatch(/after Stripe confirms your account/);
    expect(document.body.textContent).not.toMatch(/verified|approved|payouts are (on|ready)/i);
  });
});

describe("which app a link on this site opens", () => {
  it("is the live app only on the live site", () => {
    for (const host of ["newdryve.com", "www.newdryve.com", "NEWDRYVE.com", "newdryve.com:443", "newdryve.com."]) {
      expect(appSchemeFor(host), host).toBe("newdryve");
    }
    for (const host of ["staging.newdryve.com", "newdryve.com.evil.test", "evilnewdryve.com", "localhost:3000", "", null, undefined]) {
      expect(appSchemeFor(host), String(host)).toBe("newdryve-staging");
    }
  });

  it("agrees with the invite and claim pages on which build a host opens", () => {
    // Those pages are served by the marketing app and have their own copy of the rule.
    for (const host of ["newdryve.com", "www.newdryve.com", "NEWDRYVE.com", "newdryve.com:443", "staging.newdryve.com", "localhost:3000", "newdryve.com.evil.test", "", null]) {
      expect(appSchemeFor(host), String(host)).toBe(appVariantFor(host).scheme);
    }
  });

  it("reads the host the visitor typed, not the router's internal one", () => {
    expect(requestHost(new Headers({ host: "127.0.0.1:4301", "x-forwarded-host": "newdryve.com" }))).toBe("newdryve.com");
    expect(requestHost(new Headers({ host: "127.0.0.1:4301", "x-forwarded-host": "newdryve.com, 10.0.0.1" }))).toBe("newdryve.com");
    expect(requestHost(new Headers({ host: "staging.newdryve.com" }))).toBe("staging.newdryve.com");
    expect(requestHost(new Headers())).toBeNull();
    expect(payoutReturnAppLink(null)).toBe("newdryve-staging://connect/return");
  });
});
