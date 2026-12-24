import Link from "next/link";
import DataRoom, { type DataRoomDocument } from "@/components/ops/DataRoom";
import { Card, CardHeader, InfoButton, PageHeading } from "@/components/organisations/ui";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { DATA_ROOM_CATEGORIES } from "@/lib/ops/types";

export const dynamic = "force-dynamic";

const CURRENT_VERSION_SELECT =
  "*, current_version:ops_document_versions!ops_documents_current_version_fk(id, storage_path, version_label, size, mime, uploaded_by, uploaded_at)";

export default async function DataRoomPage() {
  const supabase = await createSupabaseServerClient();
  const { data: documents } = await supabase
    .from("ops_documents")
    .select(CURRENT_VERSION_SELECT)
    .is("deleted_at", null)
    .order("updated_at", { ascending: false });

  const docs = (documents ?? []) as unknown as DataRoomDocument[];
  const counts = docs.reduce<Record<string, number>>((acc, d) => {
    acc[d.category] = (acc[d.category] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-8">
      <PageHeading
        title="Documents"
        action={
          <InfoButton about="Documents">
            <p>Files are private and opened through short-lived links.</p>
            <p>Every upload, download, rename, replace, delete and restore is recorded.</p>
          </InfoButton>
        }
      >
        The company&apos;s documents, founders only
      </PageHeading>

      <section aria-label="Categories" className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4">
        {DATA_ROOM_CATEGORIES.map((c) => {
          const n = counts[c.id] ?? 0;
          return (
            <Link key={c.id} href={`/ops/data-room/${c.id}`} className="block rounded-tile hover:opacity-80">
              <Card as="div" tone="grey" radius="tile" pad="p-4" className="h-full">
                <p className="text-base font-semibold">{c.name}</p>
                <p className="mt-1 text-sm text-fg2">{n === 1 ? "1 document" : `${n} documents`}</p>
              </Card>
            </Link>
          );
        })}
      </section>

      <section aria-labelledby="all-documents" className="space-y-4">
        <CardHeader id="all-documents" title="All documents" />
        <DataRoom initialDocuments={docs} />
      </section>
    </div>
  );
}
