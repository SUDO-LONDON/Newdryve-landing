"use client";

import { useState } from "react";
import { Icon } from "@/components/organisations/ui";
import { addMonths, monthLabel, monthOf } from "@/lib/organisations/calendar";
import { longDate } from "@/lib/organisations/format";

/** The small month at the side: click a day to go to it. */
export default function MiniMonth({ anchor, today, shown, onPick }: { anchor: string; today: string; shown: string[]; onPick: (date: string) => void }) {
  const [month, setMonth] = useState(`${anchor.slice(0, 7)}-01`);
  const dates = monthOf(month);
  return (
    <section aria-label="Month">
      <div className="flex items-center justify-between pl-2">
        <p className="text-sm font-semibold">{monthLabel(month)}</p>
        <div className="flex">
          <button type="button" aria-label="Earlier month" onClick={() => setMonth((m) => addMonths(m, -1))} className="inline-flex size-8 items-center justify-center rounded-full text-fg2 hover:bg-grey hover:text-fg1">
            <Icon name="back" size={16} />
          </button>
          <button type="button" aria-label="Later month" onClick={() => setMonth((m) => addMonths(m, 1))} className="inline-flex size-8 items-center justify-center rounded-full text-fg2 hover:bg-grey hover:text-fg1">
            <Icon name="chevron" size={16} />
          </button>
        </div>
      </div>
      <div className="mt-1 grid grid-cols-7 justify-items-center gap-y-0.5">
        {["M", "T", "W", "T", "F", "S", "S"].map((letter, index) => (
          <span key={index} aria-hidden className="py-1 text-[11px] text-fg3">{letter}</span>
        ))}
        {dates.map((date) => (
          <button
            key={date}
            type="button"
            onClick={() => onPick(date)}
            aria-label={longDate(date)}
            aria-current={date === today ? "date" : undefined}
            className={`inline-flex size-8 items-center justify-center rounded-full text-xs ${
              date === today
                ? "bg-primary font-semibold text-on-primary"
                : shown.includes(date)
                  ? "bg-mint-soft text-fg1"
                  : date.slice(0, 7) === month.slice(0, 7)
                    ? "text-fg1 hover:bg-grey"
                    : "text-fg3 hover:bg-grey"
            }`}
          >
            {Number(date.slice(8, 10))}
          </button>
        ))}
      </div>
    </section>
  );
}
