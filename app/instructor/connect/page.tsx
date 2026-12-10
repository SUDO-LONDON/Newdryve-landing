import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Shell } from "@/components/instructor/Shell";

export const metadata: Metadata = {
  title: "Your Newdryve setup",
  description: "Continue instructor payout and listing setup on Newdryve.",
  robots: { index: false, follow: false },
};

/** Older payout emails used this route; keep their token working in the hub. */
export default async function InstructorConnectPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const params = await searchParams;
  const raw = params.token;
  const token = (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? "";

  // Into the fragment (#657): the hub reads it in the browser.
  if (token) redirect(`/instructor/start#token=${encodeURIComponent(token)}`);

  return (
    <Shell eyebrow="Instructor setup" title="use your private setup link">
      <p className="nd-body mt-4">
        Open the link from your Newdryve email to connect payouts and finish your listing. If it
        has expired, email <a className="nd-link" href="mailto:support@newdryve.com">support@newdryve.com</a>.
      </p>
    </Shell>
  );
}
