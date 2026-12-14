import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { toE164, whatsappLabel, type Operator } from "@/lib/organisations/operators";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));
const { default: OperatorsPanel } = await import("@/components/organisations/OperatorsPanel");

const operator = (over: Partial<Operator> = {}): Operator => ({
  id: "5f0c1f8e-1a2b-4c3d-8e9f-000000000001",
  organisation_id: "org-1",
  display_name: "Jo Office",
  email: "jo@school.test",
  phone_e164: null,
  status: "active",
  created_at: "2026-12-01T09:00:00.000Z",
  revoked_at: null,
  whatsapp_linked: true,
  whatsapp_number_masked: "•••• 123",
  whatsapp_linked_at: "2026-12-01T10:00:00.000Z",
  ...over,
});

const link = { code: "123456", expires_at: "2026-12-21T09:00:00.000Z", wa_url: "https://wa.me/447000000000?text=LINK%20123456", number_e164: "+447000000000" };

function respond(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  refresh.mockReset();
});

describe("operators: numbers and labels", () => {
  it("takes a UK mobile typed the usual way, or any +number, and refuses the rest", () => {
    expect(toE164("07700 900123")).toBe("+447700900123");
    expect(toE164("+44 7700 900123")).toBe("+447700900123");
    expect(toE164("0033 6 12 34 56 78")).toBe("+33612345678");
    expect(toE164("12")).toBeNull();
    expect(toE164("")).toBeNull();
  });

  it("says whether WhatsApp is linked, with the masked number", () => {
    expect(whatsappLabel(operator())).toBe("WhatsApp •••• 123");
    expect(whatsappLabel(operator({ whatsapp_linked: false, whatsapp_number_masked: null }))).toBe("WhatsApp not linked");
  });
});

describe("operators page", () => {
  it("lists active operators with their WhatsApp, and removed ones apart", () => {
    render(
      <OperatorsPanel
        operators={[
          operator(),
          operator({ id: "5f0c1f8e-1a2b-4c3d-8e9f-000000000002", display_name: "Sam Desk", whatsapp_linked: false, whatsapp_number_masked: null }),
          operator({ id: "5f0c1f8e-1a2b-4c3d-8e9f-000000000003", display_name: "Old Hand", status: "revoked", revoked_at: "2026-11-05T09:00:00.000Z" }),
        ]}
      />
    );
    const list = screen.getByRole("list", { name: "Operators" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    expect(within(list).getByText("WhatsApp •••• 123")).toBeTruthy();
    expect(within(list).getByText("WhatsApp not linked")).toBeTruthy();
    const removed = screen.getByRole("list", { name: "Removed operators" });
    expect(within(removed).getByText("Old Hand")).toBeTruthy();
    expect(within(removed).getByText("Removed 5 Nov")).toBeTruthy();
  });

  it("says there are none yet", () => {
    render(<OperatorsPanel operators={[]} />);
    expect(screen.getByText("No operators yet")).toBeTruthy();
  });

  it("adds an operator with their mobile as +44, then shows the WhatsApp link to send", async () => {
    const fetchMock = vi.fn(async () => respond({ operator: operator({ display_name: "New Person" }), whatsapp_link: link }, 201));
    vi.stubGlobal("fetch", fetchMock);
    render(<OperatorsPanel operators={[]} />);
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "New Person" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "new@school.test" } });
    fireEvent.change(screen.getByLabelText(/Mobile/), { target: { value: "07700 900123" } });
    fireEvent.click(screen.getByRole("button", { name: "Add operator" }));
    expect(await screen.findByRole("heading", { name: "Send New Person their WhatsApp link" })).toBeTruthy();
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/organisations/api/operators");
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({ display_name: "New Person", email: "new@school.test", phone_e164: "+447700900123" });
    expect(screen.getByText(link.wa_url)).toBeTruthy();
    expect(screen.getByText("LINK 123456")).toBeTruthy();
    expect(refresh).toHaveBeenCalled();
  });

  it("refuses a mobile that can't be one, without calling the API", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<OperatorsPanel operators={[]} />);
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "A" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "a@school.test" } });
    fireEvent.change(screen.getByLabelText(/Mobile/), { target: { value: "12" } });
    fireEvent.click(screen.getByRole("button", { name: "Add operator" }));
    expect(screen.getByText("Type a mobile number, like 07700 900123.")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows the API's reason when the email is taken", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => respond({ error: "That email already has a Newdryve account. Use another email for the operator.", code: "email_in_use" }, 409)));
    render(<OperatorsPanel operators={[]} />);
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "A" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "a@school.test" } });
    fireEvent.click(screen.getByRole("button", { name: "Add operator" }));
    expect((await screen.findByRole("alert")).textContent).toContain("already has a Newdryve account");
  });

  it("says when WhatsApp isn't on for the school, so there's no link", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => respond({ operator: operator({ display_name: "Lee" }), whatsapp_link: null }, 201)));
    render(<OperatorsPanel operators={[]} />);
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Lee" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "lee@school.test" } });
    fireEvent.click(screen.getByRole("button", { name: "Add operator" }));
    expect((await screen.findByRole("status")).textContent).toContain("WhatsApp isn't on for your school yet");
  });

  it("makes a new link for an operator", async () => {
    const fetchMock = vi.fn(async () => respond({ whatsapp_link: link }, 201));
    vi.stubGlobal("fetch", fetchMock);
    render(<OperatorsPanel operators={[operator()]} />);
    fireEvent.click(screen.getByRole("button", { name: "New WhatsApp link for Jo Office" }));
    expect(await screen.findByRole("heading", { name: "Send Jo Office their WhatsApp link" })).toBeTruthy();
    expect((fetchMock.mock.calls[0] as unknown as [string])[0]).toBe("/organisations/api/operators/5f0c1f8e-1a2b-4c3d-8e9f-000000000001/link-code");
  });

  it("removes an operator only after the admin confirms", async () => {
    const fetchMock = vi.fn(async () => respond({ removed: true }));
    vi.stubGlobal("fetch", fetchMock);
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    render(<OperatorsPanel operators={[operator()]} />);
    fireEvent.click(screen.getByRole("button", { name: "Remove Jo Office" }));
    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Remove Jo Office" }));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(confirm).toHaveBeenCalledTimes(2);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/organisations/api/operators/5f0c1f8e-1a2b-4c3d-8e9f-000000000001");
    expect(init.method).toBe("DELETE");
  });

  it("ADR-109: sets an operator's web password after a confirm, and says where they sign in", async () => {
    const fetchMock = vi.fn(async () => respond({ password_set: true, id: operator().id }));
    vi.stubGlobal("fetch", fetchMock);
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<OperatorsPanel operators={[operator()]} />);
    fireEvent.click(screen.getByRole("button", { name: "Set a web password for Jo Office" }));
    const form = screen.getByRole("form", { name: "Web password for Jo Office" });
    fireEvent.change(within(form).getByLabelText("New password"), { target: { value: "short" } });
    fireEvent.change(within(form).getByLabelText("Type it again"), { target: { value: "short" } });
    fireEvent.click(within(form).getByRole("button", { name: "Save password" }));
    expect(within(form).getByText("Use at least 8 characters.")).toBeTruthy();
    fireEvent.change(within(form).getByLabelText("New password"), { target: { value: "office-desk-2026" } });
    fireEvent.change(within(form).getByLabelText("Type it again"), { target: { value: "office-desk-2027" } });
    fireEvent.click(within(form).getByRole("button", { name: "Save password" }));
    expect(within(form).getByText("The two passwords don't match.")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.change(within(form).getByLabelText("Type it again"), { target: { value: "office-desk-2026" } });
    fireEvent.click(within(form).getByRole("button", { name: "Save password" }));
    expect(await screen.findByText(/Jo Office can now sign in at newdryve.com\/organisations with jo@school.test/)).toBeTruthy();
    expect(confirm).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/organisations/api/operators/5f0c1f8e-1a2b-4c3d-8e9f-000000000001/password");
    expect(JSON.parse(String(init.body))).toEqual({ password: "office-desk-2026" });
  });

  it("adds an operator with a web password when one is typed, and refuses a short one", async () => {
    const fetchMock = vi.fn(async () => respond({ operator: operator({ display_name: "Lee" }), whatsapp_link: link }, 201));
    vi.stubGlobal("fetch", fetchMock);
    render(<OperatorsPanel operators={[]} />);
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Lee" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "lee@school.test" } });
    fireEvent.change(screen.getByLabelText(/Web password/), { target: { value: "abc" } });
    fireEvent.click(screen.getByRole("button", { name: "Add operator" }));
    expect(screen.getByText("Use at least 8 characters, or leave it empty.")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText(/Web password/), { target: { value: "office-desk-2026" } });
    fireEvent.click(screen.getByRole("button", { name: "Add operator" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(JSON.parse(String((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body))).toEqual({ display_name: "Lee", email: "lee@school.test", password: "office-desk-2026" });
  });
});
