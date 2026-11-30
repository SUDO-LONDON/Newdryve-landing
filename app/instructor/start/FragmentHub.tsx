"use client";

/**
 * The setup hub opened from a link whose token is in the fragment
 * (`/instructor/start#token=…`, Newdryve #657). The server never receives a
 * fragment, so the token is read here and the hub loads its steps itself.
 */

import { useSyncExternalStore } from "react";
import { Shell } from "@/components/instructor/Shell";
import { tokenFromHash } from "@/lib/instructor/link-token";
import OnboardingHub from "./OnboardingHub";

const subscribe = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
};

export default function FragmentHub() {
  // null on the server render, where there is no fragment to read.
  const token = useSyncExternalStore(subscribe, () => tokenFromHash(window.location.hash), () => null);

  if (token === null) {
    return (
      <Shell title="your newdryve setup" align="left">
        <p className="nd-body mt-4">Loading your steps…</p>
      </Shell>
    );
  }
  if (!token) {
    return (
      <Shell title="this link is incomplete." align="left">
        <p className="nd-body mt-4">
          Open the setup link from your Newdryve email, or contact{" "}
          <a className="nd-link" href="mailto:support@newdryve.com">
            support@newdryve.com
          </a>{" "}
          and we will send you a fresh one.
        </p>
      </Shell>
    );
  }
  return <OnboardingHub key={token} token={token} initialState={null} initialError={null} />;
}
