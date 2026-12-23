import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mayUsePortal, PORTAL_SCHOOLS, safeNext, type InstructorMe } from "@/lib/instructor-portal/access";
import { diaryChunks, isDate, lookOf, tally, titleOf, type DiaryItem } from "@/lib/instructor-portal/diary";
import { byCategory, expensesIn, moneyIn, monthFrom, parsePounds, type Expense, type Statement } from "@/lib/instructor-portal/money";

let token: string | null = "token";
const signOut = vi.fn(async () => ({ error: null }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/organisations/supabase-server", () => ({
  getOrganisationAccessToken: async () => token,
  createOrganisationSupabaseServerClient: async () => ({ auth: { signOut } }),
}));
vi.mock("@/lib/organisations/role-server", () => ({ getPortalRole: async () => "admin" }));
vi.mock("@/lib/organisations/school", () => ({ getChosenSchool: async () => null }));
vi.mock("next/navigation", () => ({ redirect: (to: string) => { throw new Error(`REDIRECT ${to}`); } }));

let calls: Array<{ url: string; method?: string; auth?: string }> = [];
function answer(handler: (url: string) => [number, unknown]) {
  vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
    calls.push({ url, method: init.method, auth: (init.headers as Record<string, string>).authorization });
    const [status, body] = handler(url);
    return new Response(JSON.stringify(body), { status });
  }));
}
beforeEach(() => {
  calls = [];
  token = "token";
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_PRODUCT_SUPABASE_URL", "https://supabase.test");
  vi.stubEnv("NEXT_PUBLIC_PRODUCT_SUPABASE_ANON_KEY", "anon");
  vi.stubEnv("NEWDRYVE_API_ORIGIN", "https://api.test");
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

const me = (over: Partial<InstructorMe> = {}): InstructorMe => ({
  profile: { role: "instructor", display_name: "Sam Reed" },
  instructor: { id: "i" },
  organisation: { id: PORTAL_SCHOOLS[0]!, name: "Chilled" },
  ...over,
});
const item = (over: Partial<DiaryItem>): DiaryItem => ({ kind: "lesson", id: "1", title: "Ann B.", starts_at: "2026-12-23T10:00:00Z", ends_at: "2026-12-23T12:00:00Z", status: "confirmed", ...over });

describe("who the portal is for", () => {
  it("lets in the school's instructors only", () => {
    expect(mayUsePortal(me())).toBe(true);
    expect(mayUsePortal(me({ organisation: { id: "another", name: "Another" } }))).toBe(false);
    expect(mayUsePortal(me({ organisation: null }))).toBe(false);
    expect(mayUsePortal(me({ profile: { role: "student" }, instructor: null }))).toBe(false);
  });

  it("sends no session to sign in, a refused one to a form that stays, and anyone else to the denied page", async () => {
    token = null;
    answer(() => [200, me()]);
    let api = await import("@/lib/instructor-portal/api");
    await expect(api.requireInstructor()).rejects.toThrow("REDIRECT /instructors/portal/login");
    expect(calls).toHaveLength(0);
    token = "token";
    answer(() => [401, {}]);
    await expect(api.portalRead("/v1/me")).rejects.toThrow("REDIRECT /instructors/portal/login?ended=1");
    answer(() => [200, me({ organisation: null })]);
    vi.resetModules();
    api = await import("@/lib/instructor-portal/api");
    await expect(api.requireInstructor()).rejects.toThrow("REDIRECT /instructors/portal/denied");
  });

  it("never sends a sign-in anywhere but the portal", () => {
    expect(safeNext("/instructors/portal/sales?month=2026-12")).toBe("/instructors/portal/sales?month=2026-12");
    for (const bad of ["//evil.test", "https://evil.test", "/instructors/portal/../ops", "/instructors/portal/login", "/instructors/portal//evil", undefined]) {
      expect(safeNext(bad)).toBe("/instructors/portal");
    }
  });

  it("signs out this browser only, not the phone", async () => {
    const { POST } = await import("@/app/instructors/portal/signout/route");
    const res = await POST();
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(res.headers.get("location")).toBe("/instructors/portal/login");
  });
});

describe("the diary", () => {
  it("asks for a month's page in pieces of 31 days, with no day twice", () => {
    expect(diaryChunks("2026-11-30", "2027-01-10")).toEqual([["2026-11-30", "2026-12-30"], ["2026-12-31", "2027-01-10"]]);
    expect(diaryChunks("2026-12-23", "2026-12-23")).toEqual([["2026-12-23", "2026-12-23"]]);
    expect(diaryChunks("2026-12-01", "2027-01-31")).toEqual([]);
    expect(diaryChunks("2026-12-02", "2026-12-01")).toEqual([]);
    expect(isDate("2026-02-30")).toBe(false);
  });

  it("joins the pieces, and passes on a failure rather than half a month", async () => {
    const { GET } = await import("@/app/instructors/portal/api/diary/route");
    const url = "https://newdryve.test/instructors/portal/api/diary?from=2026-11-30&to=2027-01-10";
    answer((u) => [200, { days: [{ date: new URL(u).searchParams.get("from") }] }]);
    expect((await (await GET(new Request(url))).json()).days).toEqual([{ date: "2026-11-30" }, { date: "2026-12-31" }]);
    expect(calls.every((c) => c.auth === "Bearer token")).toBe(true);
    answer((u) => (u.includes("from=2026-12-31") ? [500, { error: { message: "No" } }] : [200, { days: [] }]));
    expect((await GET(new Request(url))).status).toBe(500);
  });

  it("draws each kind as the app does", () => {
    expect(lookOf(item({}))).toBe("lesson");
    expect(lookOf(item({ kind: "private" }))).toBe("private");
    expect(lookOf(item({ kind: "request", status: "pending" }))).toBe("waiting");
    expect(lookOf(item({ kind: "block", offered: true }))).toBe("waiting");
    expect(lookOf(item({ kind: "block" }))).toBe("busy");
    expect(titleOf(item({ kind: "private", title: "Ann (private)" }))).toBe("Ann");
  });

  it("counts requests apart from booked lessons", () => {
    const days = [{ date: "2026-12-23", working_hours: [], items: [item({}), item({ kind: "private" }), item({ kind: "request" }), item({ kind: "block" })] }];
    expect(tally(days)).toEqual({ lessons: 2, minutes: 240, requests: 1 });
  });
});

describe("the money", () => {
  const statement: Statement = {
    lessons: 1, minutes: 60, processed: { pending_pence: 0 },
    recorded_receipts: { cash_and_bank_pence: 4000, card_after_fees_refunds_pence: 7500, cancellation_after_fees_refunds_pence: 500, total_pence: 12000 },
    paid_out: { total_pence: 0, count: 0 },
    private_lessons: { lessons: 1, recorded_pence: 8000, unpaid_pence: 0, unpriced_lessons: 0 },
    hours_sold: { blocks: 1, minutes: 600, recorded_pence: 40000, unpriced_blocks: 0 },
  };
  it("adds the three sources once each, and says when one is missing", () => {
    expect(moneyIn(statement)).toEqual({ total: 60000, complete: true });
    expect(moneyIn({ ...statement, hours_sold: null })).toEqual({ total: 20000, complete: false });
  });

  it("reads an amount exactly, or not at all", () => {
    expect([parsePounds("45.50"), parsePounds("£1,200"), parsePounds("0.29"), parsePounds("7.5")]).toEqual([4550, 120000, 29, 750]);
    for (const bad of ["", "0", "-5", "1.234", "12,50", "abc", "1e3", "200000"]) expect(parsePounds(bad)).toBeNull();
  });

  it("keeps an expense to its month and groups old categories", () => {
    const e = (over: Partial<Expense>): Expense => ({ id: "1", amount_pence: 1000, category: "fuel", description: null, incurred_on: "2026-12-31", receipt_path: null, ...over });
    const all = [e({}), e({ category: "vehicle", amount_pence: 3000 }), e({ incurred_on: "2027-01-01" })];
    expect(expensesIn(all, "2026-12")).toHaveLength(2);
    expect(byCategory(expensesIn(all, "2026-12"))).toEqual([{ label: "Maintenance", pence: 3000 }, { label: "Fuel", pence: 1000 }]);
    expect(monthFrom("2026-13", "2026-12-23")).toBe("2026-12");
  });

  it("refuses an expense sent from another site", async () => {
    const { POST } = await import("@/app/instructors/portal/api/expenses/route");
    answer(() => [200, {}]);
    const res = await POST(new Request("https://newdryve.test/instructors/portal/api/expenses", { method: "POST", body: "{}", headers: { origin: "https://evil.test", host: "newdryve.test" } }));
    expect(res.status).toBe(403);
    expect(calls).toHaveLength(0);
  });
});
