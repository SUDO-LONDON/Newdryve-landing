import type { Metadata } from "next";
import LearnerRecordPage from "@/components/organisations/LearnerRecordPage";
import { lessonLearnerHref } from "@/lib/organisations/learner-record";
import { uuidOrNull } from "@/lib/organisations/portal";

export const metadata: Metadata = { title: "Student" };
export const dynamic = "force-dynamic";

/** The record of whoever a lesson on the calendar is for (Newdryve ADR-136). */
export default async function LessonStudentPage({ params }: { params: Promise<{ id: string }> }) {
  const id = uuidOrNull((await params).id);
  return <LearnerRecordPage query={id && `booking_id=${id}`} returnTo={id ? lessonLearnerHref(id) : "/organisations/students"} />;
}
