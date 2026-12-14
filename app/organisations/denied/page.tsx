import { Card, Pill, Wordmark } from "@/components/organisations/ui";
import { loadOrganisationPortal } from "@/lib/organisations/api";
import { getOrganisationAccessToken } from "@/lib/organisations/supabase-server";
import { unavailableNotice, type UnavailableOrganisation } from "@/lib/organisations/unavailable";

export const dynamic = "force-dynamic";

/**
 * Signed in, but no school to show. Either the login is not a school admin, or
 * every school it has has been cancelled (issue 499), which the API
 * names in `GET /v1/organisations/me` and this page says in words.
 */
export default async function OrganisationsDeniedPage() {
  const notice = unavailableNotice(await unavailableSchools());
  return (
    <main className="min-h-screen bg-paper px-5 py-10 text-fg1">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-md flex-col justify-center">
        <p className="mb-6 text-center">
          <Wordmark size={28} />
        </p>
        <Card as="div" pad="p-6">
          <h1 className="font-heading text-[32px] leading-[36px] tracking-[-0.025em]">{notice ? notice.title : "No organisation access"}</h1>
          <p className="mt-2 text-[15px] leading-[22px] text-fg2">
            {notice ? notice.body : "This account is signed in, but it is not linked to an organisation admin profile."}
          </p>
          <form action="/organisations/auth/signout" method="post" className="mt-6">
            <Pill type="submit" full>
              Sign out and try another account
            </Pill>
          </form>
        </Card>
      </div>
    </main>
  );
}

/** Best effort: without a session or an answer, the page keeps its plain copy. */
async function unavailableSchools(): Promise<UnavailableOrganisation[]> {
  try {
    const token = await getOrganisationAccessToken();
    if (!token) return [];
    const data = await loadOrganisationPortal(token);
    return data.organisations.length ? [] : data.unavailable;
  } catch {
    return [];
  }
}
