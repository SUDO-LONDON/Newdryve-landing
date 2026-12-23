import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  ANDROID_PACKAGE,
  APP_LINK_PATHS,
  apiOrigin,
  appleAppSiteAssociation,
  appVariantFor,
  assetLinks,
  formatInviteCode,
  linkPageHeaders,
  normalizeClaimToken,
  normalizeInviteCode,
  normalizeSchoolId,
  playStoreUrlForInvite,
  requestHostname,
  schoolStoreUrls,
  storeFor,
  trackerApiOrigin,
  wellKnownResponse,
} from "@/apps/marketing/src/lib/app-links";

const marketing = path.join(__dirname, "../../apps/marketing");
const TOKEN = "AbCdEfGhIjKlMnOpQrStUvWxYz0123456789_-abcde";

describe("/.well-known files", () => {
  it("apple-app-site-association names the live app and only the invite and claim paths", () => {
    expect(appleAppSiteAssociation()).toEqual({
      applinks: {
        details: [{ appIDs: ["G2JDSCUTCR.com.newdryve.app"], components: [{ "/": "/i/*" }, { "/": "/claim/*" }] }],
      },
    });
    expect(APP_LINK_PATHS).not.toContain("/track/*");
  });

  it("assetlinks.json names the live package and a well-formed SHA-256 fingerprint", () => {
    const [entry] = assetLinks();
    expect(entry.relation).toEqual(["delegate_permission/common.handle_all_urls"]);
    expect(entry.target.namespace).toBe("android_app");
    expect(entry.target.package_name).toBe(ANDROID_PACKAGE);
    expect(entry.target.package_name).toBe("com.newdryve.app");
    expect(entry.target.sha256_cert_fingerprints.length).toBeGreaterThan(0);
    for (const fp of entry.target.sha256_cert_fingerprints) expect(fp).toMatch(/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/);
  });

  it("is served as JSON with a 200 and no redirect", async () => {
    const response = wellKnownResponse(appleAppSiteAssociation());
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/json");
    expect(response.headers.get("location")).toBeNull();
    expect(JSON.parse(await response.text())).toEqual(appleAppSiteAssociation());
  });

  it("are routes, not files the static server would skip", () => {
    expect(readdirSync(path.join(marketing, "src/pages/.well-known")).sort()).toEqual([
      "apple-app-site-association.ts",
      "assetlinks.json.ts",
    ]);
  });
});

describe("which app a link opens", () => {
  it("is the live app on newdryve.com and www.newdryve.com", () => {
    for (const host of ["newdryve.com", "www.newdryve.com", "NEWDRYVE.COM", "newdryve.com:443", "newdryve.com."]) {
      expect(appVariantFor(host)).toMatchObject({ scheme: "newdryve", live: true });
    }
  });

  it("is the staging build on any other host", () => {
    for (const host of ["staging.newdryve.com", "newdryve-landing-staging.up.railway.app", "localhost", "", null, "newdryve.com.evil.test"]) {
      expect(appVariantFor(host)).toMatchObject({ scheme: "newdryve-staging", live: false });
    }
  });

  it("reads the host the router forwarded, then Host, then the URL", () => {
    expect(requestHostname(new Request("http://127.0.0.1/", { headers: { "x-forwarded-host": "newdryve.com", host: "127.0.0.1" } }), "x")).toBe("newdryve.com");
    expect(requestHostname(new Request("http://127.0.0.1/", { headers: { host: "www.newdryve.com" } }), "x")).toBe("www.newdryve.com");
    expect(requestHostname(new Request("http://127.0.0.1/"), "fallback")).toBe("fallback");
  });
});

describe("invite codes", () => {
  it("normalise like the app and the API: Crockford base32, separators dropped, I/L/O read as 1/1/0", () => {
    expect(normalizeInviteCode("7k3qf-9xm2d")).toBe("7K3QF9XM2D");
    expect(normalizeInviteCode(" 7K3QF 9XM2D ")).toBe("7K3QF9XM2D");
    expect(normalizeInviteCode("IL0OO-AAAAA")).toBe("1100" + "0AAAAA");
    expect(formatInviteCode("7k3qf9xm2d")).toBe("7K3QF-9XM2D");
  });

  it("refuse anything that cannot be a code", () => {
    for (const bad of ["", "short", "7K3QF-9XM2DX", "7K3QF-9XM2U", "<script>", undefined, 42]) {
      expect(normalizeInviteCode(bad)).toBeNull();
      expect(formatInviteCode(bad)).toBeNull();
    }
  });

  it("ride through a Play install as the referrer the app reads", () => {
    const url = new URL(playStoreUrlForInvite("7K3QF9XM2D"));
    expect(url.origin + url.pathname).toBe("https://play.google.com/store/apps/details");
    expect(url.searchParams.get("id")).toBe("com.newdryve.app");
    expect(url.searchParams.get("referrer")).toBe("newdryve_invite=7K3QF9XM2D");
  });
});

describe("a school's link", () => {
  const ID = "909cf12e-6223-40b8-bbc5-1a1ef5f37f2e";
  it("accepts an organisation id only", () => {
    expect(normalizeSchoolId(ID.toUpperCase())).toBe(ID);
    for (const bad of ["", "x", `${ID}/x`, "7K3QF9XM2D", undefined]) expect(normalizeSchoolId(bad)).toBeNull();
  });

  it("carries the school and the advert to Google Play, and the campaign to the App Store", () => {
    const urls = schoolStoreUrls(ID, new URLSearchParams("utm_source=chilled-site&utm_campaign=xmas offer&evil=1"));
    expect(new URL(urls.android).searchParams.get("referrer")).toBe(`newdryve_school=${ID}&utm_source=chilled-site&utm_campaign=xmas+offer`);
    expect(urls.ios).toBe("https://apps.apple.com/gb/app/newdryve/id6795593802?ct=xmas-offer&mt=8");
  });

  it("sends a phone to its store, and shows the page on a computer and inside social apps", () => {
    expect(storeFor("Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) Safari/604.1")).toBe("ios");
    expect(storeFor("Mozilla/5.0 (Linux; Android 16; Pixel 9) Chrome/140")).toBe("android");
    expect(storeFor("Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) Instagram 400.0")).toBeNull();
    expect(storeFor("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605")).toBeNull();
  });
});

describe("claim tokens", () => {
  it("accept 32 to 64 URL-safe characters only", () => {
    expect(normalizeClaimToken(TOKEN)).toBe(TOKEN);
    expect(normalizeClaimToken("a".repeat(32))).toBe("a".repeat(32));
    for (const bad of ["a".repeat(31), "a".repeat(65), `${TOKEN.slice(0, 40)}/x`, `${TOKEN} `, "%2F".repeat(12), undefined]) {
      expect(normalizeClaimToken(bad)).toBeNull();
    }
  });
});

describe("page headers", () => {
  it("keep #717's policy for the download pages: no connections at all", () => {
    expect(linkPageHeaders("'none'")).toEqual({
      "Content-Security-Policy":
        "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex, nofollow",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    });
  });

  it("let the tracker talk to its API only", () => {
    expect(linkPageHeaders("https://api.newdryve.com")["Content-Security-Policy"]).toBe(
      "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' https: data:; connect-src https://api.newdryve.com; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    );
  });

  it("the tracker's API is NEWDRYVE_API_ORIGIN when it is an https origin, else the live API", () => {
    expect(trackerApiOrigin({ NEWDRYVE_API_ORIGIN: "https://api-staging.newdryve.com/" })).toBe("https://api-staging.newdryve.com");
    expect(trackerApiOrigin({ NEWDRYVE_API_ORIGIN: "http://api.test" })).toBe("https://api.newdryve.com");
    expect(trackerApiOrigin({ NEWDRYVE_API_ORIGIN: "https://u:p@api.test" })).toBe("https://api.newdryve.com");
    expect(trackerApiOrigin({})).toBe("https://api.newdryve.com");
    expect(apiOrigin("https://api.test/v1?x")).toBe("https://api.test");
  });
});

describe("the link pages", () => {
  const pages = ["claim/[token].astro", "i/[code].astro", "i/school/[id].astro", "track/[token].astro"].map((file) => readFileSync(path.join(marketing, "src/pages", file), "utf8"));
  const shell = readFileSync(path.join(marketing, "src/components/LinkPage.astro"), "utf8");

  it("render on the server, so each answer carries its own headers", () => {
    for (const page of pages) {
      expect(page).toContain("export const prerender = false;");
      expect(page).toMatch(/Astro\.response\.headers\.set/);
    }
  });

  it("carry nothing the policy would block: no inline style, inline script or third-party font", () => {
    for (const source of [...pages, shell]) {
      expect(source).not.toMatch(/<style/);
      expect(source).not.toMatch(/<script(?![^>]*\bsrc=)/);
      expect(source).not.toMatch(/fonts\.googleapis|fonts\.gstatic/);
    }
    const css = readFileSync(path.join(marketing, "public/links/track.css"), "utf8");
    for (const url of css.match(/url\("[^"]+"\)/g) ?? []) expect(url).toMatch(/^url\("\/links\/fonts\//);
  });
});

describe("the tracker script, as ported", () => {
  // A classic browser script that also exports under CommonJS. apps/marketing
  // is "type": "module", so it is evaluated with a module object, not required.
  const source = readFileSync(path.join(marketing, "public/links/track.js"), "utf8");
  const mod = { exports: {} as Record<string, (...args: unknown[]) => unknown> };
  new Function("module", "self", source)(mod, undefined);
  const track = mod.exports;

  it("reads its token from /track/<token> only", () => {
    expect(track.tokenFromPath(`/track/${TOKEN}`)).toBe(TOKEN);
    expect(track.tokenFromPath(`/track/${TOKEN}/`)).toBe(TOKEN);
    expect(track.tokenFromPath(`/claim/${TOKEN}`)).toBeFalsy();
  });

  it("asks only an https API origin", () => {
    expect(track.apiBaseFrom("https://api-staging.newdryve.com")).toBe("https://api-staging.newdryve.com");
    expect(track.apiBaseFrom("javascript:alert(1)")).toBe("https://api.newdryve.com");
  });

  // Newdryve #781 §1a: hours the instructor recorded for the learner.
  type FakeNode = { tag: string; className: string; textContent: string; attrs: Record<string, string>; children: FakeNode[]; firstChild: FakeNode | null; appendChild(c: FakeNode): void; removeChild(c: FakeNode): void; setAttribute(k: string, v: string): void; addEventListener(): void };
  const fakeNode = (tag: string): FakeNode => {
    const el: FakeNode = {
      tag, className: "", textContent: "", attrs: {}, children: [], firstChild: null,
      appendChild(c) { el.children.push(c); el.firstChild = el.children[0] ?? null; },
      removeChild(c) { el.children = el.children.filter((x) => x !== c); el.firstChild = el.children[0] ?? null; },
      setAttribute(k, v) { el.attrs[k] = v; },
      addEventListener() {},
    };
    return el;
  };
  const fakeDoc = { createElement: fakeNode, createTextNode: (text: string) => Object.assign(fakeNode("#text"), { textContent: text }) };
  const textOf = (el: FakeNode): string => el.textContent + el.children.map(textOf).join(" ");
  const panels = (el: FakeNode): FakeNode[] => [...(el.tag === "section" ? [el] : []), ...el.children.flatMap(panels)];
  const NOW = Date.parse("2026-12-08T12:00:00Z");
  const page = (extra: Record<string, unknown> = {}) => ({
    student: { first_name: "Ann" }, instructor: { display_name: "Sam Carter", avatar_url: null, rating_avg: null, rating_count: null },
    upcoming: [], past: [], progress: { lessons_completed: 0, hours_completed: 0, skills: [], next_focus: null }, hours: null, ...extra,
  });
  const drawn = (data: Record<string, unknown>) => {
    const container = fakeNode("main");
    const model = track.viewModel(data, NOW) as Record<string, unknown>;
    track.renderReady(fakeDoc, container, model);
    return { model, container };
  };

  it("shows the learner's hours left, what is booked and what they bought", () => {
    const { model, container } = drawn(page({
      hours: { minutes_total: 720, minutes_used: 180, minutes_booked: 120, minutes_left: 420 },
      upcoming: [{ starts_at: "2026-12-09T10:00:00Z", ends_at: "2026-12-09T12:00:00Z", duration_minutes: 120 }],
    }));
    expect(model.hours).toEqual({ leftText: "7 hours", bookedText: "2 hours", detail: "Of 12 hours with Sam Carter. Lessons already booked are counted." });
    const hours = panels(container).find((p) => p.attrs["aria-labelledby"] === "hours-title")!;
    const text = textOf(hours);
    for (const words of ["Your hours", "Hours left", "7 hours", "Booked", "2 hours", "Of 12 hours with Sam Carter."]) expect(text).toContain(words);
  });

  it("says part hours the way the app does, and shows hours before the first lesson is booked", () => {
    const { model, container } = drawn(page({ hours: { minutes_total: 600, minutes_used: 330, minutes_booked: 0, minutes_left: 270 } }));
    expect(model.hours).toMatchObject({ leftText: "4½ hours", bookedText: "None" });
    expect(model.empty).toBe(true);
    const ids = panels(container).map((p) => p.attrs["aria-labelledby"]);
    expect(ids).toEqual(["hours-title", "empty-title"]);
    expect((track.viewModel(page({ hours: { minutes_total: 100, minutes_used: 0, minutes_booked: 0, minutes_left: 100 } }), NOW) as { hours: { leftText: string } }).hours.leftText).toBe("1 hr 40 min");
  });

  it("shows no hours panel when the instructor has recorded none, or the API is older", () => {
    for (const data of [page(), page({ hours: undefined }), page({ hours: { minutes_total: 0, minutes_left: 0 } }), page({ hours: "10" })]) {
      const { model, container } = drawn(data);
      expect(model.hours).toBeNull();
      expect(panels(container).map((p) => p.attrs["aria-labelledby"])).toEqual(["empty-title"]);
    }
  });

  it("never shows money, whatever the answer carries", () => {
    const { container } = drawn(page({ hours: { minutes_total: 600, minutes_used: 0, minutes_booked: 0, minutes_left: 600, price_pence: 35000 } }));
    expect(textOf(container)).not.toMatch(/£|35000|350|pence|price/i);
  });
});
