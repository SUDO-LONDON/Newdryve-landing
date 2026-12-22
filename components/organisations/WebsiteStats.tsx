import WebsiteVisitsChart from "@/components/organisations/WebsiteVisitsChart";
import { Card, CardHeader, EmptyCopy, Stat } from "@/components/organisations/ui";
import { longDate, time } from "@/lib/organisations/format";
import { number, pageName, plural, versus, type SiteStats, type StatsPeriod } from "@/lib/organisations/site-stats";

/** A ranked list: each row's visits, and a bar of its share of the biggest. */
function Ranked({ title, rows, empty }: { title: string; rows: Array<{ key: string; name: string; visits: number }>; empty: string }) {
  const most = Math.max(1, ...rows.map((r) => r.visits));
  return (
    <Card>
      <CardHeader title={title} note="Visits" />
      {rows.length ? (
        <ul className="mt-4 space-y-4">
          {rows.map((r) => (
            <li key={r.key}>
              <div className="flex items-baseline justify-between gap-4 text-[15px] leading-[21px]">
                <span className="min-w-0 [overflow-wrap:anywhere]">{r.name}</span>
                <span className="shrink-0 font-semibold tabular-nums">{number(r.visits)}</span>
              </div>
              <div aria-hidden="true" className="mt-1.5 h-2 rounded-r-[4px] bg-primary" style={{ width: `max(4px, ${(r.visits / most) * 100}%)` }} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm leading-5 text-fg2">{empty}</p>
      )}
    </Card>
  );
}

/** What people did on the school's website, for its admin. */
export default function WebsiteStats({ stats, days }: { stats: SiteStats; days: StatsPeriod }) {
  const { actions, previous } = stats;
  if (!stats.visits) {
    return (
      <Card as="div">
        <EmptyCopy
          icon="trending"
          title={stats.since ? `No visits in the last ${days} days` : "No visits counted yet"}
          body={stats.since ? "Try a longer time above." : "Visits to your website appear here within a few minutes."}
        />
      </Card>
    );
  }
  return (
    <div className="space-y-6">
      {stats.since && stats.since > stats.from ? (
        <p className="text-sm leading-5 text-fg2">Counting began on {longDate(stats.since)}, so the days before that are empty.</p>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <Stat value={number(stats.visits)} label="Visits" sub={versus(stats.visits, previous?.visits, days)} />
        <Stat value={number(stats.views)} label="Pages viewed" sub={versus(stats.views, previous?.views, days)} />
      </div>
      <Card>
        <CardHeader title="Visits per day" />
        <div className="mt-3">
          <WebsiteVisitsChart key={days} days={stats.days} />
        </div>
      </Card>
      <section aria-labelledby="website-actions">
        <h2 id="website-actions" className="font-heading text-xl leading-tight tracking-[-0.02em]">What people did</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-5">
          <Stat value={number(actions.book)} label="Tapped to book" />
          <Stat value={number(actions.call)} label="Tapped to call" />
          <Stat value={number(actions.messages)} label="Messages sent" />
          <Stat value={number(actions.checkouts)} label="Went to pay" />
          <Stat value={number(actions.orders)} label="Orders paid" />
        </div>
      </section>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Ranked title="Where they came from" rows={stats.sources.map((s) => ({ key: s.name, ...s }))} empty="Nothing to show yet." />
        <Ranked title="Most visited pages" rows={stats.pages.map((p) => ({ key: p.path, name: pageName(p.path), visits: p.visits }))} empty="Nothing to show yet." />
      </div>
      <p className="max-w-3xl text-sm leading-5 text-fg2">
        {stats.devices.length ? `${stats.devices.map((d) => `${d.name}: ${plural(d.visits, "visit")}`).join(". ")}. ` : ""}
        Someone who comes back later counts as a new visit. Some people block counting, so the real numbers are a little higher. Your orders and messages are all in Website enquiries. Updated at {time(stats.updated_at)}.
      </p>
    </div>
  );
}
