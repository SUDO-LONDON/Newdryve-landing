/**
 * The site has one address, https://newdryve.com. www.newdryve.com used to
 * serve a second copy of every page, and Google indexed both and split their
 * ranking, so a page asked for on www is sent to newdryve.com for good.
 *
 * Left on www: anything that is not a plain page view (a form post would lose
 * its body), /api/*, and /.well-known/*, because Apple and Google do not
 * follow redirects when they check which links the app may open.
 */
const WWW_HOST = "www.newdryve.com";
const LIVE_ORIGIN = "https://newdryve.com";

/** The https://newdryve.com address to redirect to, or null to serve the request as it is. */
function liveAddressFor(req) {
  if (req.method !== "GET" && req.method !== "HEAD") return null;
  const host = String(req.headers.host || "").toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
  if (host !== WWW_HOST) return null;
  // Joined to a fixed origin as text, so "//evil.com" stays a path here.
  const target = req.url && req.url.startsWith("/") ? req.url : "/";
  if (target.startsWith("/.well-known/") || target.startsWith("/api/")) return null;
  return LIVE_ORIGIN + target;
}

module.exports = { liveAddressFor };
