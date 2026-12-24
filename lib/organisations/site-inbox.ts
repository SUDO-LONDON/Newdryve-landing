/**
 * What comes in from the school's own website, as the portal shows it:
 * messages from its form on Website enquiries
 * (`GET /v1/school-desk/site/enquiries`) and orders paid through its checkout
 * on Orders (`GET /v1/school-desk/site/orders`). Client-safe.
 */

export interface SiteEnquiry {
  id: string;
  created_at: string;
  name: string;
  email: string | null;
  phone: string | null;
  postcode: string | null;
  topic: string | null;
  message: string;
  /** The page of the website it was sent from, as a path. */
  page: string | null;
  /** False: saved here, but the email to the school did not go. */
  emailed: boolean;
  handled_at: string | null;
  handled_by: { name: string } | null;
}

export interface SiteEnquiriesResponse {
  connected: boolean;
  enquiries: SiteEnquiry[];
  more: boolean;
}

export type SiteOrderStatus = "paid" | "processing" | "part_refunded" | "refunded";

export interface SiteOrder {
  id: string;
  created_at: string;
  status: SiteOrderStatus;
  total_pence: number;
  refunded_pence: number;
  items: Array<{ name: string; quantity: number; total_pence: number }>;
  slot: { date: string; time: string } | null;
  detail: { label: string; value: string } | null;
  /** What the website's own form asked, such as the young driver's date of birth. Absent from an older API. */
  answers?: Array<{ label: string; value: string }>;
  customer: { name: string | null; email: string | null; phone: string | null };
  address: string[] | null;
  /** What reaches the school after Stripe's fee. Null for an operator, before the money is in, or once any is refunded. */
  money?: { fee_pence: number; net_pence: number; available_on: string } | null;
}

export interface SiteOrdersResponse {
  connected: boolean;
  orders: SiteOrder[];
  more: boolean;
}

export const ORDER_STATUS: Record<SiteOrderStatus, { label: string; tone: "mint" | "amber" | "grey" }> = {
  paid: { label: "Paid", tone: "mint" },
  processing: { label: "Payment processing", tone: "amber" },
  part_refunded: { label: "Part refunded", tone: "amber" },
  refunded: { label: "Refunded", tone: "grey" },
};

/** A link that writes to this address and nothing else: what was typed can't add a subject, a copy or a body. */
export function mailHref(email: string): string {
  return `mailto:${encodeURIComponent(email).replace("%40", "@")}`;
}

/** A link that calls this number, or null when there are no digits in it. */
export function telHref(phone: string): string | null {
  const digits = phone.replace(/[^\d+]/g, "");
  return /\d/.test(digits) ? `tel:${digits}` : null;
}

/** "9:00am" from the 24-hour start time an order carries. */
export function slotTime(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  return `${h! % 12 === 0 ? 12 : h! % 12}:${String(m).padStart(2, "0")}${h! < 12 ? "am" : "pm"}`;
}
