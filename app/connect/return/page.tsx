import type { Metadata } from "next";
import { headers } from "next/headers";
import { Body, Note, PrimaryLink, Shell } from "@/components/instructor/Shell";
import { payoutReturnAppLink, requestHost } from "@/lib/app-link";

export const metadata: Metadata = {
  title: "Stripe payout setup",
  description: "Return to Newdryve after Stripe payout onboarding.",
  robots: { index: false, follow: false },
};

/**
 * Stripe's `return_url` for the hosted Account Link the mobile app still uses.
 * Returning here means Stripe collected details, not that it accepted them.
 *
 * The instructor started in the app and is now in their phone's browser, so
 * the first button takes them back to it (Newdryve #936). A browser will not
 * open an app link without a tap, which is why this is a button and not a
 * redirect; the note covers a phone that does not open it.
 */
export default async function ConnectReturnPage() {
  const appLink = payoutReturnAppLink(requestHost(await headers()));
  return (
    <Shell eyebrow="Secure payouts" title="setup submitted">
      <Body>
        Thanks. Stripe has received your payout setup details. Go back to the Newdryve app to see
        your payout status, which updates after Stripe confirms your account.
      </Body>
      <PrimaryLink href={appLink}>Open the Newdryve app</PrimaryLink>
      <PrimaryLink href="/" variant="secondary">
        Go to the Newdryve website
      </PrimaryLink>
      <Note>
        If the app does not open, switch back to it yourself. Stripe may still be reviewing your
        details, and you can keep using the app while it does.
      </Note>
    </Shell>
  );
}
