"use client";

import type { ReactNode } from "react";
import type { Founder, OpsBoard, OpsField } from "@/lib/ops/types";
import { Field, Select, TextArea, Toggle } from "@/components/organisations/ui";

const INPUT_TYPES: Partial<Record<OpsField["type"], string>> = { date: "date", email: "email", url: "url" };

// Renders the correct control for a field type, with its label. Value is always
// passed/returned in its stored shape (string for text/date/select, number for
// currency/number, boolean for boolean).
export default function FieldInput({
  field,
  board,
  founders,
  value,
  onChange,
  help,
}: {
  field: OpsField;
  board: OpsBoard;
  founders: Founder[];
  value: unknown;
  onChange: (v: unknown) => void;
  help?: ReactNode;
}) {
  const v = value ?? "";
  const label = field.type === "currency" ? `${field.label} (£)` : field.label;

  switch (field.type) {
    case "stage":
    case "select":
      return (
        <Select label={label} help={help} value={String(v)} onChange={(e) => onChange(e.target.value)}>
          <option value="">Not set</option>
          {(field.type === "stage" ? board.stages : (field.options ?? [])).map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </Select>
      );

    case "founder_ref":
      return (
        <Select label={label} help={help} value={String(v)} onChange={(e) => onChange(e.target.value)}>
          <option value="">Unassigned</option>
          {/* Someone who has left the founder list still shows as the owner until it is changed. */}
          {v && !founders.some((f) => f.email === v) ? <option value={String(v)}>{String(v)}</option> : null}
          {founders.map((f) => (
            <option key={f.email} value={f.email}>
              {f.name ? `${f.name}${f.role ? ` (${f.role})` : ""}` : f.email}
            </option>
          ))}
        </Select>
      );

    case "boolean":
      return <Toggle label={label} hint={help} checked={Boolean(v)} onChange={onChange} />;

    case "longtext":
      return <TextArea label={label} help={help} value={String(v)} onChange={(e) => onChange(e.target.value)} />;

    case "number":
    case "currency":
      return (
        <Field
          label={label}
          help={help}
          type="number"
          step={field.type === "currency" ? "0.01" : "1"}
          value={v === "" ? "" : Number(v)}
          onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
        />
      );

    default:
      return <Field label={label} help={help} type={INPUT_TYPES[field.type] ?? "text"} value={String(v)} onChange={(e) => onChange(e.target.value)} />;
  }
}
