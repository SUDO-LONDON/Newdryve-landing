import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import LearnerRecordView from "@/components/organisations/LearnerRecordView";
import { learnerHref, learnerKeyOrNull, lessonStatus, type LearnerRecord } from "@/lib/organisations/learner-record";

const NOW = Date.parse("2026-12-28T12:00:00Z");
const lesson = (id: string, over = {}) => ({
  id, starts_at: "2026-12-01T10:00:00Z", ends_at: "2026-12-01T11:30:00Z", status: "completed", lesson_type: "90 minutes", instructor_name: "Anna Smith",
  pickup_address: "9 Pickup Lane", cancellation_reason: null, paid_with_hours: false, booked_on: "2026-11-20T09:00:00Z", price_pence: 8200, paid_pence: 8200, instructor_note: "Good clutch control", ...over,
});
const record = (over: Partial<LearnerRecord> = {}): LearnerRecord => ({
  learner: { key: "p:00000000-0000-4000-8000-0000000000d1", name: "Priya Shah", has_account: true, phone_e164: "+447700900111", email: "priya@example.com", age: 26, home_address: "1 Home Street, NR1 1AA", pickup_address: "9 Pickup Lane", pickup_postcode: null, transmission: "auto", since: "2026-11-01T00:00:00Z" },
  about: { about_me: "I like dogs", experience: "never_driven", goal: "pass_asap", confidence: "bit_nervous", lesson_times: ["weekend"], languages: ["English"], test_centres: ["Norwich"], theory_passed_on: null },
  lessons: [lesson("ahead", { starts_at: "2027-01-18T14:30:00Z", ends_at: "2027-01-18T16:00:00Z", status: "confirmed", paid_pence: 0, instructor_note: null }), lesson("done"), lesson("off", { status: "cancelled_by_student", cancellation_reason: "Unwell", paid_pence: 0, instructor_note: null })],
  hours: [{ id: "h", name: "8 hours", hours_total_label: "8 hours", hours_left_label: "6 hours", state: "active", expires_at: null, sold_on: "2026-12-02T00:00:00Z", price_pence: 32000 }],
  messages: [{ id: "m", at: "2026-11-20T09:01:00Z", channel: "sms", title: "Lesson confirmed", status: "delivered" }],
  notes: [{ id: "n1", kind: "call", body: "Prefers mornings", created_at: "2026-12-01T09:00:00Z", author_name: "Alan", can_delete: true }],
  enquiries: [{ id: "q", created_at: "2026-10-30T10:00:00Z", topic: "Lessons", message: "Any Saturdays?" }],
  ...over,
});
const respond = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
afterEach(() => vi.unstubAllGlobals());

describe("a student's record", () => {
  it("shows how to reach them, what they said, their lessons, hours, messages and enquiries", () => {
    render(<LearnerRecordView record={record()} now={NOW} />);
    expect(screen.getByRole("link", { name: "07700 900111" }).getAttribute("href")).toBe("tel:+447700900111");
    expect(screen.getByRole("link", { name: "priya@example.com" }).getAttribute("href")).toBe("mailto:priya@example.com");
    for (const text of ["1 Home Street, NR1 1AA", "26", "Automatic", "Never driven", "Weekends", "I like dogs", "6 hours left", "Lesson confirmed", "Any Saturdays?"]) expect(screen.getByText(text)).toBeTruthy();
    const ahead = screen.getByRole("region", { name: "Lessons to come" });
    expect(within(ahead).getByText("Mon 18 Jan 2027, 2:30pm")).toBeTruthy();
    expect(within(ahead).getByText("£82.00")).toBeTruthy();
    const history = screen.getByRole("region", { name: "Lesson history" });
    expect(within(history).getByText("£82.00 paid")).toBeTruthy();
    expect(within(history).getByText("Instructor's note: Good clutch control")).toBeTruthy();
    expect(within(history).getByText("Reason: Unwell")).toBeTruthy();
  });

  it("shows no money to an operator, and says when a caller has no account", () => {
    const { container } = render(<LearnerRecordView now={NOW} record={record({
      learner: { ...record().learner, key: "n:+447700900111", has_account: false, email: null, home_address: null, age: null },
      about: null, enquiries: undefined, messages: [],
      lessons: [lesson("done", { price_pence: undefined, paid_pence: undefined, instructor_note: undefined })],
      hours: [{ ...record().hours[0]!, price_pence: undefined }],
    })} />);
    expect(container.textContent).not.toContain("£");
    expect(screen.getByText("Not yet")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "About them" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Website enquiries" })).toBeNull();
  });

  it("saves a note and takes one back", async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => init?.method === "DELETE"
      ? respond({ deleted: true })
      : respond({ note: { id: "n2", kind: "email", body: "Sent prices", created_at: "2026-12-28T12:00:00Z", author_name: "Alan", can_delete: true } }, 201));
    vi.stubGlobal("fetch", fetchMock);
    render(<LearnerRecordView record={record()} now={NOW} />);
    fireEvent.click(screen.getByRole("radio", { name: "Email" }));
    fireEvent.change(screen.getByLabelText("What the email said"), { target: { value: " Sent prices " } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByText("Sent prices");
    expect(JSON.parse(String(fetchMock.mock.calls[0]![1]!.body))).toEqual({ key: "p:00000000-0000-4000-8000-0000000000d1", kind: "email", body: "Sent prices" });
    fireEvent.click(screen.getAllByRole("button", { name: "Delete this note" })[1]!);
    fireEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(screen.queryByText("Prefers mornings")).toBeNull());
    expect(fetchMock.mock.calls[1]![0]).toBe("/organisations/api/desk/learner-notes/n1");
  });

  it("keeps what was typed when a note doesn't save", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => respond({ error: "Could not reach Newdryve. Try again." }, 502)));
    render(<LearnerRecordView record={record()} now={NOW} />);
    fireEvent.change(screen.getByLabelText("Add a note"), { target: { value: "Keep me" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByText("Could not reach Newdryve. Try again.");
    expect((screen.getByLabelText("Add a note") as HTMLTextAreaElement).value).toBe("Keep me");
  });

  it("only takes a learner's key from the address", () => {
    const key = "n:+447700900111";
    expect(learnerKeyOrNull(learnerHref(key).split("/").pop()!)).toBe(key);
    for (const bad of ["x", "p:1", "n:+44&organisation_id=2", "%"]) expect(learnerKeyOrNull(bad)).toBeNull();
    expect(lessonStatus("late_cancelled").label).toBe("Cancelled late");
  });
});
