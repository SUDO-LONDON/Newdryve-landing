/**
 * A school's operators (Newdryve `docs/contracts/school-desk.md`): the people
 * who answer its phone and book callers from WhatsApp. Client-safe.
 *
 *   GET    /v1/organisations/me/operators                 the list, removed ones too
 *   POST   /v1/organisations/me/operators                 { display_name, email, phone_e164? }
 *   POST   /v1/organisations/me/operators/:id/link-code   a new WhatsApp link
 *   DELETE /v1/organisations/me/operators/:id             remove them
 */

import { SITE_URL } from "@/lib/env";

/** The questions and answers on the school desk on WhatsApp, in the public FAQ (newdryve.com/faq). */
export const WHATSAPP_FAQ_URL = `${SITE_URL}/faq#schools-whatsapp-desk`;

export interface Operator {
  id: string;
  organisation_id: string;
  display_name: string;
  email: string;
  phone_e164: string | null;
  status: "active" | "revoked";
  created_at: string;
  revoked_at: string | null;
  whatsapp_linked: boolean;
  whatsapp_number_masked: string | null;
  whatsapp_linked_at: string | null;
}

/** A link that opens WhatsApp with "LINK <code>" ready to send. Null when the school has no WhatsApp yet. */
export interface OperatorWhatsAppLink {
  code: string;
  expires_at: string;
  wa_url: string;
  number_e164: string;
}

export interface OperatorsResponse {
  items: Operator[];
}

export interface AddOperatorResponse {
  operator: Operator;
  whatsapp_link: OperatorWhatsAppLink | null;
}

/**
 * A mobile number as the API takes it (+<country><number>), or null when it
 * cannot be one. A UK number may be typed the usual way, 07700 900123.
 */
export function toE164(input: string): string | null {
  const compact = input.replace(/[\s().-]/g, "");
  if (!compact) return null;
  let e164 = compact;
  if (e164.startsWith("00")) e164 = `+${e164.slice(2)}`;
  else if (e164.startsWith("0")) e164 = `+44${e164.slice(1)}`;
  else if (!e164.startsWith("+")) e164 = `+${e164}`;
  return /^\+[1-9]\d{6,14}$/.test(e164) ? e164 : null;
}

/** What the WhatsApp pill says for an operator. */
export function whatsappLabel(operator: Pick<Operator, "whatsapp_linked" | "whatsapp_number_masked">): string {
  if (!operator.whatsapp_linked) return "WhatsApp not linked";
  return operator.whatsapp_number_masked ? `WhatsApp ${operator.whatsapp_number_masked}` : "WhatsApp linked";
}
