import type { Metadata } from "next";
import { Suspense } from "react";
import { Shell } from "@/components/instructor/Shell";
import ActivateMembership from "./ActivateMembership";

export const metadata: Metadata = {
  title: "Your Newdryve membership",
  description: "Pay your Newdryve instructor membership securely through Stripe.",
  robots: { index: false, follow: false },
};

export default function ActivatePage() {
  return (
    <Suspense
      fallback={
        <Shell title="your newdryve membership." align="left">
          <p className="nd-body mt-4">Loading…</p>
        </Shell>
      }
    >
      <ActivateMembership />
    </Suspense>
  );
}
