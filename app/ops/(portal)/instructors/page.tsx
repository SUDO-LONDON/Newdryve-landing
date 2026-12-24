import { redirect } from "next/navigation";
import InstructorApprovals from "@/components/ops/InstructorApprovals";
import InstructorBilling from "@/components/ops/InstructorBilling";
import { Card, EmptyCopy, LinkTabs, Notice, PageHeading } from "@/components/organisations/ui";
import { logAudit } from "@/lib/ops/audit";
import { getSessionEmail } from "@/lib/supabase/server";
import { isFounderEmail } from "@/lib/ops/env";
import {
  InstructorApiError,
  isInstructorApiConfigured,
  listInstructorApplications,
  type ApplicationStatus,
  type InstructorApplication,
} from "@/lib/ops/instructors";

export const dynamic = "force-dynamic";

type InstructorTab = ApplicationStatus | "billing";

const TABS: { value: InstructorTab; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "payment_pending", label: "Awaiting payment" },
  { value: "active", label: "Approved" },
  { value: "billing", label: "Billing" },
  { value: "rejected", label: "Rejected" },
];

export default async function InstructorsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const email = await getSessionEmail();
  if (!email) redirect("/ops/login");
  if (!isFounderEmail(email)) redirect("/ops/denied");

  const { status: statusParam } = await searchParams;
  const status: InstructorTab =
    statusParam === "payment_pending" || statusParam === "active" || statusParam === "billing" || statusParam === "rejected"
      ? statusParam
      : "pending";

  let applications: InstructorApplication[] = [];
  let error: string | null = null;

  if (!isInstructorApiConfigured()) {
    error =
      "Instructor approvals are not configured yet. Set NEWDRYVE_API_ORIGIN and NEWDRYVE_API_OPS_SECRET on this service.";
  } else {
    try {
      applications = await listInstructorApplications(email, status === "billing" ? "all" : status);
      if (status === "billing") {
        applications = applications.filter((item) => item.status === "payment_pending" || item.status === "active");
      }
      // Listing an application exposes personal and verification data, so the
      // access is recorded independently of any later approval decision.
      if (applications.length > 0) {
        await logAudit({
          actor_email: email,
          action: "view_personal_data",
          target_type: "instructor_applications",
          detail: { status, count: applications.length },
        }).catch(() => {});
      }
    } catch (err) {
      error =
        err instanceof InstructorApiError
          ? err.message
          : "Could not load instructor applications.";
    }
  }

  return (
    <div className="space-y-6">
      <PageHeading title={status === "billing" ? "Instructor billing" : "Instructors"}>
        {status === "billing"
          ? "What each instructor pays, and when. Press a monthly amount to change their next invoice."
          : "Check each application, agree the membership, then approve. Accounts stay locked until Stripe setup is done."}
      </PageHeading>

      <LinkTabs
        label="Instructors by status"
        current={status}
        tabs={TABS.map((tab) => ({ ...tab, href: `/ops/instructors?status=${tab.value}` }))}
      />

      {error ? (
        <Notice tone="red" icon="alert" title="Could not load instructors">
          {error}
        </Notice>
      ) : applications.length === 0 ? (
        <Card as="div">
          <EmptyCopy
            icon="users"
            title={
              status === "pending"
                ? "No applications waiting"
                : status === "payment_pending"
                  ? "Nobody is waiting for membership setup"
                  : status === "billing"
                    ? "No approved instructors with billing terms yet"
                    : status === "active"
                      ? "No approved instructors yet"
                      : "Nothing rejected"
            }
            body={status === "pending" ? "New ones appear here as soon as they come in." : undefined}
          />
        </Card>
      ) : status === "billing" ? (
        <InstructorBilling applications={applications} />
      ) : (
        <InstructorApprovals applications={applications} status={status} />
      )}
    </div>
  );
}
