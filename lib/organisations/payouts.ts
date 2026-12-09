import type { OpsOrganisationWithMembers, PayoutsEmptyReason } from "@/lib/ops/types";

/** How far a school has got towards a payout: later stages win across schools. */
const STAGE: Record<PayoutsEmptyReason, number> = {
  no_instructors: 0,
  no_payout_accounts: 1,
  none_recent: 2,
};

/**
 * Why the overview has no payouts to list, across every school this admin
 * runs (#876). The API says why per school (`payouts_empty_reason`); with
 * more than one school the furthest along wins, so an admin whose second
 * school has connected accounts is not told nobody has. Null when a school
 * has payouts, or when the API does not say (before the 14 Dec release),
 * which keeps the section hidden as it was.
 */
export function payoutsEmptyReason(organisations: OpsOrganisationWithMembers[]): PayoutsEmptyReason | null {
  if (organisations.some((org) => (org.payouts?.length ?? 0) > 0)) return null;
  let best: PayoutsEmptyReason | null = null;
  for (const org of organisations) {
    const reason = org.payouts_empty_reason;
    if (!reason || !(reason in STAGE)) continue;
    if (best == null || STAGE[reason] > STAGE[best]) best = reason;
  }
  return best;
}

/** The empty state's copy for each reason. */
export function payoutsEmptyCopy(reason: PayoutsEmptyReason, windowDays = 60): { title: string; body: string } {
  switch (reason) {
    case "no_instructors":
      return {
        title: "No instructors yet",
        body: "Payouts show here once instructors join your school and teach. Stripe pays each one straight to their own account.",
      };
    case "no_payout_accounts":
      return {
        title: "No payout accounts connected",
        body: "None of your instructors has set up their Stripe payout account yet. Each instructor sets it up in the Newdryve app; until then Stripe cannot pay them.",
      };
    case "none_recent":
      return {
        title: `No payouts in the last ${windowDays} days`,
        body: `Your instructors' payout accounts are connected, but Stripe has reported no payout to any of them in the last ${windowDays} days.`,
      };
  }
}
