import { describe, expect, it } from "vitest";
import {
  currentListings,
  fetchNorwichAvailability,
  freeDays,
  type ListingCard,
} from "@/apps/marketing/src/lib/norwich-availability";
import {
  joinWords,
  lessonLength,
  priceWords,
  schoolBookingPath,
  schoolDescription,
  schoolFaqs,
  schoolSchema,
  schoolTitle,
} from "@/apps/marketing/src/lib/school-page-copy";
import { schoolPagePaths, schoolPages, schoolSlug } from "@/apps/marketing/src/lib/school-pages";

const listing = (over: Partial<ListingCard> = {}): ListingCard => ({
  kind: "school",
  id: "0b1c2d3e-0000-4000-8000-000000000001",
  name: "Chilled Driving Tuition",
  bio: null,
  gearboxes: ["manual", "auto"],
  priceMinPence: 4500,
  priceMaxPence: 7500,
  areas: ["Norwich", "Sprowston"],
  instructorCount: 2,
  ratingAvg: null,
  ratingCount: 0,
  lessonMinutes: 90,
  lessonMinutesOffered: [90, 120],
  freeSlotCount: 0,
  freeStarts: [],
  nextFree: [],
  teachers: [],
  ...over,
});

describe("a school's address", () => {
  it("is made from its name", () => {
    expect(schoolSlug("Chilled Driving Tuition")).toBe("chilled-driving-tuition");
    expect(schoolSlug("  Bob's Pass & Go  ")).toBe("bobs-pass-and-go");
    expect(schoolSlug("17+ Driving School")).toBe("17-driving-school");
    expect(schoolSlug("École Café")).toBe("ecole-cafe");
    expect(schoolSlug("!!!")).toBe("");
  });

  it("gives every school one page, and solo instructors none", () => {
    const pages = schoolPages([listing(), listing({ kind: "instructor", id: "solo-1", name: "Pat J." })]);
    expect(pages.map((p) => p.path)).toEqual(["/driving-schools/chilled-driving-tuition"]);
    expect(schoolPagePaths([listing()]).get("0b1c2d3e-0000-4000-8000-000000000001")).toBe("/driving-schools/chilled-driving-tuition");
  });

  it("never gives two schools the same address", () => {
    const pages = schoolPages([
      listing({ id: "aaaaaaaa-0000-4000-8000-000000000001", name: "Pass First" }),
      listing({ id: "bbbbbbbb-0000-4000-8000-000000000002", name: "pass first!" }),
      listing({ id: "cccccccc-0000-4000-8000-000000000003", name: "***" }),
      listing({ id: "dddddddd-0000-4000-8000-000000000004", name: "Other School" }),
    ]);
    expect(pages.map((p) => p.slug)).toEqual(["pass-first-aaaaaaaa", "pass-first-bbbbbbbb", "school-cccccccc", "other-school"]);
  });
});

describe("what a school's page says", () => {
  it("has a title that fits, and names Newdryve while there is room", () => {
    expect(schoolTitle("Pass First")).toBe("Pass First, Norwich: Prices and Free Times | Newdryve");
    expect(schoolTitle("Chilled Driving Tuition")).toBe("Chilled Driving Tuition: Prices and Free Times | Newdryve");
    expect(schoolTitle("The Very Long Named School of Motoring")).toBe("The Very Long Named School of Motoring | Newdryve");
    for (const name of ["Pass First", "Chilled Driving Tuition", "Norfolk and Norwich Driving Academy", "The Very Long Named School of Motoring"]) {
      expect(schoolTitle(name).length).toBeLessThanOrEqual(60);
    }
  });

  it("has a description of the right length with no time or price in it", () => {
    const text = schoolDescription(listing());
    expect(text).toBe(
      "Chilled Driving Tuition on Newdryve: manual and automatic driving lessons in Norwich. See prices, instructors and next free times, then request a lesson in the app."
    );
    expect(text.length).toBeGreaterThanOrEqual(70);
    expect(text.length).toBeLessThanOrEqual(170);
    expect(text).not.toMatch(/£|\d/);
    expect(schoolDescription(listing({ gearboxes: [] }))).toContain("Newdryve: driving lessons in Norwich.");
    expect(schoolDescription(listing({ name: "The Very Long Named School of Motoring, Norfolk" })).length).toBeLessThanOrEqual(170);
  });

  it("writes prices, lengths and lists in words", () => {
    expect(priceWords(4500, 7500)).toBe("£45 to £75 an hour");
    expect(priceWords(3950, 3950)).toBe("£39.50 an hour");
    expect(priceWords(null, null)).toBeNull();
    expect([60, 90, 120].map(lessonLength)).toEqual(["1 hour", "90 minutes", "2 hours"]);
    expect(joinWords(["a"])).toBe("a");
    expect(joinWords(["a", "b", "c"], "or")).toBe("a, b or c");
  });

  it("answers only what the list holds", () => {
    const full = schoolFaqs(listing());
    expect(full.map((f) => f.q)).toEqual([
      "How much are driving lessons with Chilled Driving Tuition?",
      "Does Chilled Driving Tuition teach manual or automatic?",
      "Which areas does Chilled Driving Tuition cover?",
      "How long is a lesson with Chilled Driving Tuition?",
      "How do I book a lesson with Chilled Driving Tuition?",
      "What if I need to cancel a lesson with Chilled Driving Tuition?",
    ]);
    expect(full[0].a).toContain("£45 to £75 an hour");
    expect(full[1].a).toMatch(/^Both\./);
    expect(full[2].a).toContain("Norwich and Sprowston");
    expect(full[3].a).toContain("90 minutes or 2 hours");

    const bare = schoolFaqs(listing({ priceMinPence: null, priceMaxPence: null, gearboxes: [], areas: [], lessonMinutesOffered: [] }));
    expect(bare.map((f) => f.q)).toEqual([
      "How do I book a lesson with Chilled Driving Tuition?",
      "What if I need to cancel a lesson with Chilled Driving Tuition?",
    ]);
    expect(schoolFaqs(listing({ gearboxes: ["auto"] }))[1].a).toBe("Automatic. Chilled Driving Tuition lists automatic lessons on Newdryve.");
  });

  it("describes the school as structured data, with no rating", () => {
    const [page] = schoolPages([
      listing({ ratingAvg: 4.9, ratingCount: 12, teachers: [{ name: "Simon D.", gearboxes: ["manual"], pricePerHourPence: 4500, nextFree: [] }] }),
    ]);
    const node = schoolSchema(page) as Record<string, unknown>;
    expect(node["@type"]).toBe("DrivingSchool");
    expect(node["@id"]).toBe("https://newdryve.com/driving-schools/chilled-driving-tuition#school");
    expect(node.priceRange).toBe("£45–£75/hr");
    expect(node.areaServed).toEqual([{ "@type": "City", name: "Norwich" }, { "@type": "Place", name: "Sprowston" }]);
    expect(node.employee).toEqual([{ "@type": "Person", name: "Simon D.", jobTitle: "Driving instructor" }]);
    expect(JSON.stringify(node)).not.toMatch(/aggregateRating|4\.9/);
  });

  it("books through the school's own link into the app", () => {
    const path = schoolBookingPath("0b1c2d3e-0000-4000-8000-000000000001");
    expect(path.startsWith("/i/school/0b1c2d3e-0000-4000-8000-000000000001?")).toBe(true);
    expect(new URLSearchParams(path.split("?")[1]).get("utm_campaign")).toBe("school-page");
  });
});

describe("free times day by day", () => {
  it("groups start times by London day with each day's first time", () => {
    expect(
      freeDays([
        "2026-12-19T15:30:00.000Z",
        "2026-12-19T14:00:00.000Z",
        "2026-12-19T14:00:00.000Z", // the same time twice counts once
        "2026-12-20T00:30:00.000Z",
        "2026-07-01T23:30:00.000Z", // 00:30 on 2 July in London (BST)
        "2026-07-02T09:00:00.000Z",
      ])
    ).toEqual([
      { first: "2026-07-01T23:30:00.000Z", count: 2 },
      { first: "2026-12-19T14:00:00.000Z", count: 2 },
      { first: "2026-12-20T00:30:00.000Z", count: 1 },
    ]);
  });

  it("reads every free time and lesson length for a school, and drops the ones that have started", async () => {
    const routes: Record<string, unknown> = {
      "/v1/instructors": {
        organisations: [
          {
            id: "org-1",
            name: "Chilled Driving Tuition",
            service_cities: ["Norwich"],
            lesson_types: [
              { code: "2h", duration_minutes: 120 },
              { code: "mock_test", duration_minutes: 40 },
              { code: "90m", duration_minutes: 90 },
            ],
          },
        ],
      },
      "/v1/discovery/organisations/org-1": { members: [] },
      "/v1/discovery/organisations/org-1/availability": {
        slots: [{ starts_at: "2026-12-21T09:00:00.000Z" }, { starts_at: "2026-12-19T14:00:00.000Z" }, { starts_at: "2026-12-19T15:00:00.000Z" }],
      },
    };
    const fetcher = async (url: string) => {
      const key = new URL(url).pathname;
      if (!(key in routes)) throw new Error(`404 ${key}`);
      return routes[key];
    };
    const data = await fetchNorwichAvailability({ fetcher, env: { NEWDRYVE_API_ORIGIN: "https://api.test" }, now: new Date("2026-12-19T10:07:00.000Z") });
    const school = data.listings[0];
    expect(school.lessonMinutesOffered).toEqual([90, 120]);
    expect(school.freeStarts).toEqual(["2026-12-19T14:00:00.000Z", "2026-12-19T15:00:00.000Z", "2026-12-21T09:00:00.000Z"]);

    const later = currentListings(data.listings, new Date("2026-12-19T14:05:00.000Z"))[0];
    expect(later.freeStarts).toEqual(["2026-12-19T15:00:00.000Z", "2026-12-21T09:00:00.000Z"]);
    expect(later.freeSlotCount).toBe(2);
  });
});
