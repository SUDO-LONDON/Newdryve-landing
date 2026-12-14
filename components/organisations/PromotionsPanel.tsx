"use client";

import { useId, useState } from "react";
import { apiError, readJson } from "@/lib/organisations/http";
import { Card, Field, Notice, Pill, StatusPill } from "@/components/organisations/ui";
import {
  DEFAULT_PROMOTION_TITLE,
  PROMOTION_DESCRIPTION_MAX,
  PROMOTION_MAX_HOURS,
  PROMOTION_TITLE_MAX,
  currentPromotion,
  describePromotion,
  draftFromPromotion,
  emptyDraft,
  promotionInputFromDraft,
  promotionPatch,
  promotionState,
  type Promotion,
  type PromotionDraft,
} from "@/lib/organisations/promotions";

/** A textarea drawn as the kit's Field: the primitives have no multi-line field. */
const TEXTAREA =
  "w-full resize-none rounded-field border-[1.5px] border-line bg-card px-4 py-3 text-base text-fg1 focus-visible:border-fg1 disabled:opacity-55";

export interface PromotionsPanelProps {
  /** Whose offers these are, for the form's accessible name. */
  name: string;
  /** Null when the offers could not be read; the panel then says so and will not write. */
  promotions: Promotion[] | null;
  error?: string | null;
  /**
   * The school's own portal names the school in every write (an admin of
   * several schools); ops never does, because the ops body is strict.
   */
  audience: "school" | "ops";
  organisationId?: string;
  endpoints: { create: string; update: (promotionId: string) => string };
  /** Draw the panel's own box. Off when it sits inside a section that has one. */
  framed?: boolean;
}

type Busy = "save" | "end" | null;

/**
 * One school's intro offer: the current one (live or scheduled) edited in
 * place and endable, or a form to start one; past offers listed below. The
 * same panel serves the school's portal and Newdryve ops, which differ only
 * in the routes they write through and whether the body names the school.
 */
export default function PromotionsPanel({
  name,
  promotions,
  error,
  audience,
  organisationId,
  endpoints,
  framed = true,
}: PromotionsPanelProps) {
  const [items, setItems] = useState<Promotion[] | null>(promotions);
  const current = items ? currentPromotion(items) : null;
  const [draft, setDraft] = useState<PromotionDraft>(() => (current ? draftFromPromotion(current) : emptyDraft()));
  const [busy, setBusy] = useState<Busy>(null);
  const descriptionId = useId();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    items ? null : { ok: false, text: error || "Could not load the offers. Reload to try again." }
  );

  const scoped = (body: Record<string, unknown>) =>
    audience === "school" && organisationId ? { organisation_id: organisationId, ...body } : body;

  async function send(url: string, method: "POST" | "PATCH", body: Record<string, unknown>, fallback: string): Promise<Promotion> {
    const res = await fetch(url, {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify(scoped(body)),
    });
    const json = await readJson(res);
    if (!res.ok) throw new Error(apiError(json, res.status, fallback).message);
    const promotion = (json as { promotion?: Promotion } | null)?.promotion;
    if (!promotion) throw new Error(fallback);
    return promotion;
  }

  function keep(promotion: Promotion) {
    setItems((list) => [promotion, ...(list ?? []).filter((p) => p.id !== promotion.id)]);
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setMessage(null);
    const checked = promotionInputFromDraft(draft);
    if (!checked.ok) {
      setMessage({ ok: false, text: checked.error });
      return;
    }
    setBusy("save");
    try {
      if (current) {
        const patch = promotionPatch(current, checked.input);
        if (!Object.keys(patch).length) {
          setMessage({ ok: false, text: "Nothing has changed." });
          return;
        }
        const saved = await send(endpoints.update(current.id), "PATCH", patch, "Could not save the offer.");
        keep(saved);
        setDraft(draftFromPromotion(saved));
        setMessage({
          ok: true,
          text: "Saved. Lessons booked through the school from now on use this offer; lessons already booked keep their price.",
        });
      } else {
        const saved = await send(endpoints.create, "POST", { ...checked.input }, "Could not start the offer.");
        keep(saved);
        setDraft(draftFromPromotion(saved));
        setMessage({
          ok: true,
          text: saved.live
            ? "The offer is live. Learners booking through the school now get this rate."
            : "Saved. The offer starts on its start date.",
        });
      }
    } catch (cause) {
      setMessage({ ok: false, text: cause instanceof Error ? cause.message : "Could not save the offer." });
    } finally {
      setBusy(null);
    }
  }

  async function end() {
    if (!current) return;
    const sure = window.confirm(
      `End "${current.title}"? New bookings stop getting the rate at once. Lessons already booked keep their price.`
    );
    if (!sure) return;
    setMessage(null);
    setBusy("end");
    try {
      const ended = await send(endpoints.update(current.id), "PATCH", { active: false }, "Could not end the offer.");
      keep(ended);
      setDraft(emptyDraft());
      setMessage({ ok: true, text: "Offer ended. Lessons already booked keep the price they were booked at." });
    } catch (cause) {
      setMessage({ ok: false, text: cause instanceof Error ? cause.message : "Could not end the offer." });
    } finally {
      setBusy(null);
    }
  }

  const past = (items ?? []).filter((p) => !p.active);
  const preview = promotionInputFromDraft(draft);
  const state = current ? promotionState(current) : null;
  const setBy = current
    ? current.updated_by_email
      ? `Set by ${current.updated_by_email}`
      : current.updated_by === "newdryve"
        ? "Set by Newdryve"
        : ""
    : "";

  const panel = (
    <>
      {current && state ? (
        <Card as="div" tone="grey" radius="tile" pad="p-4" className="mb-4">
          <p className="text-sm font-semibold text-fg2">Current offer</p>
          <p className="mt-0.5 text-base font-semibold leading-[21px]">
            {current.title} · {describePromotion(current)}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            <StatusPill label={state.label} tone={state.tone === "live" ? "mint" : state.tone === "scheduled" ? "amber" : "grey"} />
            {setBy ? <span className="text-sm text-fg2">{setBy}</span> : null}
          </div>
        </Card>
      ) : items ? (
        <p className="mb-4 text-[15px] leading-[21px] text-fg2">
          No intro offer at the moment. Learners pay each instructor&rsquo;s normal price.
        </p>
      ) : null}

      <form onSubmit={save} aria-label={`Intro offer for ${name}`} className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Title"
          className="sm:col-span-2"
          value={draft.title}
          placeholder={DEFAULT_PROMOTION_TITLE}
          maxLength={PROMOTION_TITLE_MAX}
          onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
        />
        <Field
          label="Hours covered"
          type="number"
          inputMode="numeric"
          min={1}
          max={PROMOTION_MAX_HOURS}
          step={1}
          value={draft.hours}
          onChange={(e) => setDraft((d) => ({ ...d, hours: e.target.value }))}
        />
        <Field
          label="Price per hour (£)"
          inputMode="decimal"
          value={draft.price_per_hour}
          onChange={(e) => setDraft((d) => ({ ...d, price_per_hour: e.target.value }))}
        />
        <Field
          label="Starts on"
          optional
          type="date"
          value={draft.starts_on}
          onChange={(e) => setDraft((d) => ({ ...d, starts_on: e.target.value }))}
        />
        <Field
          label="Last day"
          optional
          type="date"
          value={draft.ends_on}
          onChange={(e) => setDraft((d) => ({ ...d, ends_on: e.target.value }))}
        />
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor={descriptionId} className="block text-[15px] font-semibold">
            Description<span className="font-normal text-fg2"> (optional)</span>
          </label>
          <textarea
            id={descriptionId}
            className={TEXTAREA}
            rows={2}
            maxLength={PROMOTION_DESCRIPTION_MAX}
            value={draft.description}
            onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
          />
        </div>
        {preview.ok ? (
          <p className="text-[15px] leading-[21px] text-fg2 sm:col-span-2">
            {describePromotion(preview.input)} for each learner&rsquo;s first lessons booked through the school. Hours
            already booked with the school count towards it; mock tests are never included.
          </p>
        ) : null}
        {message ? (
          message.ok ? (
            <Notice tone="mint" icon="check" role="status" className="sm:col-span-2">
              {message.text}
            </Notice>
          ) : (
            <Notice tone="red" icon="alert" className="sm:col-span-2">
              {message.text}
            </Notice>
          )
        ) : null}
        <div className="flex flex-wrap gap-3 sm:col-span-2">
          <Pill
            type="submit"
            // Never write over offers that could not be read.
            busy={busy === "save"}
            disabled={busy !== null || !items}
          >
            {busy === "save" ? "Saving…" : current ? "Save changes" : "Start intro offer"}
          </Pill>
          {current ? (
            <Pill variant="danger" onClick={end} busy={busy === "end"} disabled={busy !== null}>
              {busy === "end" ? "Ending…" : "End offer"}
            </Pill>
          ) : null}
        </div>
      </form>

      {past.length ? (
        <div className="mt-5 border-t-[1.5px] border-line pt-4">
          <p className="text-sm font-semibold text-fg2">Past offers</p>
          <ul className="mt-2 space-y-1.5 text-sm leading-5 text-fg2">
            {past.map((p) => (
              <li key={p.id}>
                {p.title} · {describePromotion(p)} · {promotionState(p).label}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </>
  );

  // Ops is outside the portal's shell, so the panel carries the portal's
  // tokens with it there; inside the portal the shell already has them.
  const tokens = audience === "ops" ? "nd-portal nd-light rounded-card p-5" : undefined;
  return framed ? (
    <Card as="div" className={tokens}>
      {panel}
    </Card>
  ) : (
    <div className={tokens}>{panel}</div>
  );
}
