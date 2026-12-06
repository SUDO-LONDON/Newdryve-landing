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
  playStoreUrlForInvite,
  requestHostname,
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
  const pages = ["claim/[token].astro", "i/[code].astro", "track/[token].astro"].map((file) => readFileSync(path.join(marketing, "src/pages", file), "utf8"));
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
});
