/**
 * Which build of the Newdryve app an "open the app" link on this site opens.
 *
 * The live app registers newdryve://. The staging build registers
 * newdryve-staging:// (the app repo's src/native/v2/appLinks.mjs LINK_SCHEMES),
 * so a page served on any host but the live site's opens that one. A phone only
 * hands a scheme to the build that registers it.
 *
 * The same rule as the marketing app's appVariantFor
 * (apps/marketing/src/lib/app-links.ts), which serves the invite and claim
 * pages; test/connect/return-page.test.tsx holds the two together.
 */
const LIVE_HOSTS = new Set(["newdryve.com", "www.newdryve.com"]);

export function appSchemeFor(host: string | null | undefined): "newdryve" | "newdryve-staging" {
  const name = String(host ?? "")
    .trim()
    .toLowerCase()
    .replace(/:\d+$/, "")
    .replace(/\.$/, "");
  return LIVE_HOSTS.has(name) ? "newdryve" : "newdryve-staging";
}

/** The host the visitor typed. The landing router passes it on as x-forwarded-host. */
export function requestHost(headers: { get(name: string): string | null }): string | null {
  const forwarded = headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  return forwarded || headers.get("host")?.trim() || null;
}

/**
 * The link the app reads as "back from Stripe's payout setup" (the app repo's
 * connectReturnKind): it opens the setup hub, which asks Stripe for the
 * account's state again.
 */
export function payoutReturnAppLink(host: string | null | undefined): string {
  return `${appSchemeFor(host)}://connect/return`;
}
