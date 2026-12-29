"use client";

import { useState } from "react";
import { Card, Field, Notice, Pill } from "@/components/organisations/ui";
import { apiError, readJson } from "@/lib/organisations/http";
import type { PickupProposal } from "@/lib/organisations/requests";

const ERROR_TEXT: Record<string, string> = {
  pickup_not_found: "We couldn't find that address. Add the street and postcode.",
  pickup_too_far: "That is more than half a mile from where the learner asked to be picked up. Choose somewhere closer.",
  pickup_not_on_road: "That isn't somewhere a car can stop. Choose an address on a road.",
  pickup_proposal_pending: "The learner hasn't answered your last suggestion yet.",
  booking_request_expired: "It's now too close to the lesson to change the pickup.",
  request_not_waiting: "This request changed. Refresh and try again.",
  school_pickup_not_ready: "Suggesting a pickup is not switched on yet. Try again shortly.",
};

/** What the learner has done with the school's last suggestion, in the school's words. */
export function pickupProposalText(proposal: PickupProposal | null | undefined, learner: string): string | null {
  if (!proposal) return null;
  if (proposal.status === "pending") return `You suggested ${proposal.pickup_address}. ${learner} hasn't answered yet; you can book once they do.`;
  if (proposal.status === "accepted") return `${learner} accepted ${proposal.pickup_address}. That is the pickup now.`;
  if (proposal.status === "declined") return `${learner} declined ${proposal.pickup_address}. Their own pickup stands. You can suggest another.`;
  return null;
}

/**
 * The school suggests another pickup on a request it holds. The learner
 * accepts or declines it in the app, as they do an instructor's suggestion,
 * and the school can suggest again after a decline.
 */
export default function PickupSuggestion({
  requestId,
  organisationId,
  learner,
  proposal,
  onSent,
}: {
  requestId: string;
  organisationId?: string;
  learner: string;
  proposal: PickupProposal | null | undefined;
  onSent: () => void;
}) {
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const waiting = proposal?.status === "pending" || Boolean(sent);
  const state = sent ? `You suggested ${sent}. ${learner} hasn't answered yet; you can book once they do.` : pickupProposalText(proposal, learner);
  const trimmed = address.trim();

  async function submit() {
    if (busy || trimmed.length < 5) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/organisations/api/requests/${requestId}/pickup-proposals`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ pickup_address: trimmed, ...(organisationId ? { organisation_id: organisationId } : {}) }),
      });
      const body = await readJson(response);
      if (!response.ok) {
        const info = apiError(body, response.status, "Could not send that.");
        setError((info.code && ERROR_TEXT[info.code]) || info.message);
        return;
      }
      setSent(trimmed);
      setAddress("");
      onSent();
    } catch {
      setError("Could not reach the server. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="space-y-3">
      <p className="text-[15px] font-semibold leading-[21px]">Suggest a different pickup</p>
      {state ? (
        <Notice tone={proposal?.status === "declined" && !sent ? "amber" : "mint"} icon={waiting ? "clock" : "check"} role="status">
          <p>{state}</p>
        </Notice>
      ) : null}
      {waiting ? null : (
        <>
          <Field
            label="Pickup address"
            help={`Within half a mile of where ${learner} asked to be picked up. They accept or decline it in the app.`}
            value={address}
            maxLength={300}
            onChange={(event) => setAddress(event.target.value)}
            disabled={busy}
          />
          {error ? (
            <Notice tone="red" icon="alert" role="alert">
              <p>{error}</p>
            </Notice>
          ) : null}
          <Pill variant="outline" small busy={busy} onClick={submit} disabled={busy || trimmed.length < 5}>
            {busy ? "Sending…" : "Send to the learner"}
          </Pill>
        </>
      )}
    </Card>
  );
}
