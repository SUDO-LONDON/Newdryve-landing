"use client";

import { useState } from "react";

import {
  EMPTY_RATE_CARD_DRAFT,
  FEE_MODE_OPTIONS,
  RATE_CARD_MAX_BANDS,
  RATE_CHARGE_OPTIONS,
  buildFeeTermsInput,
  buildRateCardInput,
  draftFromRateCard,
  rateCardFee,
  rateCardFromInput,
  type RateBandDraft,
  type RateCardDraft,
  describeFeeTerms,
  feeModeLabel,
  isCurrentFeeMode,
  parsePercentToBps,
  parsePoundsToPence,
  type CurrentFeeMode,
  type FeeTerms,
} from "@/lib/organisations/fees";
import { formatPence } from "@/lib/ops/types";
import { Choices, Field, Notice, Pill, StatusPill, Table, Td, TextButton } from "@/components/organisations/ui";

export interface FeeTermsDraft {
  /** Null until the founder picks one (a legacy school starts here). */
  mode: CurrentFeeMode | null;
  amount: string;
  percent: string;
  /** The rate card being built, kept while the founder tries other modes. */
  rateCard: RateCardDraft;
}

export const EMPTY_FEE_TERMS_DRAFT: FeeTermsDraft = { mode: "off", amount: "", percent: "", rateCard: EMPTY_RATE_CARD_DRAFT };

/**
 * The form state for a school's current terms. A legacy mode has no
 * equivalent among the current four, so nothing is pre-selected and the
 * founder has to choose deliberately.
 */
export function draftFromFeeTerms(terms: FeeTerms | null): FeeTermsDraft {
  if (!terms) return EMPTY_FEE_TERMS_DRAFT;
  if (!isCurrentFeeMode(terms.fee_mode)) return { mode: null, amount: "", percent: "", rateCard: EMPTY_RATE_CARD_DRAFT };
  return {
    mode: terms.fee_mode,
    amount: terms.amount_pence != null ? (terms.amount_pence / 100).toFixed(2) : "",
    percent: terms.percent_bps != null ? String(terms.percent_bps / 100) : "",
    rateCard: draftFromRateCard(terms.rate_card),
  };
}

export function feeTermsInputFromDraft(draft: FeeTermsDraft) {
  if (!draft.mode) return { ok: false as const, error: "Choose what this school charges its instructors." };
  return buildFeeTermsInput(draft.mode, draft.amount, draft.percent, draft.rateCard);
}

/**
 * The API's 422 for fee terms carries `details.allowed_modes`. Name them, so
 * the founder sees what is accepted rather than a bare "invalid body".
 */
export function feeTermsErrorMessage(body: { error?: unknown; details?: unknown } | null, fallback: string): string {
  const message = typeof body?.error === "string" && body.error ? body.error : fallback;
  const details = body?.details as { allowed_modes?: unknown } | undefined;
  if (Array.isArray(details?.allowed_modes) && details.allowed_modes.length) {
    const names = details.allowed_modes.map((mode) => feeModeLabel(String(mode))).join(", ");
    return `${message} Allowed: ${names}.`;
  }
  return message;
}

/** The mode pills and what the chosen mode needs: one amount, or a rate card. */
export default function FeeTermsFields({
  draft,
  onChange,
  idPrefix,
}: {
  draft: FeeTermsDraft;
  onChange: (next: FeeTermsDraft) => void;
  idPrefix: string;
}) {
  const amountPence = parsePoundsToPence(draft.amount);
  const percentBps = parsePercentToBps(draft.percent);
  const example =
    draft.mode === "lead_percent" && percentBps
      ? `A £45.00 lesson pays ${formatPence(Math.round((4500 * percentBps) / 10000))} to the school`
      : draft.mode === "lead_fixed" && amountPence
        ? `8 lead lessons in a week pay ${formatPence(amountPence * 8)}`
        : draft.mode === "flat_weekly" && amountPence
          ? `${formatPence(amountPence)} per instructor, every week`
          : null;
  const hint = FEE_MODE_OPTIONS.find((option) => option.value === draft.mode)?.hint;

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <p className="text-[15px] font-semibold">Fee mode</p>
        <Choices label="Fee mode" options={FEE_MODE_OPTIONS} value={draft.mode} onChange={(mode) => onChange({ ...draft, mode })} />
        {hint ? <p className="text-sm text-fg2">{hint}</p> : null}
      </div>

      {draft.mode === "lead_percent" ? (
        <Field
          label="Percentage of each lesson (%)"
          inputMode="decimal"
          required
          value={draft.percent}
          onChange={(e) => onChange({ ...draft, percent: e.target.value })}
          placeholder="10"
          help="Of what each lesson collected, after refunds. Cash lessons count at their recorded amount."
          className="max-w-md"
        />
      ) : draft.mode === "lead_fixed" || draft.mode === "flat_weekly" ? (
        <Field
          label={draft.mode === "lead_fixed" ? "Amount per lead lesson (£)" : "Weekly fee per instructor (£)"}
          inputMode="decimal"
          required
          value={draft.amount}
          onChange={(e) => onChange({ ...draft, amount: e.target.value })}
          placeholder="5.00"
          className="max-w-md"
        />
      ) : draft.mode === "rate_card" ? (
        <RateCardFields card={draft.rateCard} onChange={(rateCard) => onChange({ ...draft, rateCard })} idPrefix={idPrefix} />
      ) : null}

      {example ? <Notice tone="grey">For example: {example}</Notice> : null}
    </div>
  );
}

/** The current terms in one line, with a pill for the earlier modes. */
export function FeeTermsSummary({ terms }: { terms: FeeTerms | null }) {
  if (!terms) return <p className="text-[15px] text-fg2">Fee terms not loaded</p>;
  return (
    <div>
      <p className="flex flex-wrap items-center gap-2 text-[15px] font-semibold">
        {feeModeLabel(terms.fee_mode)}
        {terms.legacy ? <LegacyBadge /> : null}
      </p>
      <p className="mt-0.5 text-sm text-fg2">{describeFeeTerms(terms, "ops")}</p>
    </div>
  );
}

export function LegacyBadge() {
  return <StatusPill label="Earlier terms" tone="amber" />;
}

/**
 * The rate card builder: which lessons it covers, how a learner's hours are
 * counted, and up to six bands by the learner's hours so far. Below it, what
 * a few typical lessons would be charged, so the founder can check the card
 * against the figures the school gave.
 */
export function RateCardFields({
  card,
  onChange,
  idPrefix,
}: {
  card: RateCardDraft;
  onChange: (next: RateCardDraft) => void;
  idPrefix: string;
}) {
  const setBand = (i: number, patch: Partial<RateBandDraft>) =>
    onChange({ ...card, bands: card.bands.map((band, j) => (j === i ? { ...band, ...patch } : band)) });
  const addBand = () => {
    const last = card.bands[card.bands.length - 1];
    const lastFrom = Number(last?.fromHours) || 0;
    onChange({ ...card, bands: [...card.bands, { fromHours: String(lastFrom + 6), charge: last?.charge ?? "per_hour", value: "" }] });
  };
  const removeBand = (i: number) => onChange({ ...card, bands: card.bands.filter((_, j) => j !== i) });
  const built = buildRateCardInput(card);

  return (
    <div className="space-y-5 rounded-tile border-[1.5px] border-line p-4">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <p className="text-[15px] font-semibold">Applies to</p>
          <Choices
            label="Applies to"
            value={card.applies_to}
            onChange={(applies_to) => onChange({ ...card, applies_to })}
            options={[
              { value: "all_lessons", label: "Every lesson" },
              { value: "school_learners", label: "School's own learners only" },
            ]}
          />
        </div>
        <div className="space-y-2">
          <p className="text-[15px] font-semibold">Count a learner&apos;s hours</p>
          <Choices
            label="Count a learner's hours"
            value={card.hours_counted}
            onChange={(hours_counted) => onChange({ ...card, hours_counted })}
            options={[
              { value: "school", label: "Across the school" },
              { value: "instructor", label: "With that instructor" },
            ]}
          />
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-[15px] font-semibold">Bands, by the learner&apos;s hours so far</p>
        <ol className="space-y-2">
          {card.bands.map((band, i) => {
            const next = card.bands[i + 1];
            return (
              <li key={i} className="flex flex-wrap items-end gap-3 rounded-tile bg-grey p-3">
                <Field
                  id={`${idPrefix}-band-${i}-from`}
                  label="From hour"
                  inputMode="decimal"
                  disabled={i === 0}
                  value={i === 0 ? "0" : band.fromHours}
                  onChange={(e) => setBand(i, { fromHours: e.target.value })}
                  help={next ? `Up to hour ${next.fromHours || "?"}` : "Onwards"}
                  className="w-28"
                />
                <Field
                  id={`${idPrefix}-band-${i}-value`}
                  label={band.charge === "percent" ? "Percent" : "Amount (£)"}
                  inputMode="decimal"
                  value={band.value}
                  onChange={(e) => setBand(i, { value: e.target.value })}
                  placeholder={band.charge === "percent" ? "15" : "6.18"}
                  help="Charged"
                  className="w-32"
                />
                <div className="self-center">
                  <Choices label={`Band ${i + 1} charge`} value={band.charge} onChange={(charge) => setBand(i, { charge })} options={RATE_CHARGE_OPTIONS} />
                </div>
                {i > 0 ? (
                  <TextButton onClick={() => removeBand(i)} aria-label={`Remove band ${i + 1}`} className="ml-auto self-center text-red-ink">
                    Remove
                  </TextButton>
                ) : null}
              </li>
            );
          })}
        </ol>
        {card.bands.length < RATE_CARD_MAX_BANDS ? (
          <Pill small variant="secondary" icon="plus" onClick={addBand}>
            Add a band
          </Pill>
        ) : null}
      </div>

      {built.ok ? <RateCardPreview input={built.input} /> : <p className="text-sm text-fg2">{built.error}</p>}
    </div>
  );
}

/**
 * Typical lessons under the card: an hour at the start of each band, and a
 * two-hour lesson across each band edge. The lesson price is editable so the
 * effective percentage can be compared with what the school quoted (their
 * beginners offer is a different price from their standard lessons).
 */
function RateCardPreview({ input }: { input: Parameters<typeof rateCardFromInput>[0] }) {
  const card = rateCardFromInput(input);
  const [price, setPrice] = useState("39.00");
  const priceExample = parsePoundsToPence(price) ?? 0;
  const rows: Array<{ label: string; prior: number; minutes: number }> = [];
  card.bands.forEach((band, i) => {
    rows.push({ label: `1h lesson at hour ${band.from_minutes / 60}`, prior: band.from_minutes, minutes: 60 });
    const next = card.bands[i + 1];
    if (next && next.from_minutes - band.from_minutes >= 60) {
      rows.push({ label: `2h lesson across hour ${next.from_minutes / 60}`, prior: next.from_minutes - 60, minutes: 120 });
    }
  });
  return (
    <div className="space-y-3">
      <Field
        label="Check it at this price per hour (£)"
        inputMode="decimal"
        value={price}
        onChange={(e) => setPrice(e.target.value)}
        help="The last column is the fee as a share of that price"
        className="max-w-xs"
      />
      <Table flat minWidth={480} head={[{ label: "Lesson" }, { label: "Charged as" }, { label: "Fee", right: true }, { label: "Share", right: true }]}>
        {rows.map((row) => {
          const lessonPrice = Math.round((priceExample * row.minutes) / 60);
          const { fee_pence, note } = rateCardFee(card, row.prior, row.minutes, lessonPrice);
          return (
            <tr key={row.label}>
              <Td>{row.label}</Td>
              <Td className="text-fg2">{note}</Td>
              <Td right className="font-semibold">
                {formatPence(fee_pence)}
              </Td>
              <Td right className="text-fg2">
                {lessonPrice ? `${((fee_pence / lessonPrice) * 100).toFixed(1)}%` : ""}
              </Td>
            </tr>
          );
        })}
      </Table>
    </div>
  );
}
