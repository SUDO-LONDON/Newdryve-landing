"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { HoldFlow, Waiting, type CallerPrefill } from "@/components/organisations/DeskBoard";
import { Card, CardHeader, EmptyCopy, Field, Notice, Pill, Segmented, Select, StatusPill } from "@/components/organisations/ui";
import { call, errorMessage, retryKey } from "@/lib/organisations/call";
import {
  nationalMobile,
  ukMobile,
  type DeskHold,
  type DeskLearner,
  type DeskLearnerAdded,
  type DeskLearnersResponse,
  type DeskPackage,
  type DeskSchool,
} from "@/lib/organisations/desk";
import { gbp } from "@/lib/organisations/format";

type Mode =
  | { kind: "hold"; prefill?: CallerPrefill }
  | { kind: "add" }
  | { kind: "sell"; prefill?: { name: string; mobile: string } }
  | null;

/**
 * Students (ADR-109): the school's learners, and the three things the office
 * does for them: hold a first lesson, add them to the list, sell them a
 * package. Below, every time held at the school that waits for its caller.
 */
export default function StudentsBoard({
  school,
  learners,
  packages,
  holds,
}: {
  school: DeskSchool;
  learners: DeskLearner[];
  packages: DeskPackage[];
  holds: DeskHold[];
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(null);
  const [done, setDone] = useState<string | null>(null);
  const close = () => setMode(null);
  const finished = (text: string) => {
    setMode(null);
    setDone(text);
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <Pill icon="calendar" variant={mode?.kind === "hold" ? "primary" : "secondary"} onClick={() => { setDone(null); setMode({ kind: "hold" }); }}>
          Hold a first lesson
        </Pill>
        <Pill icon="plus" variant={mode?.kind === "add" ? "primary" : "secondary"} onClick={() => { setDone(null); setMode({ kind: "add" }); }}>
          Add a learner
        </Pill>
        <Pill icon="gift" variant={mode?.kind === "sell" ? "primary" : "secondary"} onClick={() => { setDone(null); setMode({ kind: "sell" }); }}>
          Sell a package
        </Pill>
      </div>

      {done ? <Notice tone="mint" icon="check" role="status">{done}</Notice> : null}

      {mode?.kind === "hold" ? (
        <HoldFlow key={JSON.stringify(mode.prefill ?? {})} school={school} initial={mode.prefill} onClose={close} />
      ) : mode?.kind === "add" ? (
        <AddLearner onCancel={close} onAdded={(added) => finished(added.already_listed
          ? `${added.learner.name} was already on your list. Their details are updated.`
          : `${added.learner.name} is on your list.`)} />
      ) : mode?.kind === "sell" ? (
        <SellPackage
          key={JSON.stringify(mode.prefill ?? {})}
          learners={learners}
          packages={packages}
          prefill={mode.prefill}
          onCancel={close}
          onSold={(text) => finished(text)}
        />
      ) : null}

      <Learners
        initial={learners}
        onBook={(l) => { setDone(null); setMode({ kind: "hold", prefill: { name: l.name, mobile: nationalMobile(l.phone_e164), postcode: l.pickup_postcode, transmission: l.transmission } }); }}
        onSell={(l) => { setDone(null); setMode({ kind: "sell", prefill: { name: l.name, mobile: nationalMobile(l.phone_e164) } }); }}
      />

      <Waiting holds={holds} onChange={() => router.refresh()} />
    </div>
  );
}

function Learners({ initial, onBook, onSell }: { initial: DeskLearner[]; onBook: (l: DeskLearner) => void; onSell: (l: DeskLearner) => void }) {
  const [q, setQ] = useState("");
  const [found, setFound] = useState<DeskLearner[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const searching = q.trim().length >= 2;

  // A search a moment after typing stops; nothing typed is the school's list.
  useEffect(() => {
    if (!searching) return;
    let gone = false;
    const timer = window.setTimeout(() => {
      call<DeskLearnersResponse>(`/organisations/api/desk/learners?q=${encodeURIComponent(q.trim())}`)
        .then((data) => { if (!gone) { setFound(data.items ?? []); setError(null); } })
        .catch((e) => { if (!gone) setError(errorMessage(e)); });
    }, 300);
    return () => { gone = true; window.clearTimeout(timer); };
  }, [q, searching]);

  const list = searching ? found ?? [] : initial;

  return (
    <Card aria-labelledby="learners-heading">
      <CardHeader id="learners-heading" title="Learners" note={searching ? undefined : initial.length ? `${initial.length} recent` : undefined} />
      <div className="mt-4 max-w-md">
        <Field
          label="Find a learner"
          type="search"
          placeholder="Name or mobile"
          value={q}
          onChange={(e) => { setQ(e.target.value); setFound(null); }}
          autoComplete="off"
        />
      </div>
      {error ? <Notice tone="red" icon="alert" className="mt-4">{error}</Notice> : null}
      {searching && found === null && !error ? (
        <p className="mt-4 text-sm text-fg2" role="status">Searching…</p>
      ) : list.length === 0 ? (
        <EmptyCopy
          icon="users"
          title={searching ? "Nobody by that name or mobile" : "No learners yet"}
          body={searching ? "Check the spelling, or add them as a new learner." : "Learners appear here once you add them, hold a lesson for them or sell them a package."}
        />
      ) : (
        <ul className="mt-2" aria-label={searching ? "Learners found" : "Your learners"}>
          {list.map((l, index) => (
            <li key={l.key} className={`flex flex-wrap items-start justify-between gap-3 py-4 ${index ? "border-t-[1.5px] border-line" : ""}`}>
              <div className="min-w-0 space-y-1">
                <p className="text-base font-semibold">{l.name}</p>
                <p className="text-sm text-fg2">
                  {l.phone_e164 ? nationalMobile(l.phone_e164) : l.phone_last_digits ? `Mobile ending ${l.phone_last_digits}` : "No mobile"}
                  {l.pickup_postcode ? `, ${l.pickup_postcode}` : ""}
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {l.upcoming[0] ? <StatusPill label={`Next: ${l.upcoming[0].when_label} with ${l.upcoming[0].instructor_first_name}`} tone="mint" /> : null}
                  {l.waiting_to_confirm.map((w) => <StatusPill key={w.hold_id} label={`Held: ${w.when_label}`} tone="amber" />)}
                  {l.hours.map((h, i) => <StatusPill key={`${h.name}-${i}`} label={`${h.name}: ${h.hours_left_label} left`} tone="grey" />)}
                  {!l.has_account ? <StatusPill label="No app account yet" tone="grey" /> : null}
                </div>
              </div>
              {l.phone_e164 ? (
                <div className="flex flex-wrap gap-2">
                  <Pill small onClick={() => onBook(l)} aria-label={`Book a lesson for ${l.name}`}>Book a lesson</Pill>
                  <Pill small variant="secondary" onClick={() => onSell(l)} aria-label={`Sell ${l.name} a package`}>Sell a package</Pill>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function AddLearner({ onCancel, onAdded }: { onCancel: () => void; onAdded: (added: DeskLearnerAdded) => void }) {
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [mobileError, setMobileError] = useState<string | null>(null);
  const [postcode, setPostcode] = useState("");
  const [gearbox, setGearbox] = useState<"any" | "manual" | "auto">("any");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ukMobile(mobile)) {
      setMobileError("Type a UK mobile, like 07700 900123.");
      return;
    }
    setMobileError(null);
    setBusy(true);
    setError(null);
    try {
      const added = await call<DeskLearnerAdded>("/organisations/api/desk/learners", {
        method: "POST",
        body: {
          name: name.trim(),
          mobile: mobile.trim(),
          ...(postcode.trim() ? { pickup_postcode: postcode.trim() } : {}),
          ...(gearbox !== "any" ? { transmission: gearbox } : {}),
        },
      });
      onAdded(added);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card aria-labelledby="add-heading">
      <CardHeader id="add-heading" title="Add a learner" action={<Pill variant="secondary" small icon="x" onClick={onCancel}>Close</Pill>} />
      <p className="mt-1 text-sm text-fg2">They go on your list so anyone in the office can find them, hold a lesson or sell them hours. Nothing is sent to them.</p>
      <form className="mt-4 space-y-4" onSubmit={submit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} autoComplete="off" />
          <Field label="Mobile" type="tel" inputMode="tel" value={mobile} onChange={(e) => setMobile(e.target.value)} error={mobileError} required autoComplete="off" />
          <Field label="Pickup postcode" optional value={postcode} onChange={(e) => setPostcode(e.target.value)} maxLength={10} autoComplete="off" />
          <div className="space-y-2">
            <p className="text-[15px] font-semibold">Gearbox</p>
            <Segmented
              label="Gearbox"
              value={gearbox}
              onChange={setGearbox}
              options={[{ value: "any", label: "Either" }, { value: "manual", label: "Manual" }, { value: "auto", label: "Automatic" }]}
            />
          </div>
        </div>
        {error ? <Notice tone="red" icon="alert">{error}</Notice> : null}
        <Pill type="submit" busy={busy} disabled={busy || !name.trim() || !mobile.trim()}>{busy ? "Adding…" : "Add learner"}</Pill>
      </form>
    </Card>
  );
}

function SellPackage({
  learners,
  packages,
  prefill,
  onCancel,
  onSold,
}: {
  learners: DeskLearner[];
  packages: DeskPackage[];
  prefill?: { name: string; mobile: string };
  onCancel: () => void;
  onSold: (text: string) => void;
}) {
  const known = learners.filter((l) => l.phone_e164);
  const [learnerKey, setLearnerKey] = useState("");
  const [name, setName] = useState(prefill?.name ?? "");
  const [mobile, setMobile] = useState(prefill?.mobile ?? "");
  const [mobileError, setMobileError] = useState<string | null>(null);
  const [packageId, setPackageId] = useState(packages[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const chosen = packages.find((p) => p.id === packageId);

  function choose(key: string) {
    setLearnerKey(key);
    const learner = known.find((l) => l.key === key);
    if (!learner) return;
    setName(learner.name);
    setMobile(nationalMobile(learner.phone_e164));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ukMobile(mobile)) {
      setMobileError("Type a UK mobile, like 07700 900123.");
      return;
    }
    if (!chosen) return;
    setMobileError(null);
    const price = chosen.price_pence != null ? ` (${gbp(chosen.price_pence)})` : "";
    if (!window.confirm(`Record that ${name.trim()} paid you for ${chosen.name}${price}? Nothing is charged through Newdryve.`)) return;
    setBusy(true);
    setError(null);
    try {
      await call("/organisations/api/desk/learner-packages", {
        method: "POST",
        idempotencyKey: retryKey("sale"),
        body: { learner_name: name.trim(), mobile: mobile.trim(), package_id: chosen.id },
      });
      onSold(`${chosen.name} recorded for ${name.trim()}. Their lessons can now be paid with these hours.`);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card aria-labelledby="sell-heading">
      <CardHeader id="sell-heading" title="Sell a package" action={<Pill variant="secondary" small icon="x" onClick={onCancel}>Close</Pill>} />
      <p className="mt-1 text-sm text-fg2">For a learner who has paid you for a package. You take the payment yourself; Newdryve keeps count of their hours.</p>
      {packages.length === 0 ? (
        <EmptyCopy icon="gift" title="No packages on sale" body="Your school's admin adds the packages you sell under Packages." />
      ) : (
        <form className="mt-4 space-y-4" onSubmit={submit}>
          <div className="grid gap-4 sm:grid-cols-2">
            {known.length && !prefill ? (
              <Select label="Learner" value={learnerKey} onChange={(e) => (e.target.value ? choose(e.target.value) : setLearnerKey(""))} className="sm:col-span-2">
                <option value="">Someone new</option>
                {known.map((l) => <option key={l.key} value={l.key}>{l.name}{l.phone_last_digits ? `, mobile ending ${l.phone_last_digits}` : ""}</option>)}
              </Select>
            ) : null}
            <Field label="Name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} autoComplete="off" />
            <Field label="Mobile" type="tel" inputMode="tel" value={mobile} onChange={(e) => setMobile(e.target.value)} error={mobileError} required autoComplete="off" />
            <Select label="Package" value={packageId} onChange={(e) => setPackageId(e.target.value)} className="sm:col-span-2">
              {packages.map((p) => (
                <option key={p.id} value={p.id}>{p.name}{p.hours_label ? `, ${p.hours_label}` : ""}{p.price_pence != null ? `, ${gbp(p.price_pence)}` : ""}</option>
              ))}
            </Select>
          </div>
          {chosen ? (
            <p className="text-sm text-fg2">
              {[chosen.hours_label, chosen.category_label, chosen.lesson_times_label, chosen.valid_months ? `valid for ${chosen.valid_months} months` : null].filter(Boolean).join(", ")}
            </p>
          ) : null}
          {error ? <Notice tone="red" icon="alert">{error}</Notice> : null}
          <Pill type="submit" busy={busy} disabled={busy || !name.trim() || !mobile.trim() || !chosen}>{busy ? "Recording…" : "Record the sale"}</Pill>
        </form>
      )}
    </Card>
  );
}
