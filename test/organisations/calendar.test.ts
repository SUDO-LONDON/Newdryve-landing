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
  addMonths,
  colourFor,
  datesFor,
  INSTRUCTOR_COLOURS,
  isBusyTime,
  joinCalendars,
  monthOf,
  placeItems,
  shortClock,
  shortRange,
  stepAnchor,
  titleFor,
  weekOf,
  type CalendarDay,
  type SchoolCalendar,
} from "@/lib/organisations/calendar";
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
    expect(shortClock(9 * 60)).toBe("9am");
    expect(shortClock(12 * 60)).toBe("12pm");
    expect(shortClock(14 * 60 + 30)).toBe("2:30pm");
    expect(shortRange("2026-12-16T10:00:00.000Z", "2026-12-16T11:00:00.000Z")).toBe("10 to 11am");
    expect(shortRange("2026-12-16T11:00:00.000Z", "2026-12-16T12:30:00.000Z")).toBe("11am to 12:30pm");
  });

  it("titles the calendar as a desktop calendar does", () => {
    expect(titleFor("week", "2026-12-16")).toBe("December 2026");
    expect(titleFor("week", "2026-12-02")).toBe("Nov to Dec 2026");
    expect(titleFor("week", "2026-12-31")).toBe("Dec 2026 to Jan 2027");
    expect(titleFor("month", "2026-12-16")).toBe("December 2026");
    expect(titleFor("day", "2026-12-16")).toBe("Wednesday 16 December 2026");
  });

  it("lays a month out as six weeks from a Monday, and steps each view by its own length", () => {
    const december = monthOf("2026-12-16");
    expect(december).toHaveLength(42);
    expect(december[0]).toBe("2026-11-30");
    expect(december[41]).toBe("2027-01-10");
    expect(datesFor("month", "2026-12-16")).toEqual(december);
    expect(datesFor("week", "2026-12-16")).toEqual(weekOf("2026-12-16"));
    expect(datesFor("day", "2026-12-16")).toEqual(["2026-12-16"]);
    expect(addMonths("2026-12-16", 1)).toBe("2027-01-01");
    expect(addMonths("2026-01-31", -1)).toBe("2025-12-01");
    expect(stepAnchor("month", "2026-12-16", 1)).toBe("2027-01-01");
    expect(stepAnchor("week", "2026-12-16", -1)).toBe("2026-12-09");
    expect(stepAnchor("day", "2026-12-31", 1)).toBe("2027-01-01");
  });

  it("joins the weeks of a month into one calendar, in date order", () => {
    const part = (from: string, to: string, days: string[]): SchoolCalendar => ({
      from,
      to,
      organisation: { id: "org", name: "Chilled Driving" },
      instructors: [{ instructor_id: "i1", name: "Ben", days: days.map((date) => ({ date, working_hours: [], items: [] })) }],
    } as unknown as SchoolCalendar);
    const joined = joinCalendars([part("2026-12-07", "2026-12-13", ["2026-12-07"]), part("2026-11-30", "2026-12-06", ["2026-11-30"])]);
    expect(joined.from).toBe("2026-11-30");
    expect(joined.to).toBe("2026-12-13");
    expect(joined.instructors).toHaveLength(1);
    expect(joined.instructors[0]!.days.map((day) => day.date)).toEqual(["2026-11-30", "2026-12-07"]);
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

  it("draws waiting things outlined, gives each instructor a colour in turn, and keeps the view in the address", () => {
    expect(isWaiting(lesson("a", "b"))).toBe(false);
    expect(isWaiting(lesson("a", "b", { status: "pending" }))).toBe(true);
    expect(isWaiting({ ...lesson("a", "b"), kind: "hold" })).toBe(true);
    expect(isWaiting({ ...lesson("a", "b"), kind: "request" })).toBe(true);
    expect(colourFor(0)).toEqual({ fill: "bg-cal-1", edge: "border-cal-1", ink: "text-cal-1", token: "var(--nd-cal-1)" });
    expect(colourFor(INSTRUCTOR_COLOURS.length)).toEqual(colourFor(0));
    expect(new Set(INSTRUCTOR_COLOURS.map((colour) => colour.fill)).size).toBe(8);
    expect(isBusyTime({ ...lesson("a", "b"), kind: "block" })).toBe(true);
    expect(isBusyTime({ ...lesson("a", "b"), kind: "private" })).toBe(true);
    expect(isBusyTime(lesson("a", "b"))).toBe(false);
    expect(initials("Anna Smith")).toBe("AS");
    expect(initials("Cher")).toBe("C");
    expect(calendarHref("day", "2026-12-16", ["a", "b"])).toBe("/organisations/calendar?view=day&date=2026-12-16&hide=a%2Cb");
  });
});
