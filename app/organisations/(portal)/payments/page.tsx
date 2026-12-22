import { redirect } from "next/navigation";
import { getPortalRole } from "@/lib/organisations/role-server";

export const dynamic = "force-dynamic";

/**
 * Where Stripe sends someone back from the school's own Stripe setup
 * (`?stripe=return` or `?stripe=refresh`). The setup is in the admin's
 * Settings. It is no longer an operator's: Orders took the place of their
 * Payments tab (the owner's decision, 22 Dec 2026), so an old link goes there.
 */
export default async function PaymentsPage() {
  redirect((await getPortalRole()) === "operator" ? "/organisations/orders" : "/organisations/settings#payments");
}
