"use client";

import { useState, type FormEvent } from "react";
import { HoldFlow, type CallerPrefill } from "@/components/organisations/DeskBoard";
import PackageAreas from "@/components/organisations/PackageAreas";
import { Dialog, EmptyCopy, Field, Notice, Pill, Segmented, Select, useConfirm } from "@/components/organisations/ui";
import { call, errorMessage, retryKey } from "@/lib/organisations/call";
import { nationalMobile, ukMobile, type DeskLearner, type DeskLearnerAdded, type DeskPackage, type DeskSchool } from "@/lib/organisations/desk";
import { gbp } from "@/lib/organisations/format";

/** One of the three jobs the office does for a learner, open in a box over the page. */
export type DeskJob =
  | { kind: "lesson"; prefill?: CallerPrefill }
  | { kind: "learner" }
  | { kind: "sale"; prefill?: { name: string; mobile: string } }
  | null;

/**
 * The office's three jobs (ADR-109), each in a box over the page it was
 * started from, be that Create on the calendar or a learner's row: book a
 * lesson at the earliest free time, add a learner, sell a package.
 */
export default function DeskDialogs({
  job,
  school,
  learners,
  packages,
  onClose,
  onDone,
  onHeld,
}: {
  job: DeskJob;
  school: DeskSchool;
  learners: DeskLearner[];
  packages: DeskPackage[];
  onClose: () => void;
  /** A learner was added or a package sold: what to say about it. */
  onDone: (text: string) => void;
  /** A time was held (the box stays open on what was held). */
  onHeld?: () => void;
}) {
  if (!job) return null;
  if (job.kind === "lesson") {
    return (
      <Dialog wide label={job.prefill?.name ? `A lesson for ${job.prefill.name}` : "Book a lesson"} onClose={onClose}>
        <HoldFlow flat school={school} initial={job.prefill} onClose={onClose} onHeld={onHeld} />
      </Dialog>
    );
  }
  if (job.kind === "learner") {
    return (
      <Dialog label="Add a learner" onClose={onClose}>
        <AddLearner
          onAdded={(added) => onDone(added.already_listed
            ? `${added.learner.name} was already on your list. Their details are updated.`
            : `${added.learner.name} is on your list.`)}
        />
      </Dialog>
    );
  }
  return (
    <Dialog label="Sell a package" onClose={onClose}>
      <SellPackage learners={learners} packages={packages} prefill={job.prefill} onSold={onDone} />
    </Dialog>
  );
}

function AddLearner({ onAdded }: { onAdded: (added: DeskLearnerAdded) => void }) {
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
    <section aria-labelledby="add-heading">
      <h2 id="add-heading" className="font-heading text-2xl leading-tight tracking-[-0.02em]">Add a learner</h2>
      <p className="mt-1 text-sm text-fg2">They go on your list so anyone in the office can find them, book a lesson or sell them hours. Nothing is sent to them.</p>
      <form className="mt-5 space-y-4" onSubmit={submit}>
        <Field label="Name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} autoComplete="off" data-autofocus />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Mobile" type="tel" inputMode="tel" value={mobile} onChange={(e) => setMobile(e.target.value)} error={mobileError} required autoComplete="off" />
          <Field label="Pickup postcode" optional value={postcode} onChange={(e) => setPostcode(e.target.value)} maxLength={10} autoComplete="off" />
        </div>
        <div className="space-y-2">
          <p className="text-[15px] font-semibold">Gearbox</p>
          <Segmented
            label="Gearbox"
            value={gearbox}
            onChange={setGearbox}
            options={[{ value: "any", label: "Either" }, { value: "manual", label: "Manual" }, { value: "auto", label: "Automatic" }]}
          />
        </div>
        {error ? <Notice tone="red" icon="alert">{error}</Notice> : null}
        <div className="flex justify-end pt-1">
          <Pill type="submit" small busy={busy} disabled={busy || !name.trim() || !mobile.trim()}>{busy ? "Adding…" : "Add learner"}</Pill>
        </div>
      </form>
    </section>
  );
}

function SellPackage({
  learners,
  packages,
  prefill,
  onSold,
}: {
  learners: DeskLearner[];
  packages: DeskPackage[];
  prefill?: { name: string; mobile: string };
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
  const [ask, confirmBox] = useConfirm();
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
    const yes = await ask({
      title: "Record this sale?",
      body: `${name.trim()} paid you for ${chosen.name}${price}. Nothing is charged through Newdryve.`,
      yes: "Yes, record it",
    });
    if (!yes) return;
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
    <section aria-labelledby="sell-heading">
      <h2 id="sell-heading" className="font-heading text-2xl leading-tight tracking-[-0.02em]">Sell a package</h2>
      <p className="mt-1 text-sm text-fg2">For a learner who has paid you for a package. You take the payment yourself; Newdryve keeps count of their hours.</p>
      {packages.length === 0 ? (
        <EmptyCopy icon="gift" title="No packages on sale" body="Your school's admin adds the packages you sell under Packages." />
      ) : (
        <form className="mt-5 space-y-4" onSubmit={submit}>
          {known.length && !prefill ? (
            <Select label="Learner" value={learnerKey} onChange={(e) => (e.target.value ? choose(e.target.value) : setLearnerKey(""))}>
              <option value="">Someone new</option>
              {known.map((l) => <option key={l.key} value={l.key}>{l.name}{l.phone_last_digits ? `, mobile ending ${l.phone_last_digits}` : ""}</option>)}
            </Select>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} autoComplete="off" />
            <Field label="Mobile" type="tel" inputMode="tel" value={mobile} onChange={(e) => setMobile(e.target.value)} error={mobileError} required autoComplete="off" />
          </div>
          <Select label="Package" value={packageId} onChange={(e) => setPackageId(e.target.value)}>
            {packages.map((p) => (
              <option key={p.id} value={p.id}>{p.name}{p.hours_label && p.hours_label !== p.name ? `, ${p.hours_label}` : ""}{p.price_pence != null ? `, ${gbp(p.price_pence)}` : ""}{p.postcode_areas ? `, ${p.postcode_areas}` : ""}</option>
            ))}
          </Select>
          {chosen ? (
            <p className="text-sm text-fg2">
              {[chosen.hours_label, chosen.category_label, chosen.lesson_times_label, chosen.valid_months ? `valid for ${chosen.valid_months} months` : null].filter(Boolean).join(", ")}
            </p>
          ) : null}
          {chosen ? <PackageAreas areas={chosen.postcode_areas} /> : null}
          {error ? <Notice tone="red" icon="alert">{error}</Notice> : null}
          <div className="flex justify-end pt-1">
            <Pill type="submit" small busy={busy} disabled={busy || !name.trim() || !mobile.trim() || !chosen}>{busy ? "Recording…" : "Record the sale"}</Pill>
          </div>
        </form>
      )}
      {confirmBox}
    </section>
  );
}
