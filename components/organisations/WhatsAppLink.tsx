"use client";

import { useEffect, useState } from "react";
import { Dialog, Icon, Notice, Pill, PillLink } from "@/components/organisations/ui";
import { call, errorMessage } from "@/lib/organisations/call";
import { longDate } from "@/lib/organisations/format";
import { WHATSAPP_FAQ_URL, type OperatorWhatsAppLink } from "@/lib/organisations/operators";

/** Whether this login's WhatsApp is linked, as GET /v1/school-desk/whatsapp answers. */
export interface WhatsAppStatus {
  available: boolean;
  linked: boolean;
  number_masked: string | null;
  linked_at: string | null;
  /** Newdryve's own WhatsApp number, to message. */
  number_e164: string | null;
}

interface Made {
  whatsapp_link: OperatorWhatsAppLink | null;
  /** The link as a QR picture (a data URL), to scan off this screen. */
  qr: string | null;
}

const JOBS = ["Book a caller", "Add a learner", "Sell a package", "See the diary", "See who's waiting to confirm"];

/**
 * The operator's own WhatsApp: whether a phone is linked to this login, and a
 * link (and QR code) that links one. Sending the ready-made message from a
 * phone is what links it; nothing is linked from this screen alone.
 */
export default function WhatsAppLink({ onClose }: { onClose: () => void }) {
  const [status, setStatus] = useState<WhatsAppStatus | null>(null);
  const [made, setMade] = useState<Made | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let gone = false;
    call<WhatsAppStatus>("/organisations/api/desk/whatsapp")
      .then((data) => { if (!gone) setStatus(data); })
      .catch(() => { if (!gone) setFailed(true); });
    return () => { gone = true; };
  }, [tries]);

  async function make() {
    setBusy(true);
    setError(null);
    try {
      setMade(await call<Made>("/organisations/api/desk/whatsapp/link-code", { method: "POST" }));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const link = made?.whatsapp_link ?? null;

  return (
    <Dialog label="Newdryve on WhatsApp" onClose={onClose}>
      <h2 className="font-heading text-2xl leading-tight tracking-[-0.02em]">Newdryve on WhatsApp</h2>

      {link ? (
        <div className="mt-4" role="status">
          <p className="text-[15px] leading-[22px]">
            Scan this with the phone you&apos;ll use for the school. WhatsApp opens with a message ready. Send it, and that
            phone is linked.
          </p>
          {made?.qr ? (
            // A data URL made by our own server; next/image has nothing to optimise.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={made.qr} alt="QR code that opens WhatsApp with your link" width={220} height={220} className="mx-auto mt-4 size-[220px] rounded-inner border border-line bg-card p-2" />
          ) : null}
          <p className="mt-4 text-sm text-fg2">
            Or, on that phone, send <span className="font-semibold text-fg1">LINK {link.code}</span> to {link.number_e164} on
            WhatsApp. The link works until {longDate(link.expires_at)}.
          </p>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <PillLink small variant="secondary" href={link.wa_url} target="_blank" rel="noopener noreferrer">Open WhatsApp here</PillLink>
            <Pill small onClick={onClose}>Done</Pill>
          </div>
        </div>
      ) : made ? (
        <Notice tone="amber" icon="alert" className="mt-4">WhatsApp isn&apos;t on for your school yet. Ask your school&apos;s admin.</Notice>
      ) : failed ? (
        <div className="mt-4">
          <Notice tone="red" icon="alert" role="alert">We couldn&apos;t check WhatsApp just now. Try again in a minute.</Notice>
          <div className="mt-5 flex justify-end">
            <Pill small variant="secondary" onClick={() => { setFailed(false); setTries((n) => n + 1); }}>Try again</Pill>
          </div>
        </div>
      ) : !status ? (
        <p className="mt-4 text-sm text-fg2" role="status">Checking…</p>
      ) : !status.available ? (
        <Notice tone="amber" icon="alert" className="mt-4">WhatsApp isn&apos;t on for your school yet. Ask your school&apos;s admin.</Notice>
      ) : (
        <div className="mt-2">
          <p className="text-sm text-fg2">What you do here, you can do by message from your phone:</p>
          <ul className="mt-3 space-y-1.5">
            {JOBS.map((job) => (
              <li key={job} className="flex items-center gap-2.5 text-[15px]">
                <Icon name="check" size={18} className="shrink-0 text-primary" />
                {job}
              </li>
            ))}
          </ul>
          {status.linked ? (
            <Notice tone="mint" icon="check" className="mt-4">
              Linked to {status.number_masked ?? "your phone"}
              {status.linked_at ? ` since ${longDate(status.linked_at)}` : ""}.
              {status.number_e164 ? ` Message ${status.number_e164} and type MENU.` : ""}
            </Notice>
          ) : null}
          <p className="mt-4 text-sm text-fg2">
            <a href={WHATSAPP_FAQ_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold text-fg1 underline underline-offset-4">
              Questions about WhatsApp
            </a>
          </p>
          {error ? <Notice tone="red" icon="alert" className="mt-4">{error}</Notice> : null}
          <div className="mt-5 flex justify-end">
            <Pill small variant={status.linked ? "secondary" : "primary"} busy={busy} disabled={busy} onClick={make}>
              {busy ? "Making your link…" : status.linked ? "Link a different phone" : "Link my phone"}
            </Pill>
          </div>
        </div>
      )}
    </Dialog>
  );
}
