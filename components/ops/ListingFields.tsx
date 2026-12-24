"use client";

import { EXAMPLE_BRAND_COLOUR, MAX_BIO_LENGTH, isHexColour, type ListingDraft } from "@/lib/organisations/listing";
import { Field, TextArea } from "@/components/organisations/ui";

/**
 * What learners see on the organisation's single listing: a bio, a logo and a
 * brand colour. Members who agreed to it appear there as named cards (ADR-042).
 */
export default function ListingFields({
  draft,
  onChange,
  idPrefix,
}: {
  draft: ListingDraft;
  onChange: (next: ListingDraft) => void;
  idPrefix: string;
}) {
  const colourOk = isHexColour(draft.primary_color);
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <TextArea
        label="Bio"
        maxLength={MAX_BIO_LENGTH}
        value={draft.bio}
        onChange={(event) => onChange({ ...draft, bio: event.target.value })}
        placeholder="What learners read on the school's listing"
        help={`${draft.bio.length}/${MAX_BIO_LENGTH} characters`}
        className="md:col-span-2"
      />
      <Field
        label="Logo address"
        type="url"
        inputMode="url"
        value={draft.logo_url}
        onChange={(event) => onChange({ ...draft, logo_url: event.target.value })}
        placeholder="https://…"
        pattern="https://\S+"
        title="An https:// address"
        help="It must start with https"
      />
      <div className="flex items-start gap-2">
        <Field
          id={`${idPrefix}-primary-color`}
          label="Brand colour"
          value={draft.primary_color}
          onChange={(event) => onChange({ ...draft, primary_color: event.target.value })}
          placeholder={EXAMPLE_BRAND_COLOUR}
          pattern="#[0-9A-Fa-f]{6}"
          title={`A colour code like ${EXAMPLE_BRAND_COLOUR}`}
          help="Leave blank for the default"
          className="min-w-0 flex-1"
        />
        <input
          type="color"
          aria-label="Pick the brand colour"
          value={(colourOk ? draft.primary_color : EXAMPLE_BRAND_COLOUR).toLowerCase()}
          onChange={(event) => onChange({ ...draft, primary_color: event.target.value.toUpperCase() })}
          className="mt-[29px] h-[52px] w-14 shrink-0 cursor-pointer rounded-field border-[1.5px] border-line bg-card p-1.5"
        />
      </div>
    </div>
  );
}
