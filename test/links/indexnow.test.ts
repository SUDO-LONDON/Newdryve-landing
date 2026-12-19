import { mkdtempSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  INDEXNOW_KEY,
  indexNowBody,
  indexNowEnabled,
  submitToIndexNow,
} from "@/apps/marketing/src/lib/indexnow";

const require = createRequire(import.meta.url);
const deploy = require("../../scripts/indexnow.cjs") as {
  INDEXNOW_KEY: string;
  enabled: (env: Record<string, string | undefined>) => boolean;
  sitemapUrls: (dir: string) => string[];
  body: (urls: string[], env: Record<string, string | undefined>) => string;
  submit: (
    urls: string[],
    opts: { env: Record<string, string | undefined>; post: (url: string, body: string) => Promise<{ status: number }> }
  ) => Promise<boolean>;
};

const root = path.resolve(__dirname, "../..");

describe("IndexNow key", () => {
  it("is the same in the site, the deploy script and the served key file", () => {
    expect(INDEXNOW_KEY).toMatch(/^[a-f0-9]{32}$/);
    expect(deploy.INDEXNOW_KEY).toBe(INDEXNOW_KEY);
    const file = path.join(root, "apps/marketing/public", `${INDEXNOW_KEY}.txt`);
    expect(existsSync(file)).toBe(true);
    expect(readFileSync(file, "utf8").trim()).toBe(INDEXNOW_KEY);
  });
});

describe("site pings (availability page)", () => {
  it("are sent only from a production build on newdryve.com, unless disabled", () => {
    expect(indexNowEnabled({}, "https://newdryve.com", true)).toBe(true);
    expect(indexNowEnabled({}, "https://newdryve.com", false)).toBe(false);
    expect(indexNowEnabled({ INDEXNOW_DISABLED: "1" }, "https://newdryve.com", true)).toBe(false);
    expect(indexNowEnabled({}, "https://staging.newdryve.com", true)).toBe(false);
  });

  it("name the host, the key file and absolute URLs, once each", () => {
    const body = JSON.parse(indexNowBody(["/a", "/a", "/driving-lessons/norwich/availability"], "https://newdryve.com"));
    expect(body).toEqual({
      host: "newdryve.com",
      key: INDEXNOW_KEY,
      keyLocation: `https://newdryve.com/${INDEXNOW_KEY}.txt`,
      urlList: ["https://newdryve.com/a", "https://newdryve.com/driving-lessons/norwich/availability"],
    });
  });

  it("send nothing outside production (vitest is not a production build)", async () => {
    const post = vi.fn();
    expect(await submitToIndexNow(["/x"], { post, env: {} })).toBe(false);
    expect(post).not.toHaveBeenCalled();
  });
});

describe("deploy ping (scripts/indexnow.cjs)", () => {
  it("reads every live-host URL from the sitemap files, not the index", () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "sitemap-"));
    writeFileSync(
      path.join(dir, "sitemap-0.xml"),
      "<urlset><url><loc>https://newdryve.com/</loc></url><url><loc>https://newdryve.com/faq</loc></url><url><loc>https://elsewhere.com/x</loc></url></urlset>"
    );
    writeFileSync(path.join(dir, "sitemap-index.xml"), "<sitemapindex><sitemap><loc>https://newdryve.com/sitemap-0.xml</loc></sitemap></sitemapindex>");
    expect(deploy.sitemapUrls(dir).sort()).toEqual(["https://newdryve.com/", "https://newdryve.com/faq"]);
    expect(deploy.sitemapUrls(path.join(dir, "missing"))).toEqual([]);
  });

  it("is skipped on another host or when disabled", () => {
    expect(deploy.enabled({})).toBe(true);
    expect(deploy.enabled({ PUBLIC_SITE_URL: "https://staging.example.com" })).toBe(false);
    expect(deploy.enabled({ INDEXNOW_DISABLED: "1" })).toBe(false);
  });

  it("posts the URLs and treats 200 and 202 as accepted, a failure as false", async () => {
    const post = vi.fn(async () => ({ status: 202 }));
    expect(await deploy.submit(["https://newdryve.com/"], { env: {}, post })).toBe(true);
    const [url, payload] = post.mock.calls[0] as unknown as [string, string];
    expect(url).toBe("https://api.indexnow.org/indexnow");
    expect(JSON.parse(payload).urlList).toEqual(["https://newdryve.com/"]);

    const failing = vi.fn(async () => {
      throw new Error("offline");
    });
    expect(await deploy.submit(["https://newdryve.com/"], { env: {}, post: failing })).toBe(false);
    expect(await deploy.submit([], { env: {}, post })).toBe(false);
  });
});
