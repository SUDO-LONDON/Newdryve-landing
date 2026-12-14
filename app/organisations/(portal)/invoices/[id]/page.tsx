import type { Metadata } from "next";
import InvoiceDocument from "@/components/organisations/InvoiceDocument";
import PrintButton from "@/components/organisations/PrintButton";
import { PillLink } from "@/components/organisations/ui";
import { orgRead } from "@/lib/organisations/portal";
import type { Invoice } from "@/lib/organisations/types";

export const metadata: Metadata = { title: "Invoice" };
export const dynamic = "force-dynamic";

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { invoice } = await orgRead<{ invoice: Invoice }>(`/v1/organisations/me/invoices/${encodeURIComponent(id)}`, {
    returnTo: "/organisations/invoices",
  });
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <PillLink href="/organisations/invoices" variant="secondary" small icon="back">
          All invoices
        </PillLink>
        <PrintButton />
      </div>
      <InvoiceDocument invoice={invoice} />
    </>
  );
}
