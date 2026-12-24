import { describe, expect, it } from "vitest";
import {
  availabilityFingerprint,
  currentListings,
  fetchNorwichAvailability,
  formatPrice,
  formatSlot,
  lessonLabel,
  previewSlots,
  publicName,
} from "@/apps/marketing/src/lib/norwich-availability";

describe("publicName", () => {
  it("is first name and last initial, never an email or blank", () => {
    expect(publicName("Alan Brazewell")).toBe("Alan B.");
    expect(publicName("  Marley  van lamai ")).toBe("Marley L.");
    expect(publicName("Cher")).toBe("Cher");
    expect(publicName("sam@example.com")).toBeNull();
    expect(publicName("")).toBeNull();
    expect(publicName(null)).toBeNull();
  });
});

describe("times and prices", () => {
  it("previews the earliest time of each day, in London time", () => {
    expect(
      previewSlots([
        "2026-12-19T15:30:00.000Z",
        "2026-12-19T14:00:00.000Z",
        "2026-12-20T00:30:00.000Z", // 00:30 London, Sunday
        "2026-12-20T09:00:00.000Z",
        "2026-12-22T08:00:00.000Z",
      ]).map((s) => s.startsAt)
    ).toEqual(["2026-12-19T14:00:00.000Z", "2026-12-20T00:30:00.000Z", "2026-12-22T08:00:00.000Z"]);
  });

  it("formats an absolute date and a short time", () => {
    expect(formatSlot("2026-12-19T14:00:00.000Z")).toBe("Sat 19 Dec, 2pm");
    expect(formatSlot("2026-07-01T09:30:00.000Z")).toBe("Wed 1 Jul, 10:30am"); // BST
    expect(formatPrice(4500, 7500)).toBe("£45–£75/hr");
    expect(formatPrice(3900, 3900)).toBe("£39/hr");
    expect(formatPrice(3950, null)).toBe("£39.50/hr");
    expect(formatPrice(null, null)).toBeNull();
  });
});

const API = "https://api.test";

function fakeApi(routes: Record<string, unknown>) {
  const seen: string[] = [];
  const fetcher = async (url: string) => {
    seen.push(url);
    const u = new URL(url);
    const key = u.pathname + (u.searchParams.get("instructor_id") ? `?member=${u.searchParams.get("instructor_id")}` : "");
    if (!(key in routes)) throw new Error(`404 ${key}`);
    return routes[key];
  };
  return { fetcher, seen };
}

describe("fetchNorwichAvailability", () => {
  const now = new Date("2026-12-19T10:07:00.000Z");

  it("lists Norwich schools with their named instructors and solo instructors, soonest first", async () => {
    const { fetcher, seen } = fakeApi({
      "/v1/instructors": {
        items: [{ id: "solo-1", display_name: "Pat Jones", transmissions: ["auto"], price_per_hour_pence: 4000, service_areas: ["Norwich"] }],
        organisations: [
          { id: "org-1", name: "Chilled Driving", instructor_count: 2, transmissions: ["manual", "auto"], service_cities: ["Norwich"], price_per_hour_pence_min: 4500, price_per_hour_pence_max: 7500 },
          { id: "org-2", name: "Ipswich School", service_cities: ["Ipswich"] },
        ],
      },
      "/v1/instructors/solo-1/availability": { slots: [{ starts_at: "2026-12-22T09:00:00.000Z" }] },
      "/v1/discovery/organisations/org-1": {
        members: [
          { instructor_id: "m1", display_name: "Simon Dale", transmissions: ["manual"], price_per_hour_pence: 4500 },
          { instructor_id: "m2", display_name: "x@y.com", transmissions: ["auto"] },
        ],
      },
      "/v1/discovery/organisations/org-1/availability": {
        slots: [{ starts_at: "2026-12-19T14:00:00.000Z" }, { starts_at: "2026-12-19T15:00:00.000Z" }],
      },
      "/v1/discovery/organisations/org-1/availability?member=m1": { slots: [{ starts_at: "2026-12-19T14:00:00.000Z" }] },
    });

    const data = await fetchNorwichAvailability({ fetcher, env: { NEWDRYVE_API_ORIGIN: API }, now });

    expect(data.listings.map((l) => l.name)).toEqual(["Chilled Driving", "Pat J."]);
    const school = data.listings[0];
    expect(school.freeSlotCount).toBe(2);
    expect(school.nextFree.map((s) => s.startsAt)).toEqual(["2026-12-19T14:00:00.000Z"]);
    // The member with no real name is left out, never shown by email.
    expect(school.teachers).toEqual([
      { name: "Simon D.", gearboxes: ["manual"], pricePerHourPence: 4500, nextFree: [{ startsAt: "2026-12-19T14:00:00.000Z" }] },
    ]);
    // Never a `from` in the past, and the Ipswich school is never asked about.
    const range = new URL(seen.find((u) => u.includes("/availability"))!).searchParams;
    expect(new Date(range.get("from")!).getTime()).toBeGreaterThan(now.getTime());
    expect(seen.some((u) => u.includes("org-2"))).toBe(false);
  });

  it("asks for a lesson each listing sells, not always 1 hour", async () => {
    const { fetcher, seen } = fakeApi({
      "/v1/instructors": {
        items: [{ id: "solo-1", display_name: "Pat Jones" }],
        organisations: [
          {
            id: "org-1",
            name: "Chilled Driving",
            service_cities: ["Norwich"],
            lesson_types: [
              { code: "2h", duration_minutes: 120 },
              { code: "mock_test", duration_minutes: 40 },
              { code: "90m", duration_minutes: 90 },
            ],
          },
        ],
      },
      "/v1/instructors/solo-1/lesson-types": { items: [{ code: "2h", duration_minutes: 120 }] },
      "/v1/instructors/solo-1/availability": { slots: [] },
      "/v1/discovery/organisations/org-1": { members: [{ instructor_id: "m1", display_name: "Simon Dale" }] },
      "/v1/discovery/organisations/org-1/availability": { slots: [{ starts_at: "2026-12-19T14:00:00.000Z" }] },
      "/v1/discovery/organisations/org-1/availability?member=m1": { slots: [{ starts_at: "2026-12-19T14:00:00.000Z" }] },
    });
    const data = await fetchNorwichAvailability({ fetcher, env: { NEWDRYVE_API_ORIGIN: API }, now });
    expect(data.listings.map((l) => [l.name, l.lessonMinutes])).toEqual([["Chilled Driving", 90], ["Pat J.", 120]]);
    const school = seen.filter((u) => u.includes("org-1/availability"));
    expect(school).toHaveLength(2);
    expect(school.every((u) => new URL(u).searchParams.get("lesson_type_code") === "90m")).toBe(true);
    expect(new URL(seen.find((u) => u.includes("solo-1/availability"))!).searchParams.get("duration_minutes")).toBe("120");
    expect([60, 90, 120].map(lessonLabel)).toEqual(["1-hour lessons", "90-minute lessons", "2-hour lessons"]);
  });

  it("keeps a listing whose slot read fails, as fully booked", async () => {
    const { fetcher } = fakeApi({
      "/v1/instructors": { items: [{ id: "solo-1", display_name: "Pat Jones" }] },
    });
    const data = await fetchNorwichAvailability({ fetcher, env: { NEWDRYVE_API_ORIGIN: API }, now });
    expect(data.listings).toHaveLength(1);
    expect(data.listings[0].nextFree).toEqual([]);
  });

  it("throws when the listing itself cannot be read", async () => {
    const { fetcher } = fakeApi({});
    await expect(fetchNorwichAvailability({ fetcher, env: { NEWDRYVE_API_ORIGIN: API }, now })).rejects.toThrow();
  });
});

describe("currentListings and the change fingerprint", () => {
  const listing = (id: string, starts: string[]) => ({
    kind: "school" as const,
    id,
    name: id,
    bio: null,
    gearboxes: [],
    priceMinPence: null,
    priceMaxPence: null,
    areas: [],
    instructorCount: 1,
    ratingAvg: null,
    ratingCount: 0,
    lessonMinutes: 60,
    lessonMinutesOffered: [60],
    freeSlotCount: starts.length,
    freeStarts: starts,
    nextFree: starts.map((startsAt) => ({ startsAt })),
    teachers: [],
  });

  it("drops times that have started and puts the soonest free first", () => {
    const now = new Date("2026-12-19T14:05:00.000Z");
    const out = currentListings(
      [listing("a", ["2026-12-19T14:00:00.000Z", "2026-12-21T09:00:00.000Z"]), listing("b", ["2026-12-20T09:00:00.000Z"]), listing("c", [])],
      now
    );
    expect(out.map((l) => [l.id, l.nextFree.map((s) => s.startsAt)])).toEqual([
      ["b", ["2026-12-20T09:00:00.000Z"]],
      ["a", ["2026-12-21T09:00:00.000Z"]],
      ["c", []],
    ]);
  });

  it("changes only when who is listed or their next times change", () => {
    const base = { fetchedAt: "x", windowDays: 14, listings: [listing("a", ["2026-12-20T09:00:00.000Z"])] };
    expect(availabilityFingerprint({ ...base, fetchedAt: "y" })).toBe(availabilityFingerprint(base));
    expect(availabilityFingerprint({ ...base, listings: [listing("a", ["2026-12-20T10:00:00.000Z"])] })).not.toBe(
      availabilityFingerprint(base)
    );
  });
});
