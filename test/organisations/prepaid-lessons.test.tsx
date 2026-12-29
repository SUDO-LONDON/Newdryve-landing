import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import TimesheetView from "@/components/organisations/TimesheetView";
import { prepaidText } from "@/lib/organisations/format";
import type { TimesheetResponse } from "@/lib/organisations/types";

const day = (date: string, over: Record<string, number> = {}) => ({
  date, lesson_minutes: 0, lessons: 0, no_shows: 0, cancelled_by_instructor: 0, cancelled_by_learner: 0,
  revenue_pence: 0, clocked_minutes: 0, first_in_at: null, last_out_at: null, ...over,
});

function sheet(totals: Record<string, number>): TimesheetResponse {
  const dates = ["2027-02-01", "2027-02-02", "2027-02-03", "2027-02-04", "2027-02-05", "2027-02-06", "2027-02-07"];
  return {
    week_start: "2027-02-01",
    instructors: [{
      instructor_id: "i-1", organisation_id: "o-1", name: "Sam Rivers",
      days: dates.map((d) => day(d)),
      totals: { lesson_minutes: 120, lessons: 1, no_shows: 0, cancelled_by_instructor: 0, cancelled_by_learner: 0, revenue_pence: 0, clocked_minutes: 0, ...totals },
    }],
  } as unknown as TimesheetResponse;
}

describe("lessons paid with hours", () => {
  it("words the figure, and says nothing when there are none", () => {
    expect(prepaidText(0, 0)).toBeNull();
    expect(prepaidText(undefined, undefined)).toBeNull();
    expect(prepaidText(1, 9000)).toBe("1 lesson paid with hours, worth £90.00");
    expect(prepaidText(3, 13500)).toBe("3 lessons paid with hours, worth £135.00");
    expect(prepaidText(2, 0)).toBe("2 lessons paid with hours");
  });

  it("the timesheet shows them beside takings rather than a bare £0", () => {
    render(<TimesheetView data={sheet({ prepaid_lessons: 1, prepaid_value_pence: 9000 })} />);
    expect(screen.getByText("Plus 1 lesson paid with hours, worth £90.00")).toBeTruthy();
    expect(screen.getAllByText(/1 lessons · 1 lesson paid with hours, worth £90\.00|· 1 lesson paid with hours, worth £90\.00/).length).toBeGreaterThan(0);
  });

  it("a week with none reads as before, also from a server that sends no such field", () => {
    render(<TimesheetView data={sheet({})} />);
    expect(screen.queryByText(/paid with hours/)).toBeNull();
  });
});
