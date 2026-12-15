"use client";

import { useState } from "react";
import { apiError, readJson } from "@/lib/organisations/http";
import {
  LESSON_TIMES,
  PACKAGE_AREAS_MAX,
  PACKAGE_CATEGORIES,
  PACKAGE_MAX_MONTHS,
  PACKAGE_NAME_MAX,
  describePackage,
  draftFromPackage,
  emptyPackageDraft,
  packageInputFromDraft,
  packagePatch,
  packagesByCategory,
  type LessonTime,
  type PackageCategory,
  type PackageDraft,
  type SchoolPackage,
  type Transmission,
} from "@/lib/organisations/packages";
import { hourly } from "@/lib/organisations/promotions";
import PackageAreas from "@/components/organisations/PackageAreas";
import { Card, CardHeader, Checkbox, Field, Notice, Pill, Select, StatusPill } from "@/components/organisations/ui";

export interface PackagesPanelProps {
  organisationId: string;
  packages: SchoolPackage[];
}

/**
 * What the school sells: the list its office picks from in WhatsApp when a
 * caller has paid. Add a package, change one, or take one off sale. Nothing a
 * learner already bought changes: their hours are a copy made at the sale.
 */
export default function PackagesPanel({ organisationId, packages }: PackagesPanelProps) {
  const [items, setItems] = useState<SchoolPackage[]>(packages);
  /** The package being edited, "new" for a new one, or null with the form shut. */
  const [editing, setEditing] = useState<string | "new" | null>(packages.length ? null : "new");
  const [draft, setDraft] = useState<PackageDraft>(emptyPackageDraft);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function send(url: string, method: "POST" | "PATCH", body: Record<string, unknown>, fallback: string): Promise<SchoolPackage> {
    const res = await fetch(url, {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ organisation_id: organisationId, ...body }),
    });
    const json = await readJson(res);
    if (!res.ok) throw new Error(apiError(json, res.status, fallback).message);
    const saved = (json as { package?: SchoolPackage } | null)?.package;
    if (!saved) throw new Error(fallback);
    return saved;
  }

  function keep(saved: SchoolPackage) {
    setItems((list) => (list.some((p) => p.id === saved.id) ? list.map((p) => (p.id === saved.id ? saved : p)) : [...list, saved]));
  }

  function open(target: SchoolPackage | "new") {
    setMessage(null);
    setEditing(target === "new" ? "new" : target.id);
    setDraft(target === "new" ? emptyPackageDraft() : draftFromPackage(target));
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setMessage(null);
    const checked = packageInputFromDraft(draft);
    if (!checked.ok) {
      setMessage({ ok: false, text: checked.error });
      return;
    }
    const current = editing && editing !== "new" ? items.find((p) => p.id === editing) : null;
    setBusy("save");
    try {
      if (current) {
        const patch = packagePatch(current, checked.input);
        if (!Object.keys(patch).length) {
          setMessage({ ok: false, text: "Nothing has changed." });
          return;
        }
        keep(await send(`/organisations/api/packages/${current.id}`, "PATCH", patch, "Could not save the package."));
        setMessage({ ok: true, text: "Saved. Learners who already bought it keep the hours they bought." });
      } else {
        keep(await send("/organisations/api/packages", "POST", { ...checked.input }, "Could not add the package."));
        setMessage({ ok: true, text: "Added. Your office can pick it in WhatsApp the next time a caller has paid for it." });
      }
      setEditing(null);
    } catch (cause) {
      setMessage({ ok: false, text: cause instanceof Error ? cause.message : "Could not save the package." });
    } finally {
      setBusy(null);
    }
  }

  async function setOnSale(pkg: SchoolPackage, onSale: boolean) {
    setMessage(null);
    setBusy(pkg.id);
    try {
      keep(await send(`/organisations/api/packages/${pkg.id}`, "PATCH", { is_active: onSale }, "Could not change the package."));
      setMessage({
        ok: true,
        text: onSale
          ? `${pkg.name} is back on sale.`
          : `${pkg.name} is off sale. Learners who already bought it keep their hours.`,
      });
    } catch (cause) {
      setMessage({ ok: false, text: cause instanceof Error ? cause.message : "Could not change the package." });
    } finally {
      setBusy(null);
    }
  }

  const toggleTime = (time: LessonTime) =>
    setDraft((d) => ({ ...d, lesson_times: d.lesson_times.includes(time) ? d.lesson_times.filter((t) => t !== time) : [...d.lesson_times, time] }));
  const groups = packagesByCategory(items);
  const editingExisting = editing && editing !== "new" ? items.find((p) => p.id === editing) : null;

  return (
    <Card aria-labelledby="packages-heading" pad="p-5 sm:p-6">
      <CardHeader
        id="packages-heading"
        title="What you sell"
        action={
          editing === null ? (
            <Pill variant="secondary" small onClick={() => open("new")}>
              Add a package
            </Pill>
          ) : undefined
        }
      />
      <p className="mt-1 max-w-2xl text-[15px] leading-[22px] text-fg2">
        When a caller has already paid you, your office picks the package in WhatsApp. Their lessons then come out of
        those hours and they are not asked for a card. You take the payment yourself; Newdryve never charges for a
        package.
      </p>

      {message ? (
        <div className="mt-4">
          {message.ok ? (
            <Notice tone="mint" icon="check" role="status">{message.text}</Notice>
          ) : (
            <Notice tone="red" icon="alert">{message.text}</Notice>
          )}
        </div>
      ) : null}

      {editing !== null ? (
        <form
          onSubmit={save}
          aria-label={editingExisting ? `Change ${editingExisting.name}` : "Add a package"}
          className="mt-4 grid gap-4 rounded-tile bg-grey p-4 sm:grid-cols-2"
        >
          <Select label="Kind" value={draft.category} onChange={(e) => setDraft((d) => ({ ...d, category: e.target.value as PackageCategory }))}>
            {PACKAGE_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </Select>
          <Field
            label="Name"
            value={draft.name}
            maxLength={PACKAGE_NAME_MAX}
            placeholder="10 hours intro daytime"
            onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
          />
          <Field
            label="Hours"
            inputMode="decimal"
            value={draft.hours}
            placeholder="10"
            onChange={(e) => setDraft((d) => ({ ...d, hours: e.target.value }))}
          />
          <Select label="Car" value={draft.transmission} onChange={(e) => setDraft((d) => ({ ...d, transmission: e.target.value as "" | Transmission }))}>
            <option value="">Either</option>
            <option value="manual">Manual</option>
            <option value="auto">Automatic</option>
          </Select>
          <fieldset className="sm:col-span-2">
            <legend className="text-[15px] font-semibold">When the lessons can be</legend>
            <div className="mt-1 flex flex-wrap gap-x-5">
              {LESSON_TIMES.map((t) => (
                <Checkbox key={t.value} label={t.label} checked={draft.lesson_times.includes(t.value)} onChange={() => toggleTime(t.value)} />
              ))}
            </div>
            <p className="text-sm text-fg2">Tick none for any time. A daytime package only pays for weekday lessons before 5pm.</p>
          </fieldset>
          <Field
            label="Price (£, optional)"
            inputMode="decimal"
            value={draft.price}
            placeholder="430"
            onChange={(e) => setDraft((d) => ({ ...d, price: e.target.value }))}
            help="For your own records. Learners never see it and Newdryve never charges it."
          />
          <Field
            label="Hours last (months)"
            type="number"
            inputMode="numeric"
            min={1}
            max={PACKAGE_MAX_MONTHS}
            step={1}
            value={draft.valid_months}
            onChange={(e) => setDraft((d) => ({ ...d, valid_months: e.target.value }))}
          />
          <div className="sm:col-span-2">
            <Field
              label="Postcodes (optional)"
              value={draft.postcode_areas}
              maxLength={PACKAGE_AREAS_MAX}
              placeholder="NR1 to NR7, NR13"
              onChange={(e) => setDraft((d) => ({ ...d, postcode_areas: e.target.value }))}
              help="Where you sell it, so your office picks the right one. Newdryve does not check a learner's postcode against it."
            />
          </div>
          <div className="flex flex-wrap gap-3 sm:col-span-2">
            <Pill type="submit" disabled={busy !== null} busy={busy === "save"}>
              {busy === "save" ? "Saving…" : editingExisting ? "Save changes" : "Add package"}
            </Pill>
            {items.length ? (
              <Pill variant="secondary" onClick={() => setEditing(null)} disabled={busy !== null}>
                Cancel
              </Pill>
            ) : null}
          </div>
        </form>
      ) : null}

      {groups.length ? (
        <div className="mt-5 space-y-5">
          {groups.map((group) => (
            <div key={group.category}>
              <h3 className="text-[15px] font-semibold text-fg2">{group.label}</h3>
              <ul className="mt-2 divide-y-[1.5px] divide-line rounded-tile border-[1.5px] border-line">
                {group.packages.map((pkg) => (
                  <li key={pkg.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-base font-semibold">
                        <span>{pkg.name}</span>
                        {pkg.is_active ? null : <StatusPill label="Off sale" tone="grey" />}
                      </p>
                      <p className="mt-0.5 text-sm text-fg2">
                        {describePackage(pkg)}
                        {pkg.price_pence === null ? "" : ` · ${hourly(pkg.price_pence)}`}
                      </p>
                      <PackageAreas areas={pkg.postcode_areas} />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Pill variant="secondary" small onClick={() => open(pkg)} disabled={busy !== null} aria-label={`Change ${pkg.name}`}>
                        Change
                      </Pill>
                      <Pill
                        variant="secondary"
                        small
                        onClick={() => setOnSale(pkg, !pkg.is_active)}
                        disabled={busy !== null}
                        busy={busy === pkg.id}
                        aria-label={pkg.is_active ? `Take ${pkg.name} off sale` : `Put ${pkg.name} back on sale`}
                      >
                        {busy === pkg.id ? "Saving…" : pkg.is_active ? "Take off sale" : "Put back on sale"}
                      </Pill>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-4 text-[15px] leading-[22px] text-fg2">
          No packages yet. Until you add one, your office is not asked what a caller has paid for, and every lesson is paid by card
          after it is taught.
        </p>
      )}
    </Card>
  );
}
