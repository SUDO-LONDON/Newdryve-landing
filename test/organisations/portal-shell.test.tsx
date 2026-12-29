import { describe, expect, it } from "vitest";
import { NAV, OPERATOR_NAV } from "@/components/organisations/PortalShell";

/** The owner's rule (29 Dec 2026): whatever an operator has, the school's admin has too. */
describe("the admin's menu covers the operator's", () => {
  it("has every page the operator's menu has", () => {
    const admin = new Set(NAV.map((item) => item.href));
    expect(OPERATOR_NAV.map((item) => item.href).filter((href) => !admin.has(href))).toEqual([]);
  });
});
