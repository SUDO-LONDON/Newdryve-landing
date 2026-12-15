import type { Metadata } from "next";
import OperatorsPanel from "@/components/organisations/OperatorsPanel";
import { PageHeading } from "@/components/organisations/PortalShell";
import { orgRead } from "@/lib/organisations/portal";
import { WHATSAPP_FAQ_URL, type OperatorsResponse } from "@/lib/organisations/operators";

export const metadata: Metadata = { title: "Operators" };
export const dynamic = "force-dynamic";

export default async function OperatorsPage() {
  const list = await orgRead<OperatorsResponse>("/v1/organisations/me/operators", { returnTo: "/organisations/operators" });
  return (
    <>
      <PageHeading title="Operators">
        The people who answer your school&apos;s phone. On WhatsApp, or here with a web password, they find a caller the
        earliest free times, hold one and text the caller a link to confirm. Here they see only Calendar, Students and
        Packages, never money or reports.{" "}
        <a href={WHATSAPP_FAQ_URL} target="_blank" rel="noopener noreferrer" className="font-semibold text-fg1 underline underline-offset-4">
          Questions about WhatsApp
        </a>
      </PageHeading>
      <OperatorsPanel operators={list.items ?? []} />
    </>
  );
}
