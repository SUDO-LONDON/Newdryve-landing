"use client";

import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { day, shortDate } from "@/lib/organisations/format";
import { chartTop, number, plural, type SiteStats } from "@/lib/organisations/site-stats";

/**
 * Visits per day as columns. The line of text above them names one day: the
 * busiest, or the one under the pointer or picked with the arrow keys. The
 * same numbers are in a table underneath.
 */
export default function WebsiteVisitsChart({ days }: { days: SiteStats["days"] }) {
  const [picked, setPicked] = useState<number | null>(null);
  const busiest = days.reduce((best, d, i) => (d.visits > days[best]!.visits ? i : best), 0);
  const top = chartTop(days[busiest]!.visits);
  const shown = days[picked ?? busiest]!;
  const last = days.length - 1;
  const middle = Math.floor(last / 2);
  const many = days.length > 28;

  const point = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    if (box.width) setPicked(Math.min(last, Math.max(0, Math.floor(((e.clientX - box.left) / box.width) * days.length))));
  };
  const step = (e: KeyboardEvent) => {
    const from = picked ?? busiest;
    const to = { ArrowLeft: from - 1, ArrowRight: from + 1, Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setPicked(Math.min(last, Math.max(0, to)));
  };

  return (
    <div>
      <p className="text-[15px] leading-[22px] text-fg2">
        <span className="font-semibold text-fg1">{plural(shown.visits, "visit")}</span>
        {`, ${plural(shown.views, "page")} viewed. ${day(shown.date)}${picked === null ? ", the busiest day" : ""}`}
      </p>
      <div className="mt-4 flex gap-2">
        <div aria-hidden="true" className="flex h-44 flex-col justify-between text-right text-[12.5px] leading-none text-fg3">
          <span>{number(top)}</span>
          <span>{number(top / 2)}</span>
          <span>0</span>
        </div>
        <div className="min-w-0 flex-1 py-1.5">
          <div
            role="slider"
            tabIndex={0}
            aria-label="Visits per day"
            aria-valuemin={0}
            aria-valuemax={last}
            aria-valuenow={picked ?? busiest}
            aria-valuetext={`${day(shown.date)}: ${plural(shown.visits, "visit")}, ${plural(shown.views, "page")} viewed`}
            onPointerDown={point}
            onPointerMove={point}
            onPointerLeave={() => setPicked(null)}
            onKeyDown={step}
            onBlur={() => setPicked(null)}
            className="relative flex h-[164px] touch-pan-y items-end"
          >
            <span aria-hidden="true" className="absolute inset-x-0 top-0 border-t border-line" />
            <span aria-hidden="true" className="absolute inset-x-0 top-1/2 border-t border-line" />
            <span aria-hidden="true" className="absolute inset-x-0 bottom-0 border-t border-line" />
            {days.map((d, i) => (
              <span key={d.date} aria-hidden="true" data-day={d.date} className={`relative flex h-full min-w-0 flex-1 items-end justify-center ${many ? "px-[0.5px]" : "px-px"}`}>
                <span
                  className={`w-full max-w-6 bg-primary ${many ? "rounded-t-[2px]" : "rounded-t-[4px]"} ${picked !== null && picked !== i ? "opacity-40" : ""}`}
                  style={{ height: d.visits ? `max(2px, ${(d.visits / top) * 100}%)` : 0 }}
                />
              </span>
            ))}
          </div>
          <div aria-hidden="true" className="mt-2 flex justify-between text-[12.5px] leading-[17px] text-fg3">
            <span>{shortDate(days[0]!.date)}</span>
            <span>{shortDate(days[middle]!.date)}</span>
            <span>Today</span>
          </div>
        </div>
      </div>
      <details className="mt-3">
        <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold underline underline-offset-4">See every day as a table</summary>
        <div className="max-h-80 overflow-y-auto">
          <table className="w-full text-left text-sm leading-5">
            <thead>
              <tr>
                <th scope="col" className="py-2 font-semibold">Day</th>
                <th scope="col" className="py-2 text-right font-semibold">Visits</th>
                <th scope="col" className="py-2 text-right font-semibold">Pages viewed</th>
              </tr>
            </thead>
            <tbody>
              {[...days].reverse().map((d) => (
                <tr key={d.date} className="border-t-[1.5px] border-line">
                  <th scope="row" className="py-2 font-normal">{day(d.date)}</th>
                  <td className="py-2 text-right tabular-nums">{number(d.visits)}</td>
                  <td className="py-2 text-right tabular-nums">{number(d.views)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
