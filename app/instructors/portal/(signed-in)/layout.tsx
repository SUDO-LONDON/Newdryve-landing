import PortalFrame from "@/components/instructor-portal/PortalFrame";
import { requireInstructor } from "@/lib/instructor-portal/api";

export const dynamic = "force-dynamic";

export default async function SignedInLayout({ children }: { children: React.ReactNode }) {
  const me = await requireInstructor();
  return <PortalFrame name={me.profile.display_name ?? null} email={me.profile.email ?? null} school={me.organisation?.name ?? null}>{children}</PortalFrame>;
}
