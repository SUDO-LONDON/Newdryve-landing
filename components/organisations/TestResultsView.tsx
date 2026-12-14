"use client";

import { useMemo, useState } from "react";
import type { TestResult, TestResultsResponse, TestResultSummary } from "@/lib/organisations/types";
import { day } from "@/lib/organisations/format";
import { Card, EmptyCopy, Pill, Select, Stat, StatusPill } from "@/components/organisations/ui";

/** "Mon 23 Nov 2026" from a YYYY-MM-DD date. */
function testDay(date: string): string {
  return `${day(date)} ${date.slice(0, 4)}`;
}

/** The same summary as the API's, for one instructor's results. */
export function summarise(results: TestResult[]): TestResultSummary {
  const tests = results.length;
  if (!tests) return { tests: 0, passes: 0, pass_rate: null, average_minors: null, average_majors: null };
  const passes = results.filter((r) => r.passed).length;
  const round1 = (n: number) => Math.round(n * 10) / 10;
  // A result logged as a plain pass or fail has no faults to average.
  const sheets = results.filter((r) => r.majors !== null && r.minors !== null);
  return {
    tests,
    passes,
    pass_rate: Math.round((passes / tests) * 100),
    average_minors: sheets.length ? round1(sheets.reduce((n, r) => n + (r.minors ?? 0), 0) / sheets.length) : null,
    average_majors: sheets.length ? round1(sheets.reduce((n, r) => n + (r.majors ?? 0), 0) / sheets.length) : null,
  };
}

/** Pass rate, passes and tests per instructor, best pass rate first. */
export function byInstructor(results: TestResult[]) {
  const groups = new Map<string, { instructor_id: string; name: string; results: TestResult[] }>();
  for (const r of results) {
    const group = groups.get(r.instructor_id) ?? { instructor_id: r.instructor_id, name: r.instructor_name, results: [] };
    group.results.push(r);
    groups.set(r.instructor_id, group);
  }
  return [...groups.values()]
    .map((g) => ({ instructor_id: g.instructor_id, name: g.name, ...summarise(g.results) }))
    .sort((a, b) => (b.pass_rate ?? -1) - (a.pass_rate ?? -1) || b.tests - a.tests || a.name.localeCompare(b.name, "en-GB"));
}

/** CSV with every cell quoted and spreadsheet formulas in names neutralised. */
export function testResultsCsv(results: TestResult[]): string {
  const header = ["Test date", "Learner", "Instructor", "Result", "Majors", "Minors", "Examiner"];
  const rows = results.map((r) => [r.test_date, r.learner_name, r.instructor_name, r.passed ? "Pass" : "Fail", r.majors === null ? "" : String(r.majors), r.minors === null ? "" : String(r.minors), r.examiner_name ?? ""]);
  const cell = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
  return [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
}

function ResultBadge({ passed }: { passed: boolean }) {
  return <StatusPill label={passed ? "Pass" : "Fail"} tone={passed ? "mint" : "red"} />;
}

/** Shown where an instructor logged a pass or fail without the sheet or the examiner. */
const NOT_GIVEN = "Not given";

function faults(n: number, one: string) {
  return `${n} ${one}${n === 1 ? "" : "s"}`;
}

export default function TestResultsView({ data }: { data: TestResultsResponse }) {
  const [instructor, setInstructor] = useState<string>("all");
  const instructors = useMemo(() => byInstructor(data.results), [data.results]);
  const shown = instructor === "all" ? data.results : data.results.filter((r) => r.instructor_id === instructor);
  const summary = instructor === "all" ? data.summary : summarise(shown);
  const multiSchool = data.organisations.length > 1;
  const schoolName = (id: string | null) => data.organisations.find((o) => o.id === id)?.name ?? "";

  function downloadCsv() {
    const url = URL.createObjectURL(new Blob([testResultsCsv(shown)], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "test-results.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!data.results.length) {
    return (
      <Card as="div">
        <EmptyCopy
          icon="flag"
          title="No test results yet"
          body={
            <>
              When a learner takes their test, their instructor taps &ldquo;Record a test result&rdquo; in the Newdryve WhatsApp
              assistant. It appears here straight away.
            </>
          }
        />
      </Card>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <Select label="Instructor" value={instructor} onChange={(e) => setInstructor(e.target.value)} className="min-w-56">
          <option value="all">All instructors</option>
          {instructors.map((i) => (
            <option key={i.instructor_id} value={i.instructor_id}>
              {i.name}
            </option>
          ))}
        </Select>
        <Pill variant="secondary" small onClick={downloadCsv}>
          Download CSV
        </Pill>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Tests" value={String(summary.tests)} />
        <Stat label="Pass rate" value={summary.pass_rate === null ? "–" : `${summary.pass_rate}%`} sub={`${summary.passes} passed`} />
        <Stat label="Average minors" value={summary.average_minors === null ? "–" : String(summary.average_minors)} />
        <Stat label="Average majors" value={summary.average_majors === null ? "–" : String(summary.average_majors)} />
      </div>

      {instructor === "all" && instructors.length > 1 ? (
        <section aria-labelledby="by-instructor" className="mt-6">
          <h2 id="by-instructor" className="font-heading text-xl leading-tight tracking-[-0.02em]">
            By instructor
          </h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {instructors.map((i) => (
              <li key={i.instructor_id}>
                <button
                  type="button"
                  onClick={() => setInstructor(i.instructor_id)}
                  className="flex min-h-14 w-full items-baseline justify-between gap-3 rounded-tile border-[1.5px] border-line bg-card p-4 text-left hover:bg-grey"
                >
                  <span className="truncate text-base font-semibold">{i.name}</span>
                  <span className="shrink-0 text-sm text-fg2">
                    <span className="font-bold text-fg1">{i.pass_rate}%</span> · {i.passes} of {i.tests}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Phones: one card per test. */}
      <ul className="mt-6 space-y-3 md:hidden">
        {shown.map((r) => (
          <Card as="li" key={r.id} radius="tile" pad="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-base font-semibold">{r.learner_name}</p>
                <p className="mt-0.5 text-sm text-fg2">
                  {testDay(r.test_date)} · {r.instructor_name}
                </p>
              </div>
              <ResultBadge passed={r.passed} />
            </div>
            <p className="mt-2 text-[15px]">
              {r.majors === null || r.minors === null ? "Faults not given" : `${faults(r.majors, "major")} · ${faults(r.minors, "minor")}`}
            </p>
            <p className="mt-0.5 text-sm text-fg2">Examiner: {r.examiner_name ?? NOT_GIVEN}</p>
          </Card>
        ))}
      </ul>

      {/* Wider screens: the sheet. */}
      <Card as="div" pad="p-0" className="mt-6 hidden overflow-hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[15px]">
            <thead>
              <tr className="border-b-[1.5px] border-line text-sm text-fg2">
                <th scope="col" className="px-4 py-3 font-semibold">Date</th>
                <th scope="col" className="px-3 py-3 font-semibold">Learner</th>
                <th scope="col" className="px-3 py-3 font-semibold">Instructor</th>
                <th scope="col" className="px-3 py-3 font-semibold">Result</th>
                <th scope="col" className="px-3 py-3 text-right font-semibold">Majors</th>
                <th scope="col" className="px-3 py-3 text-right font-semibold">Minors</th>
                <th scope="col" className="px-4 py-3 font-semibold">Examiner</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r, index) => (
                <tr key={r.id} className={index < shown.length - 1 ? "border-b-[1.5px] border-line" : undefined}>
                  <td className="whitespace-nowrap px-4 py-3">{testDay(r.test_date)}</td>
                  <th scope="row" className="px-3 py-3 font-semibold">
                    {r.learner_name}
                    {r.learner_kind === "private" ? <span className="block text-sm font-normal text-fg2">Private learner</span> : null}
                  </th>
                  <td className="px-3 py-3">
                    {r.instructor_name}
                    {multiSchool ? <span className="block text-sm text-fg2">{schoolName(r.organisation_id)}</span> : null}
                  </td>
                  <td className="px-3 py-3">
                    <ResultBadge passed={r.passed} />
                  </td>
                  <td className={`px-3 py-3 text-right font-semibold ${r.majors ? "text-red-ink" : ""}`}>{r.majors ?? NOT_GIVEN}</td>
                  <td className={`px-3 py-3 text-right font-semibold ${(r.minors ?? 0) > 15 ? "text-red-ink" : ""}`}>{r.minors ?? NOT_GIVEN}</td>
                  <td className="px-4 py-3">{r.examiner_name ?? NOT_GIVEN}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <p className="mt-3 text-sm text-fg2">
        Results are as each instructor recorded them.
        {data.truncated ? " Showing the newest 500." : ""}
      </p>
    </div>
  );
}
