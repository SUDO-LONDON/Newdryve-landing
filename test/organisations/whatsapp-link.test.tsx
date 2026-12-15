import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const orgProxy = vi.fn<(request: Request, path: string, method: string) => Promise<Response>>();
vi.mock("@/lib/organisations/portal", () => ({ orgProxy }));
const { default: WhatsAppLink } = await import("@/components/organisations/WhatsAppLink");
const { POST } = await import("@/app/organisations/api/desk/whatsapp/link-code/route");
const { GET } = await import("@/app/organisations/api/desk/whatsapp/route");

function respond(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

const link = { code: "K7M2QX", expires_at: "2026-12-22T10:00:00.000Z", wa_url: "https://wa.me/447700900999?text=LINK%20K7M2QX", number_e164: "+447700900999" };
const unlinked = { available: true, linked: false, number_masked: null, linked_at: null, number_e164: "+447700900999" };

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  orgProxy.mockReset();
});

describe("Link WhatsApp, for an operator", () => {
  it("says what can be done by message, then makes a link to scan or send", async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url === "/organisations/api/desk/whatsapp" && !init) return respond(unlinked);
      if (url === "/organisations/api/desk/whatsapp/link-code" && init?.method === "POST") return respond({ whatsapp_link: link, qr: "data:image/png;base64,AAAA" }, 201);
      throw new Error(`unexpected ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);
    const onClose = vi.fn();
    render(<WhatsAppLink onClose={onClose} />);
    const box = screen.getByRole("dialog", { name: "Newdryve on WhatsApp" });
    expect(within(box).getByText("Checking…")).toBeTruthy();
    expect(await within(box).findByText("Book a caller")).toBeTruthy();
    expect(within(box).getByText("Sell a package")).toBeTruthy();
    // Nothing is made until it is asked for.
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fireEvent.click(within(box).getByRole("button", { name: "Link my phone" }));
    const qr = await within(box).findByRole("img", { name: "QR code that opens WhatsApp with your link" });
    expect(qr.getAttribute("src")).toBe("data:image/png;base64,AAAA");
    expect(box.textContent).toContain("send LINK K7M2QX to +447700900999 on WhatsApp");
    expect(box.textContent).toContain("The link works until 22 December 2026");
    const open = within(box).getByRole("link", { name: "Open WhatsApp here" });
    expect(open.getAttribute("href")).toBe(link.wa_url);
    expect(open.getAttribute("rel")).toContain("noopener");
    fireEvent.click(within(box).getByRole("button", { name: "Done" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("says which phone is linked, and can link a different one", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => respond({ ...unlinked, linked: true, number_masked: "•••• 123", linked_at: "2026-12-15T09:00:00.000Z" })));
    render(<WhatsAppLink onClose={() => {}} />);
    expect(await screen.findByText(/Linked to •••• 123 since 15 December 2026\. Message \+447700900999 and type MENU\./)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Link a different phone" })).toBeTruthy();
  });

  it("says so plainly when WhatsApp isn't on for the school", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => respond({ ...unlinked, available: false, number_e164: null })));
    render(<WhatsAppLink onClose={() => {}} />);
    expect(await screen.findByText(/WhatsApp isn't on for your school yet/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Link my phone" })).toBeNull();
  });

  it("says when it couldn't check, without guessing, and tries again when asked", async () => {
    const fetchMock = vi.fn(async () => respond({ error: "Not found" }, 404));
    vi.stubGlobal("fetch", fetchMock);
    render(<WhatsAppLink onClose={() => {}} />);
    expect((await screen.findByRole("alert")).textContent).toContain("We couldn't check WhatsApp just now.");
    expect(screen.queryByText(/isn't on for your school/)).toBeNull();
    fetchMock.mockImplementation(async () => respond(unlinked));
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("button", { name: "Link my phone" })).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("shows the API's words when a link can't be made", async () => {
    vi.stubGlobal("fetch", vi.fn(async (_url: string, init?: RequestInit) =>
      init?.method === "POST" ? respond({ error: "Only an operator can link a phone here." }, 403) : respond(unlinked)));
    render(<WhatsAppLink onClose={() => {}} />);
    fireEvent.click(await screen.findByRole("button", { name: "Link my phone" }));
    expect(await screen.findByText("Only an operator can link a phone here.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Link my phone" })).toBeTruthy();
  });
});

describe("the WhatsApp link routes", () => {
  const request = (method: string) => new Request("http://internal:3000/organisations/api/desk/whatsapp/link-code", { method, headers: { host: "newdryve.com" } });

  it("asks the API for the operator's own status", async () => {
    orgProxy.mockResolvedValueOnce(respond(unlinked));
    const res = await GET(request("GET"));
    expect(orgProxy).toHaveBeenCalledWith(expect.any(Request), "/v1/school-desk/whatsapp", "GET");
    expect(await res.json()).toEqual(unlinked);
  });

  it("adds the link as a QR picture, drawn on the server", async () => {
    orgProxy.mockResolvedValueOnce(respond({ whatsapp_link: link }, 201));
    const res = await POST(request("POST"));
    expect(orgProxy).toHaveBeenCalledWith(expect.any(Request), "/v1/school-desk/whatsapp/link-code", "POST");
    expect(res.status).toBe(201);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = await res.json();
    expect(body.whatsapp_link).toEqual(link);
    expect(body.qr).toMatch(/^data:image\/png;base64,[A-Za-z0-9+/=]{200,}$/);
  });

  it("draws nothing for a link that isn't https, and passes a refusal through untouched", async () => {
    orgProxy.mockResolvedValueOnce(respond({ whatsapp_link: { ...link, wa_url: "javascript:alert(1)" } }, 201));
    expect((await (await POST(request("POST"))).json()).qr).toBeNull();

    orgProxy.mockResolvedValueOnce(respond({ error: "WhatsApp isn't on for your school yet.", code: "assistant_unavailable" }, 404));
    const refused = await POST(request("POST"));
    expect(refused.status).toBe(404);
    expect(await refused.json()).toEqual({ error: "WhatsApp isn't on for your school yet.", code: "assistant_unavailable" });
  });
});
