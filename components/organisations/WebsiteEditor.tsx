"use client";

import { useEffect, useMemo, useState } from "react";
import { apiError, readJson } from "@/lib/organisations/http";
import {
  SITE_DATES_MAX,
  SITE_POSTCODES_MAX,
  contentFromDraft,
  dateKey,
  draftOf,
  isCalendarDate,
  labelKey,
  parsePostcodes,
  parsePounds,
  poundsText,
  priceKey,
  savedAt,
  siteClock,
  siteDate,
  siteLink,
  sortPostcodes,
  type SchoolSite,
  type SiteArea,
  type SiteDraft,
  type SiteEvent,
  type SiteEventDate,
  type SitePriceList,
  type SiteResponse,
} from "@/lib/organisations/site";
import { Card, CardHeader, Checkbox, Field, Notice, Pill, StatusPill } from "@/components/organisations/ui";

const SITE_API = "/organisations/api/desk/site";
const LEAVE_QUESTION = "You have changes you have not saved. Leave without saving them?";

export interface WebsiteEditorProps {
  site: SchoolSite;
  /** Today in London, YYYY-MM-DD, from the server so both renders agree on what is past. */
  today: string;
}

/**
 * The school's website, for its admin: the prices, the dates each event runs
 * and the postcode districts of each area. Everything is changed on the page
 * and sent together by the one Save button; the website shows it within a
 * minute. Which lists, rows, events and areas exist is the website's own
 * structure and is not changed here.
 */
export default function WebsiteEditor({ site, today }: WebsiteEditorProps) {
  const [stored, setStored] = useState<SchoolSite>(site);
  const [draft, setDraft] = useState<SiteDraft>(() => draftOf(site.content));
  const [busy, setBusy] = useState<"save" | "reload" | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  /** Someone else saved first (409): this page's copy is out of date. */
  const [stale, setStale] = useState(false);
  /** Problems are shown once Save has been pressed, and price boxes once left. */
  const [checked, setChecked] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const { content, problems } = useMemo(() => contentFromDraft(stored.content, draft), [stored, draft]);
  const dirty = useMemo(
    () => problems.length > 0 || JSON.stringify(content) !== JSON.stringify(contentFromDraft(stored.content, draftOf(stored.content)).content),
    [content, problems, stored]
  );
  const problemAt = (key: string) => problems.find((p) => p.at === key)?.message ?? null;

  // Leaving with unsaved changes: the browser asks on closing or reloading the
  // tab, and a link to another portal page asks first too.
  useEffect(() => {
    if (!dirty) return;
    const onUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.("a[href]");
      if (!link || link.getAttribute("target") === "_blank" || link.getAttribute("href")?.startsWith("#")) return;
      if (!window.confirm(LEAVE_QUESTION)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);

  function take(next: SchoolSite) {
    setStored(next);
    setDraft(draftOf(next.content));
    setTouched({});
    setChecked(false);
    setStale(false);
  }

  const edit = (change: (d: SiteDraft) => SiteDraft) => {
    setMessage(null);
    setDraft(change);
  };

  async function save() {
    setChecked(true);
    if (problems.length) {
      setMessage({ ok: false, text: problems.length === 1 ? problems[0]!.message : `${problems.length} things need putting right before saving. They are marked below.` });
      return;
    }
    setMessage(null);
    setBusy("save");
    try {
      const res = await fetch(SITE_API, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ content, updated_at: stored.updated_at }),
      });
      const json = await readJson(res);
      if (!res.ok) {
        const error = apiError(json, res.status, "Could not save your website.");
        if (res.status === 409 || error.code === "site_changed") setStale(true);
        else setMessage({ ok: false, text: error.message });
        return;
      }
      const saved = (json as SiteResponse | null)?.site;
      if (!saved) throw new Error("Could not save your website.");
      take(saved);
      setMessage({ ok: true, text: "Saved. Your website shows the change within a minute." });
    } catch (cause) {
      setMessage({ ok: false, text: cause instanceof TypeError ? "Could not reach the server. Check your connection." : cause instanceof Error ? cause.message : "Could not save your website." });
    } finally {
      setBusy(null);
    }
  }

  async function reload() {
    setMessage(null);
    setBusy("reload");
    try {
      const res = await fetch(SITE_API, { cache: "no-store" });
      const json = await readJson(res);
      if (!res.ok) throw new Error(apiError(json, res.status, "Could not load your website.").message);
      const latest = (json as SiteResponse | null)?.site;
      if (!latest) throw new Error("Could not load your website.");
      take(latest);
    } catch (cause) {
      setMessage({ ok: false, text: cause instanceof TypeError ? "Could not reach the server. Check your connection." : cause instanceof Error ? cause.message : "Could not load your website." });
    } finally {
      setBusy(null);
    }
  }

  const link = siteLink(stored.url);
  const when = savedAt(stored.updated_at);
  const { priceLists = [], events = [], areas = [] } = stored.content;

  return (
    <div className="space-y-6">
      <p className="text-[15px] leading-[22px] text-fg2">
        {link ? (
          <>
            <a href={link.href} target="_blank" rel="noopener noreferrer" className="font-semibold text-fg1 underline underline-offset-4">
              {link.label}
            </a>
            {when ? " · " : ""}
          </>
        ) : null}
        {when ? `Last saved ${when}${stored.updated_by?.name ? ` by ${stored.updated_by.name}` : ""}` : null}
      </p>

      {priceLists.length ? (
        <Card aria-labelledby="site-prices" pad="p-5 sm:p-6">
          <CardHeader id="site-prices" title="Prices" />
          <p className="mt-1 max-w-2xl text-[15px] leading-[22px] text-fg2">
            Type a price in pounds, like 40 or 40.50. Leave a box empty if you do not offer that one, and your website leaves it out.
          </p>
          <div className="mt-5 space-y-8">
            {priceLists.map((list) => (
              <PriceTable
                key={list.id}
                list={list}
                draft={draft}
                show={(key) => checked || Boolean(touched[key])}
                problemAt={problemAt}
                onChange={(key, text) => edit((d) => ({ ...d, prices: { ...d.prices, [key]: text } }))}
                onLabel={(text) => edit((d) => ({ ...d, labels: { ...d.labels, [list.id]: text } }))}
                onLeave={(key) => {
                  setTouched((t) => ({ ...t, [key]: true }));
                  // A good price is tidied to "£40.00" once its box is left.
                  const parsed = parsePounds(draft.prices[key] ?? "");
                  if (parsed.ok && poundsText(parsed.pence) !== draft.prices[key]) setDraft((d) => ({ ...d, prices: { ...d.prices, [key]: poundsText(parsed.pence) } }));
                }}
              />
            ))}
          </div>
        </Card>
      ) : null}

      {events.length ? (
        <Card aria-labelledby="site-dates" pad="p-5 sm:p-6">
          <CardHeader id="site-dates" title="Dates" />
          <p className="mt-1 max-w-2xl text-[15px] leading-[22px] text-fg2">
            The dates each event runs, and the start times offered on each date. Untick a time that is full or not running.
          </p>
          <div className="mt-5 space-y-8">
            {events.map((event) => (
              <EventDates
                key={event.id}
                event={event}
                dates={draft.dates[event.id] ?? []}
                today={today}
                problemAt={(key) => (checked ? problemAt(key) : null)}
                onChange={(dates) => edit((d) => ({ ...d, dates: { ...d.dates, [event.id]: dates } }))}
              />
            ))}
          </div>
        </Card>
      ) : null}

      {areas.length ? (
        <Card aria-labelledby="site-areas" pad="p-5 sm:p-6">
          <CardHeader id="site-areas" title="Areas" />
          <p className="mt-1 max-w-2xl text-[15px] leading-[22px] text-fg2">
            The postcode districts you cover: the first half of a postcode, like NR1. Press a district to take it off.
          </p>
          <div className="mt-5 space-y-8">
            {areas.map((area) => (
              <AreaPostcodes
                key={area.id}
                area={area}
                postcodes={draft.postcodes[area.id] ?? []}
                problem={checked ? problemAt(`area:${area.id}`) : null}
                onChange={(postcodes) => edit((d) => ({ ...d, postcodes: { ...d.postcodes, [area.id]: postcodes } }))}
              />
            ))}
          </div>
        </Card>
      ) : null}

      <div className="sticky bottom-0 z-10 -mx-4 space-y-3 border-t-[1.5px] border-line bg-paper px-4 py-3 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        {stale ? (
          <Notice tone="amber" icon="alert" role="alert" title="Someone else saved changes first">
            <p>Your changes were not saved. Load the latest version, then make your changes again.</p>
            <div className="pt-2">
              <Pill variant="secondary" small onClick={reload} disabled={busy !== null} busy={busy === "reload"}>
                {busy === "reload" ? "Loading…" : "Load the latest"}
              </Pill>
            </div>
          </Notice>
        ) : message ? (
          message.ok ? (
            <Notice tone="mint" icon="check" role="status">{message.text}</Notice>
          ) : (
            <Notice tone="red" icon="alert">{message.text}</Notice>
          )
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          <Pill onClick={save} disabled={!dirty || stale || busy !== null} busy={busy === "save"}>
            {busy === "save" ? "Saving…" : "Save changes"}
          </Pill>
          {dirty && !stale ? (
            <>
              <Pill variant="secondary" onClick={() => { setMessage(null); take(stored); }} disabled={busy !== null}>
                Undo changes
              </Pill>
              <p className="text-sm text-fg2">You have changes that are not saved yet.</p>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function SubHeading({ title, note }: { title: string; note?: string }) {
  return (
    <div>
      <h3 className="text-base font-semibold">{title}</h3>
      {note ? <p className="mt-0.5 max-w-2xl text-sm leading-5 text-fg2">{note}</p> : null}
    </div>
  );
}

/** One price list: a table on a laptop, and on a phone each row as its own block with the column named beside each box. */
function PriceTable({
  list,
  draft,
  show,
  problemAt,
  onChange,
  onLeave,
  onLabel,
}: {
  list: SitePriceList;
  draft: SiteDraft;
  show: (key: string) => boolean;
  problemAt: (key: string) => string | null;
  onChange: (key: string, text: string) => void;
  onLeave: (key: string) => void;
  onLabel: (text: string) => void;
}) {
  return (
    <div>
      <SubHeading title={list.title} note={list.note} />
      {typeof list.label === "string" ? (
        <Field
          className="mt-3 max-w-sm"
          label="Name on your website"
          aria-label={`${list.title}: name on your website`}
          help="Shown where your website lets people switch between price lists. Leave it empty to show no name."
          autoComplete="off"
          maxLength={60}
          value={draft.labels[list.id] ?? ""}
          error={show(labelKey(list.id)) ? problemAt(labelKey(list.id)) : null}
          onChange={(e) => onLabel(e.target.value)}
        />
      ) : null}
      <div className="mt-3 overflow-x-auto">
        <table className="block w-full border-collapse text-left sm:table">
          <thead className="hidden sm:table-header-group">
            <tr>
              <td className="py-2 pr-3" />
              {list.columns.map((column) => (
                <th key={column.id} scope="col" className="min-w-32 px-1.5 py-2 align-bottom text-sm font-semibold text-fg2">
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="block sm:table-row-group">
            {list.rows.map((row) => (
              <tr key={row.id} className="block border-t-[1.5px] border-line py-3 sm:table-row sm:py-0">
                <th scope="row" className="block pb-2 text-[15px] font-semibold sm:table-cell sm:min-w-44 sm:py-2 sm:pr-3 sm:align-middle">
                  {row.label}
                </th>
                {list.columns.map((column) => {
                  const key = priceKey(list.id, row.id, column.id);
                  return (
                    <td key={column.id} className="flex items-start justify-between gap-3 py-1 sm:table-cell sm:px-1.5 sm:py-2 sm:align-top">
                      <span aria-hidden className="min-w-0 flex-1 pt-2.5 text-sm text-fg2 sm:hidden">
                        {column.label}
                      </span>
                      <Field
                        compact
                        className="w-32 shrink-0 sm:w-auto"
                        label={`${list.title}: ${row.label}, ${column.label} (£)`}
                        placeholder="Not offered"
                        inputMode="decimal"
                        autoComplete="off"
                        value={draft.prices[key] ?? ""}
                        error={show(key) ? problemAt(key) : null}
                        onChange={(e) => onChange(key, e.target.value)}
                        onBlur={() => onLeave(key)}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** One event's dates: the allowed start times ticked on or off for each, a date added, a date removed. */
function EventDates({
  event,
  dates,
  today,
  problemAt,
  onChange,
}: {
  event: SiteEvent;
  dates: SiteEventDate[];
  today: string;
  problemAt: (key: string) => string | null;
  onChange: (dates: SiteEventDate[]) => void;
}) {
  const [adding, setAdding] = useState("");
  const [error, setError] = useState<string | null>(null);
  const sorted = [...dates].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

  function add(e: React.FormEvent) {
    e.preventDefault();
    if (!isCalendarDate(adding)) return setError("Choose a date first.");
    if (dates.some((d) => d.date === adding)) return setError(`${siteDate(adding)} is already listed.`);
    if (dates.length >= SITE_DATES_MAX) return setError(`${event.title} can have ${SITE_DATES_MAX} dates at most. Remove a past one first.`);
    setError(null);
    setAdding("");
    // A new date starts with every start time on.
    onChange([...dates, { date: adding, times: [...event.times] }]);
  }

  const toggle = (date: string, time: string) =>
    onChange(dates.map((d) => (d.date !== date ? d : { ...d, times: d.times.includes(time) ? d.times.filter((t) => t !== time) : [...d.times, time] })));

  return (
    <div>
      <SubHeading title={event.title} note={event.note} />
      {sorted.length ? (
        <ul className="mt-3 divide-y-[1.5px] divide-line rounded-tile border-[1.5px] border-line">
          {sorted.map((entry) => {
            const label = siteDate(entry.date);
            const past = entry.date < today;
            const problem = problemAt(dateKey(event.id, entry.date));
            return (
              <li key={entry.date} className="px-4 py-2">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                  <p className={`flex min-w-36 items-center gap-2 text-base font-semibold ${past ? "text-fg3" : ""}`}>
                    <span>{label}</span>
                    {past ? <StatusPill label="Past" tone="grey" /> : null}
                  </p>
                  <fieldset className={`flex flex-1 flex-wrap gap-x-5 ${past ? "text-fg3" : ""}`}>
                    <legend className="sr-only">Start times on {label}</legend>
                    {event.times.map((time) => (
                      <Checkbox
                        key={time}
                        label={
                          <>
                            {siteClock(time)}
                            <span className="sr-only"> on {label}</span>
                          </>
                        }
                        checked={entry.times.includes(time)}
                        onChange={() => toggle(entry.date, time)}
                      />
                    ))}
                  </fieldset>
                  <Pill variant="danger" small aria-label={`Remove ${label}`} onClick={() => onChange(dates.filter((d) => d.date !== entry.date))}>
                    Remove
                  </Pill>
                </div>
                {problem ? <p role="alert" className="pb-1 text-sm text-red-ink">{problem}</p> : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-3 text-[15px] leading-[22px] text-fg2">No dates yet. Your website says there are none coming up.</p>
      )}
      <form onSubmit={add} className="mt-3 flex flex-wrap items-start gap-3">
        <Field
          className="w-full max-w-60"
          label={`Add a date to ${event.title}`}
          type="date"
          min="2000-01-01"
          max="2099-12-31"
          value={adding}
          error={error}
          onChange={(e) => {
            setAdding(e.target.value);
            setError(null);
          }}
        />
        <Pill type="submit" variant="secondary" className="mt-[30px]">
          Add date
        </Pill>
      </form>
    </div>
  );
}

/** One area's postcode districts: each a button that takes it off, and a box to add one or several. */
function AreaPostcodes({
  area,
  postcodes,
  problem,
  onChange,
}: {
  area: SiteArea;
  postcodes: string[];
  problem: string | null;
  onChange: (postcodes: string[]) => void;
}) {
  const [adding, setAdding] = useState("");
  const [error, setError] = useState<string | null>(null);
  const sorted = sortPostcodes(postcodes);

  function add(e: React.FormEvent) {
    e.preventDefault();
    const { valid, invalid } = parsePostcodes(adding);
    if (!valid.length && !invalid.length) return setError("Type a postcode district first, like NR1.");
    const fresh = valid.filter((code) => !postcodes.includes(code));
    if (postcodes.length + fresh.length > SITE_POSTCODES_MAX) return setError(`${area.title} can have ${SITE_POSTCODES_MAX} postcode districts at most.`);
    if (fresh.length) onChange(sortPostcodes([...postcodes, ...fresh]));
    // What could not be added stays in the box to be put right.
    setAdding(invalid.join(", "));
    if (invalid.length) {
      setError(
        `${invalid.join(", ")} ${invalid.length === 1 ? "is not a postcode district" : "are not postcode districts"}, so ${invalid.length === 1 ? "it was" : "they were"} not added. Use the first half of a postcode, like NR1 or NR13.`
      );
    } else if (!fresh.length) {
      setError(`${valid.join(", ")} ${valid.length === 1 ? "is" : "are"} already listed.`);
    } else {
      setError(null);
    }
  }

  return (
    <div>
      <SubHeading title={area.title} note={area.note} />
      {sorted.length ? (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label={`${area.title} postcode districts`}>
          {sorted.map((code) => (
            <li key={code}>
              <Pill
                variant="secondary"
                small
                icon="x"
                aria-label={`Remove ${code} from ${area.title}`}
                title={`Remove ${code}`}
                onClick={() => onChange(postcodes.filter((c) => c !== code))}
              >
                {code}
              </Pill>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-[15px] leading-[22px] text-fg2">No districts yet.</p>
      )}
      {problem ? <p role="alert" className="mt-2 text-sm text-red-ink">{problem}</p> : null}
      <form onSubmit={add} className="mt-3 flex flex-wrap items-start gap-3">
        <Field
          className="w-full max-w-sm"
          label={`Add to ${area.title}`}
          value={adding}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          error={error}
          help="One or several, with commas or spaces between: NR1, NR2, NR13"
          onChange={(e) => {
            setAdding(e.target.value);
            setError(null);
          }}
        />
        <Pill type="submit" variant="secondary" className="mt-[30px]">
          Add
        </Pill>
      </form>
    </div>
  );
}
