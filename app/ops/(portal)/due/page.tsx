// Consolidated "Due & Overdue" view: every board's dated items in one
// chronological list, flagged OVERDUE vs UPCOMING. Obligations surface first
// within the overdue group since missing them carries the highest consequence
// (repayment risk on funding already received).
import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getBoards } from "@/lib/ops/config";
import { boardBasePath } from "@/lib/ops/types";
import type { OpsField, OpsItem } from "@/lib/ops/types";
import { dayLabel, itemValue, primaryFieldKey } from "@/components/ops/format";
import { BackLink, CardHeader, EmptyCopy, PageHeading, StatusPill, Table, Td } from "@/components/organisations/ui";

export const dynamic = "force-dynamic";

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function boardHref(boardId: string): string {
  const base = boardBasePath(boardId);
  return base ? `${base}/${boardId}` : "/ops";
}

interface Row {
  item: OpsItem;
  date: string;
  title: string;
  detail: string;
  isObligation: boolean;
}

export default async function DuePage() {
  const supabase = await createSupabaseServerClient();
  const today = todayISO();

  const [boards, fieldsRes, dueActionsRes, obligationsRes] = await Promise.all([
    getBoards(),
    supabase
      .from("ops_fields")
      .select("board_id,key,type,required,position")
      .order("position", { ascending: true }),
    supabase
      .from("ops_items")
      .select("id,board_id,next_action,next_action_date,data,updated_at")
      .is("deleted_at", null)
      .not("next_action_date", "is", null),
    supabase
      .from("ops_items")
      .select("id,board_id,stage,data,updated_at")
      .eq("board_id", "obligations")
      .is("deleted_at", null),
  ]);

  const boardName = (id: string) => boards.find((b) => b.id === id)?.name ?? id;

  const fieldsByBoard = new Map<string, OpsField[]>();
  for (const f of (fieldsRes.data ?? []) as unknown as OpsField[]) {
    const list = fieldsByBoard.get(f.board_id) ?? [];
    list.push(f);
    fieldsByBoard.set(f.board_id, list);
  }
  const titleFor = (item: OpsItem) => {
    const fields = fieldsByBoard.get(item.board_id) ?? [];
    const key = primaryFieldKey(fields);
    return String(itemValue(item, key) ?? "Untitled");
  };

  const dueActions = (dueActionsRes.data ?? []) as unknown as OpsItem[];
  const obligations = (obligationsRes.data ?? []) as unknown as OpsItem[];

  const obligationRows: Row[] = obligations
    .filter((item) => !!item.data?.due_date)
    .map((item) => ({
      item,
      date: String(item.data?.due_date ?? ""),
      title: titleFor(item),
      detail: String(item.data?.obligation ?? ""),
      isObligation: true,
    }));

  const actionRows: Row[] = dueActions.map((item) => ({
    item,
    date: String(item.next_action_date ?? ""),
    title: titleFor(item),
    detail: item.next_action ?? "",
    isObligation: false,
  }));

  const overdue = [...obligationRows, ...actionRows]
    .filter((r) => r.date < today)
    .sort((a, b) => {
      if (a.isObligation !== b.isObligation) return a.isObligation ? -1 : 1;
      return a.date.localeCompare(b.date);
    });

  const upcoming = [...obligationRows, ...actionRows]
    .filter((r) => r.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="space-y-8">
      <div>
        <BackLink href="/ops">Today</BackLink>
        <PageHeading title="Everything due">Every dated action and funding obligation, across all the boards</PageHeading>
      </div>

      <section aria-labelledby="overdue-heading" className="space-y-3">
        <CardHeader id="overdue-heading" title="Overdue" note={String(overdue.length)} />
        <DueTable rows={overdue} boardName={boardName} late />
      </section>

      <section aria-labelledby="upcoming-heading" className="space-y-3">
        <CardHeader id="upcoming-heading" title="Upcoming" note={String(upcoming.length)} />
        <DueTable rows={upcoming} boardName={boardName} />
      </section>
    </div>
  );
}

function DueTable({ rows, boardName, late = false }: { rows: Row[]; boardName: (id: string) => string; late?: boolean }) {
  if (rows.length === 0) return <EmptyCopy icon="check" title={late ? "Nothing overdue" : "Nothing upcoming"} />;

  return (
    <Table minWidth={760} head={[{ label: "Date" }, { label: "Item" }, { label: "What is due" }, { label: "Board" }, { label: "Kind" }]}>
      {rows.map((r, idx) => (
        <tr key={`${r.item.id}-${idx}`}>
          <Td className="whitespace-nowrap font-semibold">
            {late ? <StatusPill tone="pink" label={dayLabel(r.date)} /> : dayLabel(r.date)}
          </Td>
          <Td className="max-w-64 font-semibold">{r.title}</Td>
          <Td className="max-w-96 text-fg2">{r.detail || "Not written down"}</Td>
          <Td className="whitespace-nowrap">
            <Link href={boardHref(r.item.board_id)} className="font-semibold underline underline-offset-4">
              {boardName(r.item.board_id)}
            </Link>
          </Td>
          <Td className="whitespace-nowrap text-fg2">{r.isObligation ? "Obligation" : "Next action"}</Td>
        </tr>
      ))}
    </Table>
  );
}
