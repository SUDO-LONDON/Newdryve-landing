"use client";

import AppBar, { PageBody } from "@/components/organisations/AppBar";
import PaymentsPanel, { type SchoolPaymentsRow } from "@/components/organisations/PaymentsPanel";

/** The operator's Payments page: their school's own Stripe setup, under the operator's top bar. */
export default function OperatorPayments({ school }: { school: SchoolPaymentsRow }) {
  return (
    <>
      <AppBar />
      <PageBody>
        <PaymentsPanel schools={[school]} asPage />
      </PageBody>
    </>
  );
}
