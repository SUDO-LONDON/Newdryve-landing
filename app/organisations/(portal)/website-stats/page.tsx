import type { Metadata } from "next";
import { PageHeading } from "@/components/organisations/PortalShell";
import WebsiteStats from "@/components/organisations/WebsiteStats";
import { Notice, PillLink } from "@/components/organisations/ui";
import { OrganisationPortalApiError } from "@/lib/organisations/api";
import { orgRead } from "@/lib/organisations/portal";
import { getPortalRole } from "@/lib/organisations/role-server";
import { periodFrom, STATS_PERIODS, type SiteStatsResponse } from "@/lib/organisations/site-stats";

export const metadata: Metadata = { title: "Website stats" };
export const dynamic = "force-dynamic";

const PAGE = "/organisations/website-stats";
const LINE = "text-[15px] leading-[22px] text-fg2";

export default async function WebsiteStatsPage({ searchParams }: { searchParams: Promise<{ days?: string | string[] }> }) {
  if ((await getPortalRole()) === "operator") {
    return (
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-8">
        <Notice tone="grey" title="Only your school's admin can see website stats" titleAs="h2">
          <p>Ask the person who runs your school if you need these numbers.</p>
        </Notice>
      </div>
    );
  }
  const days = periodFrom((await searchParams).days);
  let data: SiteStatsResponse | null = null;
  try {
    data = await orgRead<SiteStatsResponse>(`/v1/school-desk/site/stats?days=${days}`, { returnTo: PAGE });
  } catch (e) {
    // A redirect (signed out, no school) carries on.
    if (!(e instanceof OrganisationPortalApiError)) throw e;
  }
  const on = !data || (data.connected && data.ready);
  return (
    <>
      <PageHeading title="Website stats">How many people visit your school&apos;s own website, and what they do there.</PageHeading>
      {on ? (
        <nav aria-label="How far back" className="mb-6 flex flex-wrap gap-2">
          {STATS_PERIODS.map((p) => (
            <PillLink key={p} href={`${PAGE}?days=${p}`} variant={p === days ? "primary" : "secondary"} small aria-current={p === days ? "page" : undefined}>
              {`Last ${p} days`}
            </PillLink>
          ))}
        </nav>
      ) : null}
      {!data ? (
        <Notice tone="red" icon="alert" title="Your website stats could not be loaded">
          <p>Reload the page in a minute to try again.</p>
        </Notice>
      ) : !data.connected ? (
        <p className={LINE}>Your website is not connected yet. Ask Newdryve to connect it.</p>
      ) : !data.ready || !data.stats ? (
        <p className={LINE}>Website stats are not switched on yet. Newdryve is setting them up.</p>
      ) : (
        <WebsiteStats stats={data.stats} days={days} />
      )}
    </>
  );
}
