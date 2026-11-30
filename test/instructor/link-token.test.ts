import { describe, expect, it } from "vitest";
import { adoptLinkToken, fragmentLink, tokenFromHash, tokenFromSearch } from "@/lib/instructor/link-token";
import { isSetupPagePath } from "@/lib/instructor/setup-page";

const TOKEN = "t".repeat(43);

function fakeWindow(url: string) {
  const parsed = new URL(url);
  const calls: string[] = [];
  return {
    calls,
    win: {
      location: { hash: parsed.hash, search: parsed.search, pathname: parsed.pathname } as Location,
      history: { state: null, replaceState: (_s: unknown, _t: string, next: string) => void calls.push(next) } as unknown as History,
    },
  };
}

describe("onboarding link tokens (#657)", () => {
  it("reads a token from the fragment and leaves the address alone", () => {
    const { win, calls } = fakeWindow(`https://newdryve.com/instructor/start#token=${TOKEN}`);
    expect(adoptLinkToken(win)).toBe(TOKEN);
    expect(calls).toEqual([]);
  });

  it("moves a legacy ?token= into the fragment, keeping other parameters", () => {
    const { win, calls } = fakeWindow(`https://newdryve.com/instructors/activate?token=${TOKEN}&utm=x`);
    expect(adoptLinkToken(win)).toBe(TOKEN);
    expect(calls).toEqual([`/instructors/activate?utm=x#token=${TOKEN}`]);
  });

  it("ignores a missing or implausible token", () => {
    expect(adoptLinkToken(fakeWindow("https://newdryve.com/instructor/start").win)).toBe("");
    expect(tokenFromHash("#token=short")).toBe("");
    expect(tokenFromSearch(`?token=${"x".repeat(201)}`)).toBe("");
  });

  it("builds same-site fragment links the setup page can return to", () => {
    const link = fragmentLink("/instructor/start", TOKEN);
    expect(link).toBe(`/instructor/start#token=${TOKEN}`);
    expect(isSetupPagePath(link)).toBe(true);
    expect(isSetupPagePath(`/instructor/start?token=${TOKEN}`)).toBe(true);
    expect(isSetupPagePath("https://evil.example/instructor/start#token=x")).toBe(false);
  });
});
