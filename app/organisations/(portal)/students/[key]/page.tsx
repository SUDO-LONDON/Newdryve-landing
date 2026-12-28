import type { Metadata } from "next";
import LearnerRecordPage from "@/components/organisations/LearnerRecordPage";
import { learnerHref, learnerKeyOrNull } from "@/lib/organisations/learner-record";

export const metadata: Metadata = { title: "Student" };
export const dynamic = "force-dynamic";

/** One learner's record (Newdryve ADR-136), opened from the Students list. */
export default async function StudentPage({ params }: { params: Promise<{ key: string }> }) {
  const key = learnerKeyOrNull((await params).key);
  return <LearnerRecordPage query={key && `key=${encodeURIComponent(key)}`} returnTo={key ? learnerHref(key) : "/organisations/students"} />;
}
