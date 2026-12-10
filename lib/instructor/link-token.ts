/**
 * Where an onboarding link carries its token (Newdryve #657).
 *
 * The API is moving the setup hub, activation and Stripe refresh links from
 * `?token=` to `#token=`. A URL fragment stays in the browser: it is never
 * sent to this website's server, a proxy, a log line, or the Referer header
 * of the next page. Both forms work while emails with `?token=` are still in
 * inboxes; a page opened the old way moves the token into the fragment at
 * once, so it does not linger in history or leak onwards.
 */

const MIN = 32;
const MAX = 200;

function plausible(token: string | null | undefined): string {
  const value = (token ?? "").trim();
  return value.length >= MIN && value.length <= MAX ? value : "";
}

/** The token in a URL fragment such as `#token=abc`, or "". */
export function tokenFromHash(hash: string): string {
  const params = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
  return plausible(params.get("token"));
}

/** The token in a query string such as `?token=abc`, or "". */
export function tokenFromSearch(search: string): string {
  return plausible(new URLSearchParams(search).get("token"));
}

/** The fragment form of a same-site link: `/instructor/start#token=…`. */
export function fragmentLink(path: string, token: string): string {
  return `${path}#token=${encodeURIComponent(token)}`;
}

/**
 * Read the page's token from the fragment, or from a legacy `?token=`, and
 * rewrite a legacy URL so the token sits in the fragment from now on. The
 * rewrite keeps every other query parameter, and a reload still works.
 */
export function adoptLinkToken(win: Pick<Window, "location" | "history"> = window): string {
  const fromHash = tokenFromHash(win.location.hash);
  if (fromHash) return fromHash;
  const fromSearch = tokenFromSearch(win.location.search);
  if (!fromSearch) return "";
  const rest = new URLSearchParams(win.location.search);
  rest.delete("token");
  const query = rest.toString();
  try {
    win.history.replaceState(
      win.history.state,
      "",
      fragmentLink(`${win.location.pathname}${query ? `?${query}` : ""}`, fromSearch),
    );
  } catch {
    // A sandboxed frame may refuse; the token still works from the query.
  }
  return fromSearch;
}
