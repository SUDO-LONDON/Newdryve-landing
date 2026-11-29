import { notFound } from "next/navigation";
import OrganisationDetailClient from "@/components/ops/OrganisationDetailClient";
import { getOrganisation, listOrganisationAdmins, listOrganisationPromotions } from "@/lib/ops/organisations";
import type { Promotion } from "@/lib/organisations/promotions";
import { getSessionEmail } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function OrganisationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const email = (await getSessionEmail()) || "";
  const organisation = await getOrganisation(id, email);
  if (!organisation) notFound();
  // The page still renders if the list can't be read: the rest of it is how
  // a founder fixes things.
  const admins = await listOrganisationAdmins(id, email).catch(() => null);

  // The offers are read separately, so a failure there (an API without the
  // promotions routes yet) leaves the rest of the page up and says so.
  let promotions: Promotion[] | null = null;
  let promotionsError: string | null = null;
  try {
    promotions = await listOrganisationPromotions(id, email);
  } catch (err) {
    promotionsError = err instanceof Error ? err.message : "Could not load the offers.";
  }

  return <OrganisationDetailClient organisation={organisation} admins={admins} promotions={promotions} promotionsError={promotionsError} />;
}
