import { notFound } from "next/navigation";
import { BackLink, Card, CardHeader, KV, PageHeading, Stat } from "@/components/organisations/ui";
import { formatPence } from "@/lib/ops/types";
import { getOrganisation } from "@/lib/ops/organisations";
import { getSessionEmail } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function OrganisationInstructorPage({
  params,
}: {
  params: Promise<{ id: string; memberId: string }>;
}) {
  const { id, memberId } = await params;
  const email = (await getSessionEmail()) || "";
  const organisation = await getOrganisation(id, email);
  if (!organisation) notFound();
  const member = organisation.members.find((item) => item.id === memberId);
  if (!member) notFound();

  return (
    <div className="space-y-6">
      <div>
        <BackLink href={`/ops/organisations/${organisation.id}`}>{organisation.name}</BackLink>
        <PageHeading title={member.display_name}>
          {member.email || "No email"} · {member.status.charAt(0).toUpperCase() + member.status.slice(1)}
        </PageHeading>
      </div>

      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3">
        <Stat label="Right now" value={presenceLabel(member.lesson_presence)} tone="mint" />
        <Stat label="Revenue" value={formatPence(member.revenue_pence)} />
        <Stat label="Lessons" value={String(member.lesson_count)} />
        <Stat label="Joined the school" value={formatDate(member.linked_at)} />
        {/* Counted by the API over a rolling 90 days; "Not available" when it sent neither. */}
        <Stat label="Late cancellations, last 90 days" value={countLabel(member.late_instructor_cancellations_90d)} />
        <Stat label="Sick days, last 90 days" value={countLabel(member.sick_days_90d)} />
      </div>

      <Card>
        <CardHeader title="Details" />
        <div className="mt-2">
          <KV first label="School" value={organisation.name} />
          <KV label="Phone" value={member.phone || "Not set"} />
          <KV label="Active lesson" value={member.active_lesson_label || "None reported"} />
          <KV label="Last seen" value={formatDateTime(member.last_seen_at)} />
          <KV label="Instructor ID" value={<span className="break-all">{member.instructor_id}</span>} />
          <KV label="Profile ID" value={<span className="break-all">{member.profile_id || "Not synced"}</span>} />
        </div>
      </Card>
    </div>
  );
}

function presenceLabel(value: string): string {
  if (value === "in_lesson") return "In lesson";
  if (value === "available") return "Available";
  if (value === "offline") return "Offline";
  return "Unknown";
}

function countLabel(value: number | null): string {
  return value == null ? "Not available" : String(value);
}

function formatDate(value: string | null): string {
  if (!value) return "Unknown";
  return new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function formatDateTime(value: string | null): string {
  if (!value) return "Not synced";
  return new Date(value).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
