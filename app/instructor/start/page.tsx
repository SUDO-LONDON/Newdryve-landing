import type { Metadata } from "next";
import { headers } from "next/headers";
import { forwardedIp, loadOnboarding } from "@/lib/instructor/backend";
import OnboardingHub from "./OnboardingHub";
import FragmentHub from "./FragmentHub";

export const metadata: Metadata = {
  title: "Your Newdryve setup",
  description: "Everything left to do before you can take bookings on Newdryve.",
  robots: { index: false, follow: false },
};

/** Always fresh: the whole point of the page is that it changes under them. */
export const dynamic = "force-dynamic";

/**
 * The task list is read on the SERVER for the first paint.
 *
 * Fetching it in the browser instead would show every instructor a spinner on
 * a page whose entire job is to tell them where they stand, and would leave
 * the one number they came for — how much is left — missing until hydration.
 * The client takes over from there to poll and to run the Stripe steps.
 */
export default async function InstructorStartPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const params = await searchParams;
  const raw = params.token;
  const token = (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? "";

  // No `?token=`: the link carries it in the fragment (#657), which only the
  // browser can read. The hub loads in the client; an incomplete link is
  // reported there too.
  if (!token) return <FragmentHub />;

  // Forwarded so the API's per-IP rate limit is keyed on the instructor rather
  // than on this service's single egress address.
  const ip = forwardedIp({ headers: await headers() });
  const result = await loadOnboarding(token, ip);

  return (
    <OnboardingHub
      token={token}
      initialState={"state" in result ? result.state : null}
      initialError={"error" in result ? result.error : null}
    />
  );
}
