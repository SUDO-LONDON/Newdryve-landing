"use client";

import { useMemo, useRef, useState } from "react";
import Papa from "papaparse";
import type { OpsBoard, OpsField } from "@/lib/ops/types";
import { Card, Dialog, Notice, Pill, Select, Table, Td, TextButton } from "@/components/organisations/ui";

type Step = "upload" | "mapping" | "result";

const normalizeHeader = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const ADI_COLUMNS = new Set(["sent", "response", "interested"]);

// "use client" modal for importing rows into a board from a CSV file. Flow:
// pick a file -> parse it locally with papaparse -> ask the server for a
// suggested column mapping -> let the founder confirm/adjust it and preview a
// few rows -> commit.
export default function CsvImportDialog({
  board,
  fields,
  onClose,
  onImported,
}: {
  board: OpsBoard;
  fields: OpsField[];
  onClose: () => void;
  onImported: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<Step>("upload");
  const [fileName, setFileName] = useState("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ inserted: number; errors: string[] } | null>(null);

  const fieldByKey = useMemo(() => new Map(fields.map((f) => [f.key, f] as const)), [fields]);

  const showsAdiNote =
    board.id === "instructors" && headers.some((h) => ADI_COLUMNS.has(normalizeHeader(h)));

  function reset() {
    setStep("upload");
    setFileName("");
    setHeaders([]);
    setRows([]);
    setMapping({});
    setResult(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleFile(file: File) {
    setError(null);
    setLoading(true);
    try {
      const text = await file.text();
      const parsed = Papa.parse<Record<string, string>>(text, {
        header: true,
        skipEmptyLines: true,
      });
      const parsedHeaders = parsed.meta.fields ?? [];
      if (!parsedHeaders.length) {
        setError("Could not find any columns in that file.");
        setLoading(false);
        return;
      }

      // Ask the server for a suggested mapping (same board-aware matching the
      // commit step uses, including the instructors ADI special case) — best
      // effort, fall back to an empty mapping if it fails.
      let suggested: Record<string, string> = {};
      try {
        const res = await fetch("/ops/api/import", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: "preview", board_id: board.id, csv: text }),
        });
        const d = await res.json();
        if (d?.suggestedMapping) suggested = d.suggestedMapping;
      } catch {
        // ignore — founder can map columns manually below
      }

      const initialMapping: Record<string, string> = {};
      for (const h of parsedHeaders) initialMapping[h] = suggested[h] ?? "";

      setFileName(file.name);
      setHeaders(parsedHeaders);
      setRows(parsed.data);
      setMapping(initialMapping);
      setStep("mapping");
    } catch {
      setError("Could not read that file. Make sure it's a valid CSV.");
    } finally {
      setLoading(false);
    }
  }

  async function commit() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/ops/api/import", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "commit", board_id: board.id, mapping, rows }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error ?? "Import failed.");
        return;
      }
      setResult({ inserted: d.inserted ?? 0, errors: d.errors ?? [] });
      setStep("result");
      onImported();
    } catch {
      setError("Import failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  // Mirrors the server's "last mapped header wins" rule for a field.
  function headerForField(key: string): string | undefined {
    let found: string | undefined;
    for (const h of headers) if (mapping[h] === key) found = h;
    return found;
  }

  const mappedFieldKeys = fields.map((f) => f.key).filter((key) => headerForField(key));
  const previewRows = rows.slice(0, 10);

  return (
    <Dialog wide label={`Import CSV, ${board.name}`} onClose={() => (loading ? undefined : onClose())}>
      <h2 className="font-heading text-2xl leading-tight tracking-[-0.02em]">Import into {board.name}</h2>
      <p className="mt-2 text-[15px] leading-[22px] text-fg2">
        {step === "upload" && "Add many items at once from a CSV file."}
        {step === "mapping" && `${fileName}: ${rows.length} row${rows.length === 1 ? "" : "s"} found. Check where each column goes.`}
        {step === "result" && "Import finished."}
      </p>

      {step === "upload" && (
        <Card as="div" tone="grey" radius="tile" className="mt-5 text-center">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
          />
          <Pill onClick={() => fileInputRef.current?.click()} busy={loading}>
            {loading ? "Reading file…" : "Choose CSV file"}
          </Pill>
          <p className="mt-3 text-sm text-fg2">The first row should hold the column headings. We suggest where each one goes.</p>
        </Card>
      )}

      {step === "mapping" && (
        <div className="mt-5 space-y-5">
          {showsAdiNote && (
            <Notice>
              Sent, Response and Interested columns found. Each row&apos;s stage is set from them.
            </Notice>
          )}

          <Table minWidth={420} head={[{ label: "CSV column" }, { label: "Goes to" }]}>
            {headers.map((h) => (
              <tr key={h}>
                <Td className="font-semibold">{h}</Td>
                <Td>
                  <Select compact label={`Where ${h} goes`} value={mapping[h] ?? ""} onChange={(e) => setMapping((m) => ({ ...m, [h]: e.target.value }))}>
                    <option value="">Ignore</option>
                    {fields.map((f) => (
                      <option key={f.key} value={f.key}>
                        {f.label}
                      </option>
                    ))}
                  </Select>
                </Td>
              </tr>
            ))}
          </Table>

          <div className="space-y-2">
            <h3 className="text-[15px] font-semibold">
              Preview, {previewRows.length} of {rows.length} rows
            </h3>
            {!mappedFieldKeys.length || !previewRows.length ? (
              <p className="text-sm text-fg2">{previewRows.length ? "No columns chosen yet" : "No rows found"}</p>
            ) : (
              <Table minWidth={Math.max(420, mappedFieldKeys.length * 150)} head={mappedFieldKeys.map((key) => ({ label: fieldByKey.get(key)?.label ?? key }))}>
                {previewRows.map((row, i) => (
                  <tr key={i}>
                    {mappedFieldKeys.map((key) => {
                      const header = headerForField(key);
                      return (
                        <Td key={key} className="text-fg2">
                          {header ? row[header] ?? "" : ""}
                        </Td>
                      );
                    })}
                  </tr>
                ))}
              </Table>
            )}
          </div>

          <TextButton onClick={reset}>Choose a different file</TextButton>
        </div>
      )}

      {step === "result" && result && (
        <div className="mt-5 space-y-3">
          <Notice icon="check" title={`${result.inserted} item${result.inserted === 1 ? "" : "s"} added`} />
          {result.errors.length > 0 && (
            <Notice tone="red" icon="alert" title={`${result.errors.length} row${result.errors.length === 1 ? "" : "s"} could not be imported`}>
              <ul className="max-h-40 list-disc space-y-0.5 overflow-y-auto pl-5">
                {result.errors.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            </Notice>
          )}
        </div>
      )}

      {error && (
        <Notice tone="red" icon="alert" className="mt-5">
          {error}
        </Notice>
      )}

      <div className="mt-6 flex justify-end gap-2">
        {step !== "result" && (
          <Pill variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Pill>
        )}
        {step === "mapping" && (
          <Pill onClick={commit} busy={loading} disabled={!rows.length}>
            {loading ? "Importing…" : `Import ${rows.length} row${rows.length === 1 ? "" : "s"}`}
          </Pill>
        )}
        {step === "result" && <Pill onClick={onClose}>Done</Pill>}
      </div>
    </Dialog>
  );
}
