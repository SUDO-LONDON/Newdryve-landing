// Today: the one page to open first. What needs you now (overdue work,
// applications waiting, money left, schools), then what is coming up, then a
// map of where everything else lives. Nothing is edited here.
import Link from "next/link";
import { createSupabaseServerClient, getSessionEmail } from "@/lib/supabase/server";
import { getBoards } from "@/lib/ops/config";
import { boardBasePath, formatPence } from "@/lib/ops/types";
import type { OpsField, OpsItem } from "@/lib/ops/types";
import { DUE, OUTREACH, RUN_SECTIONS, TEAM_SECTIONS, type OpsSection } from "@/lib/ops/nav";
import { isInstructorApiConfigured, listInstructorApplications } from "@/lib/ops/instructors";
import { isOrganisationApiConfigured, listOrganisations } from "@/lib/ops/organisations";
import { dayLabel, itemValue, primaryFieldKey } from "@/components/ops/format";
import { Card, CardHeader, EmptyCopy, Icon, PageHeading, Row, StatusPill, type CardTone } from "@/components/organisations/ui";

export const dynamic = "force-dynamic";

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function boardHref(boardId: string): string {
  const base = boardBasePath(boardId);
  return base ? `${base}/${boardId}` : "/ops/outreach";
}

/** Counts from the Newdryve API; null when it is not configured or did not answer. */
async function liveCounts(email: string): Promise<{ pending: number; awaitingPayment: number; schools: number } | null> {
  if (!isInstructorApiConfigured() || !isOrganisationApiConfigured()) return null;
  try {
    const [pending, awaitingPayment, schools] = await Promise.all([
      listInstructorApplications(email, "pending"),
      listInstructorApplications(email, "payment_pending"),
      listOrganisations(email),
    ]);
    return {
      pending: pending.length,
      awaitingPayment: awaitingPayment.length,
      schools: schools.filter((s) => s.status === "active" && !s.deleted_at).length,
    };
  } catch {
    return null;
  }
}

export default async function TodayPage() {
  const supabase = await createSupabaseServerClient();
  const email = (await getSessionEmail()) || "";
  const today = todayISO();

  const [boards, fieldsRes, overdueActionsRes, obligationsRes, pipelineRes, fundingRes, spendRes, live] = await Promise.all([
    getBoards(),
    supabase.from("ops_fields").select("board_id,key,type,required,position").order("position", { ascending: true }),
    supabase
      .from("ops_items")
      .select("id,board_id,stage,next_action,next_action_date,data,updated_at")
      .is("deleted_at", null)
      .not("next_action_date", "is", null)
      .lt("next_action_date", today)
      .order("next_action_date", { ascending: true }),
    supabase.from("ops_items").select("id,board_id,stage,data,updated_at").eq("board_id", "obligations").is("deleted_at", null),
    supabase.from("ops_items").select("id,board_id,stage,data,updated_at").eq("board_id", "pipeline").is("deleted_at", null),
    supabase.from("ops_settings").select("value").eq("key", "funding_total_pence").maybeSingle(),
    supabase.from("ops_expenses").select("amount_pence").is("deleted_at", null),
    liveCounts(email),
  ]);

  const boardName = (id: string) => boards.find((b) => b.id === id)?.name ?? id;
  const fieldsByBoard = new Map<string, OpsField[]>();
  for (const f of (fieldsRes.data ?? []) as unknown as OpsField[]) {
    const list = fieldsByBoard.get(f.board_id) ?? [];
    list.push(f);
    fieldsByBoard.set(f.board_id, list);
  }
  const titleFor = (item: OpsItem) => String(itemValue(item, primaryFieldKey(fieldsByBoard.get(item.board_id) ?? [])) ?? "Untitled");

  // Overdue: obligations past their date first (missing one risks repayment), then next actions.
  const obligations = (obligationsRes.data ?? []) as unknown as OpsItem[];
  const openObligation = (o: OpsItem) => typeof o.data?.due_date === "string" && o.stage !== "Complete";
  type Due = { item: OpsItem; date: string; label: string; kind: string };
  const overdue: Due[] = [
    ...obligations
      .filter((o) => openObligation(o) && String(o.data.due_date) < today)
      .map((item) => ({ item, date: String(item.data.due_date), label: String(item.data.obligation ?? titleFor(item)), kind: "Obligation" })),
    ...((overdueActionsRes.data ?? []) as unknown as OpsItem[]).map((item) => ({
      item,
      date: String(item.next_action_date ?? ""),
      label: item.next_action ?? titleFor(item),
      kind: boardName(item.board_id),
    })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  const upcoming: Due[] = [
    ...obligations
      .filter((o) => openObligation(o) && String(o.data.due_date) >= today)
      .map((item) => ({ item, date: String(item.data.due_date), label: String(item.data.obligation ?? titleFor(item)), kind: "Obligation" })),
    ...((pipelineRes.data ?? []) as unknown as OpsItem[]).flatMap((p) => {
      const rows: Due[] = [];
      const deadline = p.data?.application_deadline;
      const pitch = p.data?.pitch_date;
      if (typeof deadline === "string" && deadline >= today) rows.push({ item: p, date: deadline, label: `${titleFor(p)}: application deadline`, kind: "Funding" });
      if (typeof pitch === "string" && pitch >= today) rows.push({ item: p, date: pitch, label: `${titleFor(p)}: pitch`, kind: "Funding" });
      return rows;
    }),
  ]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 8);

  const fundingPence = Number(fundingRes.data?.value ?? 0) || 0;
  const spentPence = ((spendRes.data ?? []) as Array<{ amount_pence: number }>).reduce((sum, e) => sum + Number(e.amount_pence || 0), 0);
  const leftPence = fundingPence - spentPence;

  return (
    <div className="space-y-8">
      <PageHeading title="Today">
        {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/London" }).replace(",", "")}
      </PageHeading>

      <section aria-label="Needs you" className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 xl:grid-cols-4">
        <Tile
          href="/ops/money"
          label="Money left"
          value={formatPence(leftPence)}
          tone={leftPence < 0 ? "red" : "forest"}
          note={`${formatPence(spentPence)} spent of ${formatPence(fundingPence)}`}
        />
        <Tile
          href={DUE.href}
          label="Overdue"
          value={String(overdue.length)}
          tone={overdue.length ? "pink" : "white"}
          note={overdue.length ? "Past their date" : "Nothing past its date"}
        />
        <Tile
          href="/ops/instructors"
          label="Applications waiting"
          value={live ? String(live.pending) : "–"}
          tone={live?.pending ? "pink" : "white"}
          note={live ? `${live.awaitingPayment} approved, awaiting payment` : "Not connected to the API"}
        />
        <Tile
          href="/ops/organisations"
          label="Schools"
          value={live ? String(live.schools) : "–"}
          tone="white"
          note={live ? "Active on Newdryve" : "Not connected to the API"}
        />
      </section>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card aria-labelledby="overdue-heading">
          <CardHeader
            id="overdue-heading"
            title="Overdue"
            action={
              <Link href={DUE.href} className="inline-flex min-h-11 items-center gap-1 text-[15px] font-semibold underline underline-offset-4">
                Everything due
              </Link>
            }
          />
          {overdue.length === 0 ? (
            <EmptyCopy icon="check" title="Nothing overdue" />
          ) : (
            <ul className="mt-2">
              {overdue.slice(0, 8).map((r, idx) => (
                <DueRow key={`${r.item.id}-${idx}`} due={r} first={idx === 0} late />
              ))}
            </ul>
          )}
          {overdue.length > 8 && <p className="border-t-[1.5px] border-line pt-3 text-sm text-fg2">And {overdue.length - 8} more in Everything due</p>}
        </Card>

        <Card aria-labelledby="upcoming-heading">
          <div className="flex min-h-11 items-center">
            <CardHeader id="upcoming-heading" title="Coming up" />
          </div>
          {upcoming.length === 0 ? (
            <EmptyCopy icon="calendar" title="Nothing dated yet" body="Obligations and funding dates show here, soonest first." />
          ) : (
            <ul className="mt-2">
              {upcoming.map((r, idx) => (
                <DueRow key={`${r.item.id}-${idx}`} due={r} first={idx === 0} />
              ))}
            </ul>
          )}
        </Card>
      </div>

      <section aria-labelledby="map-heading">
        <h2 id="map-heading" className="font-heading text-xl leading-tight tracking-[-0.02em]">
          Where things are
        </h2>
        <ul className="mt-2 grid gap-x-8 md:grid-cols-2">
          {[...RUN_SECTIONS, OUTREACH, ...TEAM_SECTIONS].map((s) => (
            <MapRow key={s.href} section={s} />
          ))}
        </ul>
      </section>
    </div>
  );
}

function DueRow({ due, first, late = false }: { due: { item: OpsItem; date: string; label: string; kind: string }; first: boolean; late?: boolean }) {
  return (
    <li>
      <Link href={boardHref(due.item.board_id)} className="block rounded-inner hover:opacity-80">
        <Row
          first={first}
          title={due.label || "Untitled"}
          sub={due.kind}
          right={late ? <StatusPill tone="pink" label={`Due ${dayLabel(due.date)}`} /> : dayLabel(due.date)}
        />
      </Link>
    </li>
  );
}

function Tile({ href, label, value, note, tone }: { href: string; label: string; value: string; note: string; tone: CardTone }) {
  const quiet = tone === "forest" ? "text-on-primary-muted" : tone === "red" ? "text-red-ink" : "text-fg2";
  return (
    <Link href={href} className="block rounded-tile hover:opacity-90">
      <Card as="div" tone={tone} radius="tile" pad="p-4" className="h-full">
        <p className={`text-[15px] font-semibold ${quiet}`}>{label}</p>
        <p className="mt-2 font-heading text-[32px] leading-[36px] tracking-[-0.025em] [overflow-wrap:anywhere]">{value}</p>
        <p className={`mt-1 text-sm ${quiet}`}>{note}</p>
      </Card>
    </Link>
  );
}

function MapRow({ section }: { section: OpsSection }) {
  return (
    <li className="border-t-[1.5px] border-line">
      <Link href={section.href} className="flex min-h-14 items-center gap-3 rounded-inner py-3 hover:opacity-80">
        <Icon name={section.icon} size={20} className="text-fg2" />
        <span className="min-w-0 flex-1">
          <span className="block text-base font-semibold">{section.label}</span>
          <span className="block text-sm text-fg2">{section.blurb}</span>
        </span>
        <Icon name="chevron" size={18} className="text-fg3" />
      </Link>
    </li>
  );
}
