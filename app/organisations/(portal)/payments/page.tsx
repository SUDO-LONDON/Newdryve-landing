import type { Metadata } from "next";
import { redirect } from "next/navigation";
import OperatorPayments from "@/components/organisations/OperatorPayments";
import type { SchoolPaymentsRow } from "@/components/organisations/PaymentsPanel";
import { OrganisationPortalApiError } from "@/lib/organisations/api";
import type { DeskSchool } from "@/lib/organisations/desk";
import type { SchoolPayments } from "@/lib/organisations/payments";
import { orgRead } from "@/lib/organisations/portal";
import { getPortalRole } from "@/lib/organisations/role-server";

export const metadata: Metadata = { title: "Payments" };
export const dynamic = "force-dynamic";

/**
 * The school's own Stripe setup, where Stripe sends the admin or operator back
 * (`?stripe=return` or `?stripe=refresh`). An operator (the help-desk login)
 * sets it up here; an admin has it in Settings with the rest of the school's
 * setup.
 */
export default async function PaymentsPage() {
  if ((await getPortalRole()) !== "operator") redirect("/organisations/settings#payments");
  const returnTo = "/organisations/payments";
  const desk = await orgRead<DeskSchool>("/v1/school-desk/me", { returnTo });
  const { id, name } = desk.organisation;
  let school: SchoolPaymentsRow;
  try {
    const payments = await orgRead<SchoolPayments>("/v1/organisations/me/payments", { returnTo });
    school = { id, name, payments };
  } catch (error) {
    if (!(error instanceof OrganisationPortalApiError)) throw error;
    school = { id, name, payments: null, error: error.message };
  }
  return <OperatorPayments school={school} />;
}
