import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);
const { liveAddressFor } = require("../../scripts/live-address.cjs") as {
  liveAddressFor: (req: { method: string; url: string; headers: { host?: string } }) => string | null;
};

const ask = (url: string, host = "www.newdryve.com", method = "GET") => liveAddressFor({ method, url, headers: { host } });

describe("one address for the site", () => {
  it("sends a www page to the same page on newdryve.com, query included", () => {
    expect(ask("/")).toBe("https://newdryve.com/");
    expect(ask("/driving-lessons/norwich?utm_source=x")).toBe("https://newdryve.com/driving-lessons/norwich?utm_source=x");
    expect(ask("/faq", "WWW.newdryve.com:443", "HEAD")).toBe("https://newdryve.com/faq");
  });

  it("never redirects newdryve.com itself, staging or health checks", () => {
    for (const host of ["newdryve.com", "staging.newdryve.com", "127.0.0.1:3000", "healthcheck.railway.app"]) {
      expect(ask("/", host)).toBeNull();
    }
    expect(liveAddressFor({ method: "GET", url: "/", headers: {} })).toBeNull();
  });

  it("leaves form posts, the API and the app-link files on www", () => {
    expect(ask("/api/waitlist", undefined, "POST")).toBeNull();
    expect(ask("/api/waitlist")).toBeNull();
    expect(ask("/.well-known/apple-app-site-association")).toBeNull();
    expect(ask("/.well-known/assetlinks.json")).toBeNull();
  });

  it("cannot be used to send someone to another site", () => {
    expect(new URL(ask("//evil.com/x")!).host).toBe("newdryve.com");
    expect(new URL(ask("http://evil.com/x")!).host).toBe("newdryve.com");
  });
});
