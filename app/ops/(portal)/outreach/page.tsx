// Outreach: the nine CRM boards on one page, grouped the way the sidebar
// groups them, each with what it is for and how much is on it. Open a board
// from here; the boards themselves are unchanged.
import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getBoards } from "@/lib/ops/config";
import { BOARD_NAV } from "@/lib/ops/types";
import { OUTREACH } from "@/lib/ops/nav";
import { Card, CardHeader, PageHeading, StatusPill } from "@/components/organisations/ui";

export const dynamic = "force-dynamic";

const MODULE_BLURB: Record<string, string> = {
  customer_outreach: "Instructors and learners we want on Newdryve, and partners who can bring them.",
  marketing_outreach: "Video ideas as they come, press, and campaigns that get the name out.",
  investor_outreach: "Grants, investors and the obligations that come with their money.",
};

export default async function OutreachPage() {
  const supabase = await createSupabaseServerClient();
  const today = new Date().toISOString().slice(0, 10);
  const [boards, itemsRes] = await Promise.all([
    getBoards(),
    supabase.from("ops_items").select("board_id,next_action_date").is("deleted_at", null),
  ]);
  const items = (itemsRes.data ?? []) as Array<{ board_id: string; next_action_date: string | null }>;
  const counts = new Map<string, { total: number; overdue: number }>();
  for (const i of items) {
    const c = counts.get(i.board_id) ?? { total: 0, overdue: 0 };
    c.total += 1;
    if (i.next_action_date && i.next_action_date < today) c.overdue += 1;
    counts.set(i.board_id, c);
  }

  return (
    <div className="space-y-8">
      <PageHeading title={OUTREACH.label}>{OUTREACH.blurb}</PageHeading>

      {BOARD_NAV.map((m) => (
        <section key={m.module} aria-labelledby={`module-${m.module}`}>
          <CardHeader id={`module-${m.module}`} title={m.moduleName} />
          <p className="mt-1 text-[15px] text-fg2">{MODULE_BLURB[m.module]}</p>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            {m.boards.map((b) => {
              const board = boards.find((x) => x.id === b.id);
              const c = counts.get(b.id) ?? { total: 0, overdue: 0 };
              return (
                <Link key={b.id} href={`${m.basePath}/${b.id}`} className="block rounded-tile hover:opacity-80">
                  <Card as="div" radius="tile" pad="p-4" className="flex h-full flex-col">
                    <p className="text-base font-semibold">{board?.name ?? b.name}</p>
                    {board?.description && <p className="mt-1 text-sm text-fg2">{board.description}</p>}
                    <div className="mt-auto flex min-h-10 flex-wrap items-end gap-2 pt-3 text-sm text-fg2">
                      <span className="py-1">
                        {c.total} {c.total === 1 ? "item" : "items"}
                      </span>
                      {c.overdue > 0 && <StatusPill tone="pink" label={`${c.overdue} overdue`} />}
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
