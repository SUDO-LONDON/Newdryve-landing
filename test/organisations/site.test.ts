import { describe, expect, it } from "vitest";
import {
  comparePostcodes,
  contentFromDraft,
  draftOf,
  labelKey,
  isCalendarDate,
  parsePostcodes,
  parsePounds,
  poundsText,
  priceKey,
  savedAt,
  siteClock,
  siteDate,
  siteLink,
  sortPostcodes,
  type SiteContent,
} from "@/lib/organisations/site";

const CONTENT: SiteContent = {
  version: 1,
  priceLists: [
    {
      id: "weekly", title: "Weekly manual lessons", columns: [{ id: "a-off", label: "Off-peak" }, { id: "a-peak", label: "Peak" }],
      rows: [{ id: "intro", label: "New pupil offer, 10 hours", prices: { "a-off": 40000, "a-peak": null } }],
    },
  ],
  events: [{ id: "young-drivers", title: "Young Drivers days", times: ["09:00", "10:20", "11:40"], dates: [{ date: "2027-04-17", times: ["09:00", "11:40"] }] }],
  areas: [{ id: "manual", title: "Manual lessons", postcodes: ["NR1", "NR2"] }],
};

describe("parsePounds", () => {
  it("reads what an owner types as whole pence", () => {
    expect(parsePounds("40")).toEqual({ ok: true, pence: 4000 });
    expect(parsePounds("40.5")).toEqual({ ok: true, pence: 4050 });
    expect(parsePounds("£40.50")).toEqual({ ok: true, pence: 4050 });
    expect(parsePounds(" £ 1,200 ")).toEqual({ ok: true, pence: 120000 });
    expect(parsePounds("0")).toEqual({ ok: true, pence: 0 });
    expect(parsePounds(".5")).toEqual({ ok: true, pence: 50 });
    expect(parsePounds("40.")).toEqual({ ok: true, pence: 4000 });
    // No float drift: 19.99 * 100 is 1998.9999999999998.
    expect(parsePounds("19.99")).toEqual({ ok: true, pence: 1999 });
    expect(parsePounds("100000")).toEqual({ ok: true, pence: 10_000_000 });
  });

  it("takes a blank box as not offered", () => {
    expect(parsePounds("")).toEqual({ ok: true, pence: null });
    expect(parsePounds("  ")).toEqual({ ok: true, pence: null });
    expect(parsePounds("£")).toEqual({ ok: true, pence: null });
  });

  it("refuses anything else, and a price over the API's limit", () => {
    for (const bad of ["forty", "40.555", "-40", "4o", "40p", ".", "1.2.3", "40/hr"]) expect(parsePounds(bad).ok, bad).toBe(false);
    expect(parsePounds("100000.01").ok).toBe(false);
    expect(parsePounds("99999999999999999999").ok).toBe(false);
  });

  it("writes a price back as its box shows it", () => {
    expect(poundsText(4000)).toBe("£40.00");
    expect(poundsText(120050)).toBe("£1,200.50");
    expect(poundsText(5)).toBe("£0.05");
    expect(poundsText(null)).toBe("");
    for (const pence of [0, 5, 4050, 120050, 10_000_000]) expect(parsePounds(poundsText(pence))).toEqual({ ok: true, pence });
  });
});

describe("postcodes", () => {
  it("reads one or several districts, upper-cased, each once, in natural order", () => {
    expect(parsePostcodes("nr10, NR2  nr1;NR2,")).toEqual({ valid: ["NR1", "NR2", "NR10"], invalid: [] });
    expect(parsePostcodes("")).toEqual({ valid: [], invalid: [] });
    expect(parsePostcodes("ec1a w1 n1")).toEqual({ valid: ["EC1A", "N1", "W1"], invalid: [] });
  });

  it("keeps what is not an outward code apart, as typed", () => {
    expect(parsePostcodes("NR1, norwich, NR1 2AB, NR100")).toEqual({ valid: ["NR1"], invalid: ["norwich", "2AB", "NR100"] });
    expect(parsePostcodes("NR, 12, NRR1").valid).toEqual([]);
  });

  it("sorts NR2 before NR10 and one area before the next", () => {
    expect(sortPostcodes(["NR10", "PE30", "NR2", "IP1", "NR1", "EC1A", "EC1", "E1"])).toEqual(["E1", "EC1", "EC1A", "IP1", "NR1", "NR2", "NR10", "PE30"]);
    expect(comparePostcodes("NR2", "NR2")).toBe(0);
  });
});

describe("dates and times", () => {
  it("writes a date as the page shows it", () => {
    expect(siteDate("2027-04-17")).toBe("Sat 17 Apr 2027");
    expect(siteDate("2026-12-01")).toBe("Tue 1 Dec 2026");
  });

  it("knows a real calendar date", () => {
    expect(isCalendarDate("2028-02-29")).toBe(true);
    expect(isCalendarDate("2027-02-29")).toBe(false);
    expect(isCalendarDate("2027-13-01")).toBe(false);
    expect(isCalendarDate("17/04/2027")).toBe(false);
  });

  it("writes start times and the last save as the portal does", () => {
    expect(siteClock("09:00")).toBe("9:00am");
    expect(siteClock("13:20")).toBe("1:20pm");
    expect(siteClock("12:00")).toBe("12:00pm");
    expect(siteClock("00:30")).toBe("12:30am");
    // 14:30 UTC in winter is 2:30pm in London; in summer it is 3:30pm.
    expect(savedAt("2026-12-19T14:30:00.000Z")).toBe("Sat 19 Dec 2026 at 2:30pm");
    expect(savedAt("2027-06-19T14:30:00.000Z")).toBe("Sat 19 Jun 2027 at 3:30pm");
    expect(savedAt("never")).toBe("");
  });
});

describe("contentFromDraft", () => {
  it("gives back the stored document when nothing was changed", () => {
    expect(contentFromDraft(CONTENT, draftOf(CONTENT))).toEqual({ content: CONTENT, problems: [] });
  });

  it("puts the page's values into the stored structure, in the API's order", () => {
    const draft = draftOf(CONTENT);
    draft.prices[priceKey("weekly", "intro", "a-off")] = "";
    draft.prices[priceKey("weekly", "intro", "a-peak")] = "45.5";
    draft.dates["young-drivers"] = [{ date: "2027-05-01", times: ["11:40", "09:00"] }, ...draft.dates["young-drivers"]!];
    draft.postcodes.manual = ["NR10", "NR1", "NR2", "NR10"];
    const { content, problems } = contentFromDraft(CONTENT, draft);
    expect(problems).toEqual([]);
    expect(content.priceLists[0]!.rows[0]!.prices).toEqual({ "a-off": null, "a-peak": 4550 });
    expect(content.events[0]!.dates).toEqual([{ date: "2027-04-17", times: ["09:00", "11:40"] }, { date: "2027-05-01", times: ["09:00", "11:40"] }]);
    expect(content.areas[0]!.postcodes).toEqual(["NR1", "NR2", "NR10"]);
    // Structure is the stored one's.
    expect(content.priceLists[0]!.columns).toEqual(CONTENT.priceLists[0]!.columns);
    expect(content.events[0]!.times).toEqual(CONTENT.events[0]!.times);
  });

  it("names what the API would refuse", () => {
    const draft = draftOf(CONTENT);
    draft.prices[priceKey("weekly", "intro", "a-off")] = "forty";
    draft.dates["young-drivers"] = [{ date: "2027-04-17", times: [] }];
    const { problems } = contentFromDraft(CONTENT, draft);
    expect(problems.map((p) => p.at)).toEqual(["weekly/intro/a-off", "date:young-drivers/2027-04-17"]);
    expect(problems[1]!.message).toContain("Sat 17 Apr 2027");
  });
});

describe("a price list's name on the website", () => {
  const named: SiteContent = { ...CONTENT, priceLists: [{ ...CONTENT.priceLists[0]!, label: "2027" }] };

  it("is only in the draft for a list that has one, and saved trimmed", () => {
    expect(draftOf(CONTENT).labels).toEqual({});
    const draft = draftOf(named);
    expect(draft.labels).toEqual({ weekly: "2027" });
    draft.labels.weekly = "  From January ";
    expect(contentFromDraft(named, draft).content.priceLists[0]!.label).toBe("From January");
    draft.labels.weekly = "";
    expect(contentFromDraft(named, draft).content.priceLists[0]!.label).toBe("");
    expect(contentFromDraft(CONTENT, draftOf(CONTENT)).content.priceLists[0]).not.toHaveProperty("label");
  });

  it("names one over 40 characters", () => {
    const draft = draftOf(named);
    draft.labels.weekly = "x".repeat(41);
    expect(contentFromDraft(named, draft).problems).toEqual([{ at: labelKey("weekly"), message: "The name on your website can be at most 40 characters." }]);
  });
});

describe("siteLink", () => {
  it("links only to an https address", () => {
    expect(siteLink("https://www.chilleddriving.co.uk/")).toEqual({ href: "https://www.chilleddriving.co.uk/", label: "chilleddriving.co.uk" });
    expect(siteLink("javascript:alert(1)")).toBeNull();
    expect(siteLink("http://example.com")).toBeNull();
    expect(siteLink(null)).toBeNull();
  });
});
