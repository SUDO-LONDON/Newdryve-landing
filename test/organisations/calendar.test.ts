import { describe, expect, it } from "vitest";
import {
  calendarHref,
  clockLabel,
  dayWithHolds,
  gridHours,
  initials,
  isFreeSlot,
  isOffHours,
  isWaiting,
  londonInstant,
  londonMinutes,
  placeItems,
  tintFor,
  weekOf,
  type CalendarDay,
} from "@/lib/organisations/calendar";
import { rangeLabel } from "@/components/organisations/CalendarBoard";
import type { DeskHold } from "@/lib/organisations/desk";

const lesson = (starts_at: string, ends_at: string, extra: Partial<CalendarDay["items"][number]> = {}) => ({
  kind: "lesson" as const, id: starts_at, title: "Priya S.", starts_at, ends_at, status: "confirmed", ...extra,
});

describe("calendar: London time", () => {
  it("reads and writes wall times in winter and summer", () => {
    expect(londonInstant("2026-12-16", 10 * 60)).toBe("2026-12-16T10:00:00.000Z");
    expect(londonInstant("2026-10-14", 9 * 60)).toBe("2026-10-14T08:00:00.000Z");
    expect(londonMinutes("2026-10-14T08:00:00.000Z")).toBe(9 * 60);
    expect(londonMinutes("2026-12-16T10:30:00.000Z")).toBe(10 * 60 + 30);
    // The day the clocks go back: 9am is GMT again.
    expect(londonInstant("2026-10-25", 9 * 60)).toBe("2026-10-25T09:00:00.000Z");
  });

  it("writes grid times as the app does, and weeks from Monday", () => {
    expect(clockLabel(9 * 60)).toBe("9:00am");
    expect(clockLabel(12 * 60 + 30)).toBe("12:30pm");
    expect(clockLabel(0)).toBe("12:00am");
    expect(weekOf("2026-12-16")).toEqual(["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20"]);
    expect(weekOf("2026-12-20")[0]).toBe("2026-12-14");
    expect(rangeLabel(weekOf("2026-12-16"))).toBe("14 to 20 Dec 2026");
    expect(rangeLabel(weekOf("2026-12-31"))).toBe("28 Dec 2026 to 3 Jan 2027");
    expect(rangeLabel(["2026-12-16"])).toBe("Wed 16 Dec 2026");
  });
});

describe("calendar: the grid", () => {
  const wednesday: CalendarDay = {
    date: "2026-12-16",
    working_hours: [{ start: "09:00", end: "17:00" }],
    items: [lesson("2026-12-16T10:00:00.000Z", "2026-12-16T11:00:00.000Z")],
  };
  const before = Date.parse("2026-12-14T09:00:00.000Z");

  it("runs 7am to 9pm, wider for anyone working outside it", () => {
    expect(gridHours([wednesday])).toEqual({ start: 7 * 60, end: 21 * 60 });
    expect(gridHours([{ ...wednesday, working_hours: [{ start: "06:30", end: "22:15" }] }])).toEqual({ start: 6 * 60, end: 23 * 60 });
  });

  it("puts overlapping items side by side, and the rest full width", () => {
    const placed = placeItems({
      ...wednesday,
      items: [
        lesson("2026-12-16T10:00:00.000Z", "2026-12-16T11:00:00.000Z"),
        lesson("2026-12-16T10:30:00.000Z", "2026-12-16T11:30:00.000Z"),
        lesson("2026-12-16T13:00:00.000Z", "2026-12-16T14:00:00.000Z"),
      ],
    });
    expect(placed.map((p) => [p.from, p.lane, p.lanes])).toEqual([[600, 0, 2], [630, 1, 2], [780, 0, 1]]);
  });

  it("offers a half hour only inside working hours, clear of lessons and holds, still to come, and not on a sick day", () => {
    expect(isFreeSlot(wednesday, 9 * 60, before)).toBe(true);
    expect(isFreeSlot(wednesday, 10 * 60, before)).toBe(false);
    expect(isFreeSlot(wednesday, 9 * 60 + 30, before)).toBe(true);
    expect(isFreeSlot(wednesday, 8 * 60 + 30, before)).toBe(false);
    expect(isFreeSlot(wednesday, 16 * 60 + 30, before)).toBe(true);
    expect(isFreeSlot(wednesday, 17 * 60, before)).toBe(false);
    expect(isFreeSlot(wednesday, 9 * 60, Date.parse("2026-12-16T12:00:00.000Z"))).toBe(false);
    expect(isFreeSlot({ ...wednesday, items: [{ kind: "sick", id: null, title: "Off sick", starts_at: "2026-12-16T00:00:00.000Z", ends_at: "2026-12-17T00:00:00.000Z" }] }, 9 * 60, before)).toBe(false);
    expect(isOffHours(wednesday, 8 * 60)).toBe(true);
    expect(isOffHours(wednesday, 9 * 60)).toBe(false);

    const hold = { id: "h1", status: "held", instructor_id: "anna", starts_at: "2026-12-16T09:00:00.000Z", ends_at: "2026-12-16T10:00:00.000Z", learner_name: "Maya" } as DeskHold;
    const held = dayWithHolds("anna", wednesday, [hold, { ...hold, id: "h2", instructor_id: "ben" }]);
    expect(held.items.filter((i) => i.kind === "hold")).toEqual([expect.objectContaining({ title: "Held for Maya", id: "h1" })]);
    expect(isFreeSlot(held, 9 * 60, before)).toBe(false);
  });

  it("draws waiting things dashed, takes each instructor's tint in turn, and keeps the view in the address", () => {
    expect(isWaiting(lesson("a", "b"))).toBe(false);
    expect(isWaiting(lesson("a", "b", { status: "pending" }))).toBe(true);
    expect(isWaiting({ ...lesson("a", "b"), kind: "hold" })).toBe(true);
    expect(isWaiting({ ...lesson("a", "b"), kind: "request" })).toBe(true);
    expect(tintFor(0).fill).toBe("bg-mint-soft");
    expect(tintFor(5)).toEqual(tintFor(0));
    expect(initials("Anna Smith")).toBe("AS");
    expect(initials("Cher")).toBe("C");
    expect(calendarHref("day", "2026-12-16", ["a", "b"])).toBe("/organisations/calendar?view=day&date=2026-12-16&hide=a%2Cb");
  });
});
