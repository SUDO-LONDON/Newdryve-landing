"use client";

/**
 * Instructor membership activation.
 *
 * Four states, chosen from the URL because that is all this page ever knows:
 * the membership link arrives with `#token=` (older ones `?token=`), and Stripe Checkout returns with
 * `?status=success` or `?status=cancelled` (the token for "Try again" is kept
 * in session storage, since the API no longer gives it to Stripe). The account is only
 * unlocked by Stripe's webhook, so nothing here claims it on Stripe's behalf.
 */

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { ErrorNote, PrimaryButton, PrimaryLink, Shell } from "@/components/instructor/Shell";
import {
  isSetupPagePath,
  readMembershipToken,
  rememberMembershipToken,
  SETUP_PAGE_KEY,
} from "@/lib/instructor/setup-page";
import { adoptLinkToken, tokenFromHash } from "@/lib/instructor/link-token";

/** Session storage never changes under this page, so there is nothing to watch. */
const noSubscription = () => () => {};

function readSetupPage(): string | null {
  try {
    const stored = sessionStorage.getItem(SETUP_PAGE_KEY);
    return isSetupPagePath(stored) ? stored : null;
  } catch {
    return null; // Storage unavailable: the email route still works.
  }
}

export default function ActivateMembership() {
  const searchParams = useSearchParams();
  const status = searchParams.get("status");
  // `#token=` from the API since #657, `?token=` from older emails.
  const hashToken = useSyncExternalStore(noSubscription, () => tokenFromHash(window.location.hash), () => "");
  const token = hashToken || (searchParams.get("token") ?? "");
  // A legacy `?token=` moves into the fragment, out of history and Referer.
  useEffect(() => {
    adoptLinkToken();
  }, []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const state =
    status === "success" ? "success" : status === "cancelled" ? "cancelled" : token ? "ready" : "invalid";

  // Set when membership was started from the setup page in this tab. Null on
  // the server render, where session storage does not exist.
  const storedSetupPage = useSyncExternalStore(noSubscription, readSetupPage, () => null);
  const setupPage = state === "success" || state === "cancelled" ? storedSetupPage : null;
  // Back from a cancelled Checkout the URL has no token; the one that opened
  // Checkout in this tab was saved before leaving.
  const storedToken = useSyncExternalStore(noSubscription, readMembershipToken, () => null);
  const checkoutToken = token || (state === "cancelled" ? storedToken ?? "" : "");

  const activate = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/instructor/billing-checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: checkoutToken }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Could not start membership setup.");
      if (body.checkout_url) rememberMembershipToken(checkoutToken);
      // `app_url` comes back when membership is already live and only payouts
      // are left — going to Checkout again would charge for nothing.
      const destination = body.checkout_url || body.app_url;
      if (!destination) throw new Error("Stripe did not return a secure checkout link.");
      window.location.assign(destination);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not start membership setup.");
      setBusy(false);
    }
  }, [checkoutToken]);

  if (state === "success") {
    if (setupPage) {
      return (
        <Shell eyebrow="Membership submitted" title="back to your setup." align="left">
          <p className="nd-body mt-4">
            Stripe is confirming your membership. Your setup page updates on its own once it
            does.
          </p>
          <PrimaryLink href={setupPage}>Continue setup</PrimaryLink>
        </Shell>
      );
    }
    return (
      <Shell title="thank you." align="left">
        <p className="nd-body mt-4">
          Stripe is confirming your membership. You can close this page.
        </p>
        <p className="nd-help mt-3">
          New to Newdryve? We&rsquo;ll email you a link to finish your setup. Need help? Email{" "}
          <a href="mailto:support@newdryve.com" className="nd-link">support@newdryve.com</a>.
        </p>
      </Shell>
    );
  }

  if (state === "cancelled") {
    return (
      <Shell title="no payment was taken." align="left">
        <p className="nd-body mt-4">
          You can try again now or open your link again later.
        </p>
        {checkoutToken ? <PrimaryButton onClick={activate} disabled={busy}>{busy ? "Opening Stripe…" : "Try again"}</PrimaryButton> : null}
        {setupPage ? <PrimaryLink href={setupPage} variant="secondary">Back to your setup page</PrimaryLink> : null}
        <ErrorNote>{error}</ErrorNote>
      </Shell>
    );
  }

  if (state === "invalid") {
    return (
      <Shell title="this link is incomplete." align="left">
        <p className="nd-body mt-4">
          Please open the full membership link we sent you, or contact{" "}
          <a className="nd-link" href="mailto:support@newdryve.com">
            support@newdryve.com
          </a>
          .
        </p>
      </Shell>
    );
  }

  return (
    <Shell title="your newdryve membership." align="left">
      <p className="nd-body mt-4">
        Pay monthly by card through Stripe. You&rsquo;ll see the price before you confirm.
      </p>
      <PrimaryButton onClick={activate} disabled={busy}>
        {busy ? "Opening Stripe…" : error ? "Try again" : "Continue to payment"}
      </PrimaryButton>
      <ErrorNote>{error}</ErrorNote>
    </Shell>
  );
}
