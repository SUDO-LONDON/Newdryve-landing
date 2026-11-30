"use client";

/**
 * Stripe's `refresh_url`: the hosted Account Link it sends the mobile app to
 * is single-use and expires. The API puts a payout-setup refresh token (valid
 * 24 hours) on that URL, which /instructor/connect hands to the setup hub like
 * the emailed one. Older links without it can only ask for a resend.
 */

import { useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { Body, ErrorNote, PrimaryLink, Shell } from "@/components/instructor/Shell";
import { fragmentLink, tokenFromHash } from "@/lib/instructor/link-token";

const noSubscription = () => () => {};

export default function RefreshLink() {
  // The API now puts the token in the fragment (#657); older Account Links
  // still carry `?token=`. Either way the hub gets it in the fragment.
  const queryToken = useSearchParams().get("token") ?? "";
  const hashToken = useSyncExternalStore(noSubscription, () => tokenFromHash(window.location.hash), () => "");
  const token = hashToken || queryToken;

  return (
    <Shell eyebrow="Link expired" eyebrowTone="rose" title="let's create a fresh link">
      <Body>
        Stripe onboarding links are single-use. Continue here and we&rsquo;ll reopen the secure
        embedded setup form.
      </Body>
      <PrimaryLink
        href={token ? fragmentLink("/instructor/start", token) : "/instructor/setup"}
        disabled={!token}
      >
        Reopen setup
      </PrimaryLink>
      {!token ? (
        <ErrorNote>
          This refresh link is incomplete. Please ask support@newdryve.com to resend your Stripe
          Connect setup link.
        </ErrorNote>
      ) : null}
    </Shell>
  );
}
