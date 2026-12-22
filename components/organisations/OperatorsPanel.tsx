"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Card, CardHeader, EmptyCopy, Field, Notice, Pill, StatusPill } from "@/components/organisations/ui";
import { longDate, shortDate } from "@/lib/organisations/format";
import {
  toE164,
  whatsappLabel,
  type AddOperatorResponse,
  type Operator,
  type OperatorWhatsAppLink,
} from "@/lib/organisations/operators";

type Shown = { name: string; link: OperatorWhatsAppLink | null };

async function send<T>(url: string, method: "POST" | "DELETE", body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok) throw new Error(data?.error || "Something went wrong. Try again.");
  return data as T;
}

/**
 * The school's operators: who they are, whether their WhatsApp is linked, and
 * the link that links it. Adding one makes their login and a WhatsApp link to
 * send them; removing one stops WhatsApp answering them as the school. With a
 * web password (ADR-109) they also sign in here, to Calendar, Students and
 * Packages only.
 */
export default function OperatorsPanel({ operators }: { operators: Operator[] }) {
  const router = useRouter();
  const active = operators.filter((operator) => operator.status === "active");
  const removed = operators.filter((operator) => operator.status !== "active");
  const [shown, setShown] = useState<Shown | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [passwordFor, setPasswordFor] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  async function newLink(operator: Operator) {
    setBusy(`link:${operator.id}`);
    setError(null);
    try {
      const data = await send<{ whatsapp_link: OperatorWhatsAppLink }>(
        `/organisations/api/operators/${encodeURIComponent(operator.id)}/link-code`,
        "POST",
        {}
      );
      setShown({ name: operator.display_name, link: data.whatsapp_link });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      setBusy(null);
    }
  }

  async function remove(operator: Operator) {
    if (!window.confirm(`Remove ${operator.display_name}? WhatsApp stops answering them as your school straight away.`)) return;
    setBusy(`remove:${operator.id}`);
    setError(null);
    try {
      await send(`/organisations/api/operators/${encodeURIComponent(operator.id)}`, "DELETE");
      if (shown?.name === operator.display_name) setShown(null);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      {shown ? <LinkCard shown={shown} onDone={() => setShown(null)} /> : null}
      {saved ? <Notice tone="mint" icon="check" role="status">{saved}</Notice> : null}

      <Card aria-labelledby="operators-heading">
        <CardHeader id="operators-heading" title="Your operators" note={active.length ? `${active.length} active` : undefined} />
        {error ? <Notice tone="red" icon="alert" className="mt-4">{error}</Notice> : null}
        {active.length === 0 ? (
          <EmptyCopy
            icon="phone"
            title="No operators yet"
            body="Add the people who answer your phone, and they can book callers from WhatsApp."
          />
        ) : (
          <ul className="mt-2" aria-label="Operators">
            {active.map((operator, index) => (
              <li key={operator.id} className={`flex flex-wrap items-start justify-between gap-3 py-4 ${index ? "border-t-[1.5px] border-line" : ""}`}>
                <div className="min-w-0 space-y-1.5">
                  <div>
                    <p className="text-base font-semibold">{operator.display_name}</p>
                    <p className="text-sm text-fg2 [overflow-wrap:anywhere]">{operator.email}</p>
                  </div>
                  <StatusPill label={whatsappLabel(operator)} tone={operator.whatsapp_linked ? "mint" : "grey"} />
                  {passwordFor === operator.id ? (
                    <WebPassword
                      operator={operator}
                      onCancel={() => setPasswordFor(null)}
                      onSaved={() => {
                        setPasswordFor(null);
                        setSaved(`${operator.display_name} can now sign in at newdryve.com/organisations with ${operator.email} and that password.`);
                      }}
                    />
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Pill
                    variant="secondary"
                    small
                    disabled={busy !== null}
                    onClick={() => { setSaved(null); setPasswordFor(passwordFor === operator.id ? null : operator.id); }}
                    aria-label={`Set a web password for ${operator.display_name}`}
                  >
                    Web password
                  </Pill>
                  <Pill
                    variant="secondary"
                    small
                    busy={busy === `link:${operator.id}`}
                    disabled={busy !== null}
                    onClick={() => newLink(operator)}
                    aria-label={`New WhatsApp link for ${operator.display_name}`}
                  >
                    {busy === `link:${operator.id}` ? "Making a link…" : "New link"}
                  </Pill>
                  <Pill
                    variant="danger"
                    small
                    busy={busy === `remove:${operator.id}`}
                    disabled={busy !== null}
                    onClick={() => remove(operator)}
                    aria-label={`Remove ${operator.display_name}`}
                  >
                    {busy === `remove:${operator.id}` ? "Removing…" : "Remove"}
                  </Pill>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <AddOperator
        onAdded={(data) => {
          setShown({ name: data.operator.display_name, link: data.whatsapp_link });
          router.refresh();
        }}
      />

      {removed.length ? (
        <Card aria-labelledby="removed-heading">
          <CardHeader id="removed-heading" title="Removed" />
          <ul className="mt-2" aria-label="Removed operators">
            {removed.map((operator, index) => (
              <li key={operator.id} className={`flex flex-wrap items-baseline justify-between gap-2 py-3 ${index ? "border-t-[1.5px] border-line" : ""}`}>
                <span className="font-semibold">{operator.display_name}</span>
                <span className="text-sm text-fg2">{operator.revoked_at ? `Removed ${shortDate(operator.revoked_at)}` : "Removed"}</span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}

/** An operator's web password: at least 8 characters, typed twice, then a confirm step. */
function WebPassword({ operator, onCancel, onSaved }: { operator: Operator; onCancel: () => void; onSaved: () => void }) {
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password.length < 8) return setError("Use at least 8 characters.");
    if (password !== again) return setError("The two passwords don't match.");
    if (!window.confirm(`Set this as ${operator.display_name}'s web password? Any password they had stops working.`)) return;
    setSaving(true);
    setError(null);
    try {
      await send(`/organisations/api/operators/${encodeURIComponent(operator.id)}/password`, "POST", { password });
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="mt-3 max-w-sm space-y-3" onSubmit={submit} aria-label={`Web password for ${operator.display_name}`}>
      <Field label="New password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" minLength={8} maxLength={128} required help="At least 8 characters. Tell them it yourself." />
      <Field label="Type it again" type="password" value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" maxLength={128} required />
      {error ? <Notice tone="red" icon="alert">{error}</Notice> : null}
      <div className="flex flex-wrap gap-2">
        <Pill type="submit" small busy={saving} disabled={saving || !password || !again}>{saving ? "Saving…" : "Save password"}</Pill>
        <Pill variant="secondary" small onClick={onCancel} disabled={saving}>Cancel</Pill>
      </div>
    </form>
  );
}

function AddOperator({ onAdded }: { onAdded: (data: AddOperatorResponse) => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [mobile, setMobile] = useState("");
  const [mobileError, setMobileError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const phone = mobile.trim() ? toE164(mobile) : null;
    if (mobile.trim() && !phone) {
      setMobileError("Type a mobile number, like 07700 900123.");
      return;
    }
    setMobileError(null);
    if (password && password.length < 8) {
      setPasswordError("Use at least 8 characters, or leave it empty.");
      return;
    }
    setPasswordError(null);
    setSaving(true);
    try {
      const data = await send<AddOperatorResponse>("/organisations/api/operators", "POST", {
        display_name: name.trim(),
        email: email.trim(),
        ...(phone ? { phone_e164: phone } : {}),
        ...(password ? { password } : {}),
      });
      setName("");
      setEmail("");
      setPassword("");
      setMobile("");
      onAdded(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card aria-labelledby="add-operator-heading">
      <CardHeader id="add-operator-heading" title="Add an operator" />
      <p className="mt-1 text-sm text-fg2">
        Use an email they don&apos;t already use for Newdryve. You get a WhatsApp link to send them. With a web password
        they can also sign in at newdryve.com/organisations, where they see only Calendar, Students, Packages and Orders.
      </p>
      <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={submit}>
        <Field label="Name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} autoComplete="off" />
        <Field label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={254} autoComplete="off" />
        <Field
          label="Mobile"
          optional
          type="tel"
          inputMode="tel"
          value={mobile}
          onChange={(e) => setMobile(e.target.value)}
          error={mobileError}
          help="The phone they'll use for the school."
          autoComplete="off"
        />
        <Field
          label="Web password"
          optional
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={passwordError}
          help="At least 8 characters. Leave it empty for WhatsApp only; you can set one later."
          autoComplete="new-password"
          maxLength={128}
        />
        <div className="flex items-end">
          <Pill type="submit" busy={saving} disabled={saving || !name.trim() || !email.trim()}>
            {saving ? "Adding…" : "Add operator"}
          </Pill>
        </div>
        {error ? <Notice tone="red" icon="alert" className="sm:col-span-2">{error}</Notice> : null}
      </form>
    </Card>
  );
}

function LinkCard({ shown, onDone }: { shown: Shown; onDone: () => void }) {
  const [copied, setCopied] = useState<"yes" | "failed" | null>(null);
  const { name, link } = shown;

  async function copy() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link.wa_url);
      setCopied("yes");
    } catch {
      setCopied("failed");
    }
  }

  if (!link) {
    return (
      <Notice tone="amber" icon="alert" title={`${name} is added`} role="status">
        <p>WhatsApp isn&apos;t on for your school yet, so there&apos;s no link to send. Make a new link once it is.</p>
      </Notice>
    );
  }

  return (
    <Card tone="mint" aria-labelledby="link-heading" role="status">
      <CardHeader id="link-heading" title={`Send ${name} their WhatsApp link`} />
      <p className="mt-2 text-[15px] leading-[22px]">
        They open it on the phone they&apos;ll use for the school. WhatsApp opens with a message ready, and sending it links
        their number. The link works until {longDate(link.expires_at)}.
      </p>
      <p className="mt-3 rounded-field bg-card px-4 py-3 text-sm [overflow-wrap:anywhere]">{link.wa_url}</p>
      <p className="mt-2 text-sm text-on-tint">
        Or they can send <span className="font-semibold">LINK {link.code}</span> to {link.number_e164} on WhatsApp.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Pill variant="primary" small icon={copied === "yes" ? "check" : "copy"} onClick={copy}>
          {copied === "yes" ? "Copied" : "Copy link"}
        </Pill>
        <Pill variant="outline" small onClick={onDone}>Done</Pill>
      </div>
      {copied === "failed" ? <p className="mt-2 text-sm text-red-ink" role="alert">Couldn&apos;t copy. Select the link and copy it.</p> : null}
    </Card>
  );
}
