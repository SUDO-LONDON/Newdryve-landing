/**
 * A school's own Stripe account (Newdryve `docs/contracts/organisations.md`,
 * "The school's own Stripe account"). The school's admin opens Stripe's setup
 * from Settings; business details, the director's identity and the bank
 * account are entered on Stripe and never pass through Newdryve. Client-safe.
 *
 *   GET  /v1/organisations/me/payments?organisation_id=
 *   POST /v1/organisations/me/payments/onboard   { organisation_id? } -> { url, expires_at }
 *   GET  /v1/organisations/me/payments/money
 *   POST /v1/organisations/me/payments/dashboard-link   { organisation_id? } -> { url }
 */

export type SchoolPaymentsStatus = "not_started" | "pending" | "onboarded" | "disabled";

export interface SchoolPayments {
  organisation_id: string;
  status: SchoolPaymentsStatus;
  started: boolean;
  details_submitted: boolean;
  currently_due: string[];
  past_due: string[];
  disabled_reason: string | null;
}

/** The one line a school reads about its Stripe account, and the button's words. */
export function paymentsSummary(payments: SchoolPayments): {
  label: string;
  tone: "mint" | "amber" | "grey" | "red";
  body: string;
  action: string | null;
} {
  if (payments.status === "onboarded") {
    return {
      label: "Connected",
      tone: "mint",
      body: "Stripe can take card payments for your school and pay them into your bank account.",
      action: null,
    };
  }
  if (payments.status === "disabled") {
    return {
      label: "Needs attention",
      tone: "red",
      body: "Stripe has paused this account. Open Stripe to see what it needs.",
      action: "Open Stripe",
    };
  }
  if (payments.started) {
    const waiting = payments.past_due.length + payments.currently_due.length;
    return {
      label: payments.details_submitted && waiting === 0 ? "Stripe is checking" : "Not finished",
      tone: "amber",
      body:
        payments.details_submitted && waiting === 0
          ? "You've sent Stripe everything. It usually confirms within a day."
          : "Stripe still needs a few details before it can pay your school. Carry on where you left off.",
      action: payments.details_submitted && waiting === 0 ? null : "Continue setup",
    };
  }
  return {
    label: "Not set up",
    tone: "grey",
    body: "Set up a Stripe account in your school's name so learners' payments for your packages go to your school.",
    action: "Set up payments with Stripe",
  };
}

/** `GET /v1/organisations/me/payments/money`, the admin's only: read live from the school's Stripe account. */
export interface SchoolMoney {
  connected: boolean;
  /** Free to be paid out now. */
  available_pence: number;
  /** Paid by customers, still held by Stripe. */
  pending_pence: number;
  /** The held money by the day it can be paid out. */
  coming: Array<{ date: string; amount_pence: number }>;
  payouts: Array<{ id: string; amount_pence: number; status: string; arrival_date: string }>;
}

export const PAYOUT_STATUS: Record<string, { label: string; tone: "mint" | "amber" | "grey" | "red" }> = {
  paid: { label: "Paid", tone: "mint" },
  in_transit: { label: "On its way", tone: "amber" },
  pending: { label: "On its way", tone: "amber" },
  canceled: { label: "Cancelled", tone: "grey" },
  failed: { label: "Failed", tone: "red" },
};
