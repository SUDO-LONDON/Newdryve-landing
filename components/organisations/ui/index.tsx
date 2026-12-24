/**
 * The portal's primitives: web versions of the app's (Newdryve
 * src/native/v2/primitives.js), with the same names, tones and sizes. Pages
 * build from these and never hand-roll a button, card, field, switch or
 * pill. Colours are the tokens in app/organisations/portal.css.
 */
import Link from "next/link";
import { useId, type ComponentProps, type ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

export { Icon, type IconName } from "./Icon";
export { Sheet } from "./Sheet";
export { anchorOf, CloseButton, Dialog, InfoButton, Menu, MenuItem, overlayOpen, Popover, Toast, useConfirm, type Anchor, type Question } from "./Overlay";

const cx = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(" ");

/** 1.5px, the app's hairline. */
export const HAIRLINE = "border-[1.5px]";

// ── Buttons ──────────────────────────────────────────────────────────────────

export type PillVariant = "primary" | "secondary" | "outline" | "mint" | "danger" | "pink";

const PILL_LOOKS: Record<PillVariant, string> = {
  primary: "bg-primary text-on-primary border-primary",
  secondary: "bg-grey text-fg1 border-grey",
  outline: "bg-transparent text-fg1 border-fg1",
  mint: "bg-mint text-on-tint border-mint",
  danger: "bg-transparent text-red-ink border-line",
  pink: "bg-pink-tint text-on-tint border-pink-tint",
};

function pillClass(variant: PillVariant, small: boolean, full: boolean, extra?: string) {
  return cx(
    "inline-flex max-w-full items-center justify-center gap-2 rounded-full px-5 text-center font-semibold transition-opacity",
    HAIRLINE,
    small ? "min-h-11 py-2 text-[15px] leading-5" : "min-h-[52px] py-3 text-base leading-5",
    full && "w-full",
    PILL_LOOKS[variant],
    extra
  );
}

/** A button at work keeps its colour and shows a small spinner beside "…". */
function Spinner() {
  return <span aria-hidden className="inline-block size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />;
}

/**
 * The kit's rounded button. `busy` (or a disabled label ending in "…") keeps
 * the colour and shows the spinner; disabled otherwise greys it.
 */
export function Pill({
  variant = "primary",
  small = false,
  full = false,
  busy,
  icon,
  className,
  disabled,
  children,
  type = "button",
  ...rest
}: Omit<ComponentProps<"button">, "children"> & {
  variant?: PillVariant;
  small?: boolean;
  full?: boolean;
  busy?: boolean;
  icon?: IconName;
  children: ReactNode;
}) {
  const atWork = Boolean(busy) || (Boolean(disabled) && typeof children === "string" && children.endsWith("…"));
  return (
    <button
      type={type}
      disabled={disabled || atWork}
      aria-busy={atWork || undefined}
      className={pillClass(variant, small, full, cx(atWork ? "cursor-progress" : "disabled:opacity-55", "hover:opacity-90", className))}
      {...rest}
    >
      {atWork ? <Spinner /> : icon ? <Icon name={icon} size={18} /> : null}
      {children}
    </button>
  );
}

/** A Pill that goes somewhere. */
export function PillLink({
  variant = "primary",
  small = false,
  full = false,
  icon,
  className,
  children,
  ...rest
}: ComponentProps<typeof Link> & { variant?: PillVariant; small?: boolean; full?: boolean; icon?: IconName }) {
  return (
    <Link className={pillClass(variant, small, full, cx("hover:opacity-90", className))} {...rest}>
      {icon ? <Icon name={icon} size={18} /> : null}
      {children}
    </Link>
  );
}

/** A 44px round icon button; `badge` is the unread count (forest, "9+"), never hot pink. */
export function IconButton({
  label,
  icon,
  badge = 0,
  tone = "grey",
  className,
  ...rest
}: Omit<ComponentProps<"button">, "children"> & { label: string; icon: IconName; badge?: number; tone?: "grey" | "plain" }) {
  const count = badge > 9 ? "9+" : String(badge);
  return (
    <button
      type="button"
      aria-label={badge > 0 ? `${label}, ${badge} unread` : label}
      className={cx(
        "relative inline-flex size-11 shrink-0 items-center justify-center rounded-full text-fg1 hover:opacity-80",
        tone === "grey" ? "bg-grey" : "bg-transparent",
        className
      )}
      {...rest}
    >
      <Icon name={icon} size={20} />
      {badge > 0 ? (
        <span aria-hidden className="absolute -right-0.5 -top-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold leading-none text-on-primary">
          {count}
        </span>
      ) : null}
    </button>
  );
}

/** A plain text action, for "Change school" and links inside a sentence's row. */
export function TextButton({ className, children, type = "button", ...rest }: ComponentProps<"button">) {
  return (
    <button type={type} className={cx("inline-flex min-h-11 items-center gap-1 rounded-inner px-2 text-[15px] font-semibold text-fg1 underline underline-offset-4 disabled:opacity-55", className)} {...rest}>
      {children}
    </button>
  );
}

// ── Surfaces ─────────────────────────────────────────────────────────────────

export type CardTone = "plain" | "white" | "mint" | "pink" | "grey" | "forest" | "amber" | "red";

const CARD_TONES: Record<CardTone, string> = {
  plain: "bg-paper text-fg1 border-line",
  white: "bg-card text-fg1 border-line",
  mint: "bg-mint-soft text-fg1 border-mint-soft",
  pink: "bg-pink-soft text-fg1 border-pink-soft",
  grey: "bg-grey text-fg1 border-grey",
  forest: "bg-primary text-on-primary border-primary",
  amber: "bg-amber-soft text-amber-ink border-amber-soft",
  red: "bg-red-soft text-red-ink border-red-soft",
};

/** A flat card: a tint or a hairline border, never a shadow. One mint or forest card per page. */
export function Card({
  tone = "white",
  as: Tag = "section",
  radius = "card",
  pad = "p-5",
  flat = false,
  className,
  children,
  ...rest
}: Omit<ComponentProps<"section">, "ref"> & {
  tone?: CardTone;
  as?: "section" | "div" | "article" | "li";
  radius?: "card" | "tile";
  pad?: string;
  /** Inside a pop-up, which is the frame already: no border, tint or padding. */
  flat?: boolean;
}) {
  return (
    <Tag className={flat ? className : cx(HAIRLINE, radius === "card" ? "rounded-card" : "rounded-tile", pad, CARD_TONES[tone], className)} {...rest}>
      {children}
    </Tag>
  );
}

/** A card's heading row: the title in Bricolage, an optional note or action on the right. */
export function CardHeader({ title, note, action, id }: { title: string; note?: ReactNode; action?: ReactNode; id?: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h2 id={id} className="font-heading text-xl leading-tight tracking-[-0.02em]">{title}</h2>
      {note ? <p className="text-sm text-fg2">{note}</p> : null}
      {action}
    </div>
  );
}

export type StatusTone = "mint" | "pink" | "grey" | "amber" | "red" | "forest";

const STATUS_TONES: Record<StatusTone, string> = {
  mint: "bg-mint text-on-tint border-mint",
  pink: "bg-pink-tint text-on-tint border-pink-tint",
  grey: "bg-grey text-fg1 border-grey",
  amber: "bg-amber-soft text-amber-ink border-amber-soft",
  red: "bg-red-soft text-red-ink border-red-soft",
  forest: "bg-primary text-on-primary border-primary",
};

/** A status, always as a word: colour is never the only signal. */
export function StatusPill({ label, tone = "grey", icon, className, title }: { label: string; tone?: StatusTone; icon?: IconName; className?: string; title?: string }) {
  if (!label.trim()) return null;
  return (
    <span title={title} className={cx("inline-flex w-fit max-w-full items-center gap-1 rounded-full px-2.5 py-1 text-[12.5px] font-semibold leading-[14px]", HAIRLINE, STATUS_TONES[tone], className)}>
      {icon ? <Icon name={icon} size={14} /> : null}
      <span className="min-w-0 truncate">{label}</span>
    </span>
  );
}

/** A message in a tinted card: info (mint), attention (pink), warning (amber), error (red). */
export function Notice({
  title,
  tone = "mint",
  icon = "info",
  children,
  role,
  className,
  titleAs = "p",
}: {
  title?: string;
  /** "h2" when the notice stands in for a page's heading. */
  titleAs?: "p" | "h2";
  tone?: "mint" | "pink" | "amber" | "red" | "grey";
  icon?: IconName;
  children?: ReactNode;
  role?: "status" | "alert";
  className?: string;
}) {
  return (
    <Card as="div" tone={tone} radius="tile" pad="p-4" role={role ?? (tone === "red" ? "alert" : undefined)} className={className}>
      <div className="flex items-start gap-3">
        <Icon name={icon} size={20} className="mt-0.5" />
        <div className="min-w-0 flex-1 space-y-0.5 text-[14.5px] leading-[21px]">
          {title ? (titleAs === "h2" ? <h2 className="text-[15px] font-bold">{title}</h2> : <p className="text-[15px] font-bold">{title}</p>) : null}
          {children}
        </div>
      </div>
    </Card>
  );
}

/** A figure and its label. */
export function Stat({ value, label, sub, tone = "grey" }: { value: string; label: string; sub?: string; tone?: CardTone }) {
  return (
    <Card as="div" tone={tone} radius="tile" pad="p-4">
      <p className="font-heading text-[26px] leading-[30px] tracking-[-0.02em] [overflow-wrap:anywhere]">{value}</p>
      <p className={cx("mt-1 text-[13.5px] leading-[19px]", tone === "forest" ? "text-on-primary-muted" : "text-fg2")}>{label}</p>
      {sub ? <p className={cx("mt-0.5 text-[12.5px] leading-[17px]", tone === "forest" ? "text-on-primary-muted" : "text-fg3")}>{sub}</p> : null}
    </Card>
  );
}

/** A row in a list: title, sub line, something on the right. Hairline above unless first. */
export function Row({ title, sub, left, right, first = false }: { title: ReactNode; sub?: ReactNode; left?: ReactNode; right?: ReactNode; first?: boolean }) {
  return (
    <div className={cx("flex min-h-14 items-center gap-3 py-3", !first && "border-t-[1.5px] border-line")}>
      {left}
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="text-base font-semibold leading-[21px]">{title}</div>
        {sub ? <div className="text-sm leading-5 text-fg2">{sub}</div> : null}
      </div>
      {right ? <div className="shrink-0 self-center text-[15px] font-semibold">{right}</div> : null}
    </div>
  );
}

/** A label and its value on one line. */
export function KV({ label, value, first = false }: { label: string; value: ReactNode; first?: boolean }) {
  return (
    <div className={cx("flex min-h-11 items-baseline justify-between gap-4 py-2.5 text-[15px] leading-[21px]", !first && "border-t-[1.5px] border-line")}>
      <span className="text-fg2">{label}</span>
      <span className="text-right font-semibold">{value}</span>
    </div>
  );
}

/** An icon on a tinted rounded square. */
export function IconTile({ icon, tone = "mint", size = 40 }: { icon: IconName; tone?: "mint" | "pink" | "grey"; size?: number }) {
  const bg = tone === "mint" ? "bg-mint-soft" : tone === "pink" ? "bg-pink-soft" : "bg-grey";
  return (
    <span className={cx("inline-flex shrink-0 items-center justify-center rounded-inner text-fg1", bg)} style={{ width: size, height: size }}>
      <Icon name={icon} size={Math.round(size * 0.5)} />
    </span>
  );
}

/** What an empty list says: what's missing and, if there is one, what to do. */
export function EmptyCopy({ title, body, icon, action }: { title: string; body?: ReactNode; icon?: IconName; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
      {icon ? <IconTile icon={icon} tone="grey" size={48} /> : null}
      <p className="text-base font-semibold">{title}</p>
      {body ? <p className="max-w-md text-sm leading-5 text-fg2">{body}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

/** "newdryve" in Bricolage ExtraBold, forest, with a hot-pink y. */
export function Wordmark({ size = 22 }: { size?: number }) {
  return (
    <span translate="no" className="font-heading font-extrabold leading-none tracking-[-0.03em] text-fg1" style={{ fontSize: size }}>
      newdr<span className="text-hot">y</span>ve
    </span>
  );
}

/** A page's title and, below it, one short line. */
export function PageHeading({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 print:hidden">
      <div className="min-w-0">
        <h1 className="font-heading text-[32px] leading-[36px] tracking-[-0.025em] sm:text-[36px] sm:leading-[40px]">{title}</h1>
        {children ? <div className="mt-2 max-w-3xl text-[15px] leading-[22px] text-fg2">{children}</div> : null}
      </div>
      {action}
    </div>
  );
}

// ── Inputs ───────────────────────────────────────────────────────────────────

const FIELD_BOX = cx("w-full rounded-field bg-card px-4 text-base text-fg1", HAIRLINE, "border-line focus-visible:border-fg1 disabled:opacity-55");
/** In a pop-up: 44px, filled grey, its label read out and shown as the placeholder. */
const COMPACT_BOX = cx("w-full rounded-inner bg-grey px-3 text-[15px] text-fg1", HAIRLINE, "border-grey hover:border-line focus-visible:border-fg1 focus-visible:bg-card disabled:opacity-55");

/** A labelled text field. `help` sits under it; `error` replaces it in red. */
export function Field({
  label,
  help,
  error,
  optional,
  compact = false,
  className,
  id,
  ...rest
}: ComponentProps<"input"> & { label: string; help?: ReactNode; error?: string | null; optional?: boolean; compact?: boolean }) {
  const auto = useId();
  const fieldId = id ?? auto;
  const helpId = `${fieldId}-help`;
  return (
    <div className={cx(compact ? "space-y-1" : "space-y-1.5", className)}>
      <label htmlFor={fieldId} className={compact ? "sr-only" : "block text-[15px] font-semibold"}>
        {label}
        {optional ? <span className="font-normal text-fg2"> (optional)</span> : null}
      </label>
      <input
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={help || error ? helpId : undefined}
        placeholder={compact ? `${label}${optional ? " (optional)" : ""}` : undefined}
        className={cx(compact ? COMPACT_BOX : FIELD_BOX, compact ? "min-h-11" : "min-h-[52px]", error && "border-red-ink")}
        {...rest}
      />
      {error ? <p id={helpId} className="text-sm text-red-ink">{error}</p> : help ? <p id={helpId} className="text-sm text-fg2">{help}</p> : null}
    </div>
  );
}

/** The first line of a new lesson's pop-up: the learner's name, larger than the fields under it. */
export function TitleField({ label, className, ...rest }: ComponentProps<"input"> & { label: string }) {
  return <input aria-label={label} placeholder={label} className={cx(COMPACT_BOX, "min-h-[52px] text-[20px] font-semibold placeholder:font-normal", className)} {...rest} />;
}

/** A labelled native select, styled as a field. */
export function Select({
  label,
  help,
  compact = false,
  className,
  id,
  children,
  ...rest
}: ComponentProps<"select"> & { label: string; help?: ReactNode; compact?: boolean }) {
  const auto = useId();
  const fieldId = id ?? auto;
  return (
    <div className={cx(compact ? "space-y-1" : "space-y-1.5", className)}>
      <label htmlFor={fieldId} className={compact ? "sr-only" : "block text-[15px] font-semibold"}>{label}</label>
      <div className="relative">
        <select id={fieldId} className={cx(compact ? COMPACT_BOX : FIELD_BOX, compact ? "min-h-11 appearance-none pr-9" : "min-h-[52px] appearance-none pr-10")} {...rest}>
          {children}
        </select>
        <Icon name="down" size={18} className={cx("pointer-events-none absolute top-1/2 -translate-y-1/2 text-fg2", compact ? "right-3" : "right-4")} />
      </div>
      {help ? <p className="text-sm text-fg2">{help}</p> : null}
    </div>
  );
}

/** One choice from a few, as a row of segments. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex max-w-full flex-wrap gap-1 rounded-full bg-grey p-1">
      {options.map((option) => {
        const on = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(option.value)}
            className={cx("min-h-11 rounded-full px-4 text-[15px] font-semibold", on ? "bg-card text-fg1" : "text-fg2 hover:text-fg1")}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/** An on/off switch with its label. */
export function Toggle({
  label,
  hint,
  checked,
  onChange,
  disabled,
  busy,
}: {
  label: string;
  hint?: ReactNode;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  busy?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex min-h-11 items-center justify-between gap-4">
      <div className="min-w-0">
        <label htmlFor={id} className="block text-base font-semibold">{label}</label>
        {hint ? <p className="text-sm text-fg2">{hint}</p> : null}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-busy={busy || undefined}
        disabled={disabled || busy}
        onClick={() => onChange(!checked)}
        className={cx(
          "relative inline-flex h-8 w-[52px] shrink-0 items-center rounded-full transition-colors",
          checked ? "bg-primary" : "bg-toggle-off",
          !busy && "disabled:opacity-55"
        )}
      >
        <span className={cx("inline-block size-6 rounded-full bg-card transition-transform", checked ? "translate-x-6" : "translate-x-1")} />
      </button>
    </div>
  );
}

/** A tick box with its label. */
export function Checkbox({ label, hint, className, id, ...rest }: Omit<ComponentProps<"input">, "type"> & { label: ReactNode; hint?: ReactNode }) {
  const auto = useId();
  const boxId = id ?? auto;
  return (
    <div className={cx("flex min-h-11 items-start gap-3 py-2", className)}>
      <input id={boxId} type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[var(--nd-fg1)]" {...rest} />
      <label htmlFor={boxId} className="min-w-0 text-[15px] leading-[21px]">
        <span className="font-semibold">{label}</span>
        {hint ? <span className="block text-sm text-fg2">{hint}</span> : null}
      </label>
    </div>
  );
}

/** A labelled multi-line field, drawn as Field. */
export function TextArea({
  label,
  help,
  optional,
  className,
  id,
  ...rest
}: ComponentProps<"textarea"> & { label: string; help?: ReactNode; optional?: boolean }) {
  const auto = useId();
  const fieldId = id ?? auto;
  const helpId = `${fieldId}-help`;
  return (
    <div className={cx("space-y-1.5", className)}>
      <label htmlFor={fieldId} className="block text-[15px] font-semibold">
        {label}
        {optional ? <span className="font-normal text-fg2"> (optional)</span> : null}
      </label>
      <textarea id={fieldId} rows={3} aria-describedby={help ? helpId : undefined} className={cx(FIELD_BOX, "block py-3")} {...rest} />
      {help ? <div id={helpId} className="text-sm text-fg2">{help}</div> : null}
    </div>
  );
}

/** A labelled file picker, drawn as Field. */
export function FileField({ label, help, className, id, ...rest }: Omit<ComponentProps<"input">, "type"> & { label: string; help?: ReactNode }) {
  const auto = useId();
  const fieldId = id ?? auto;
  return (
    <div className={cx("space-y-1.5", className)}>
      <label htmlFor={fieldId} className="block text-[15px] font-semibold">{label}</label>
      <input
        id={fieldId}
        type="file"
        className={cx(FIELD_BOX, "min-h-[52px] py-2 pl-2 file:mr-3 file:min-h-8 file:cursor-pointer file:rounded-full file:border-0 file:bg-grey file:px-4 file:text-[15px] file:font-semibold file:text-fg1")}
        {...rest}
      />
      {help ? <p className="text-sm text-fg2">{help}</p> : null}
    </div>
  );
}

/** One choice from several that may wrap onto more lines: pressed buttons, the chosen one forest. */
export function Choices<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Array<{ value: T; label: string }>;
  value: T | null;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const on = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(option.value)}
            className={cx("min-h-11 rounded-full px-4 text-[15px] font-semibold", HAIRLINE, on ? "border-primary bg-primary text-on-primary" : "border-line bg-card text-fg1 hover:bg-grey")}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/** A tick box named for a screen reader only, for a row or card that shows its own title. 44px to press, 20px in the layout. */
export function Tick({ label, className, ...rest }: Omit<ComponentProps<"input">, "type"> & { label: string }) {
  return (
    <label className={cx("-m-3 inline-flex size-11 shrink-0 items-center justify-center", className)}>
      <span className="sr-only">{label}</span>
      <input type="checkbox" className="size-5 accent-[var(--nd-fg1)] disabled:cursor-not-allowed disabled:opacity-55" {...rest} />
    </label>
  );
}

// ── Navigation inside a page ─────────────────────────────────────────────────

/** The way back to the page above, over the title. */
export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="mb-2 inline-flex min-h-11 items-center gap-1 rounded-inner pr-2 text-[15px] font-semibold text-fg2 hover:text-fg1">
      <Icon name="back" size={18} />
      {children}
    </Link>
  );
}

/** Segmented, for views that each have their own address. */
export function LinkTabs({ label, tabs, current }: { label: string; tabs: Array<{ href: string; label: string; value: string }>; current: string }) {
  return (
    <nav aria-label={label} className="inline-flex max-w-full flex-wrap gap-1 rounded-tile bg-grey p-1">
      {tabs.map((tab) => {
        const on = tab.value === current;
        return (
          <Link key={tab.value} href={tab.href} aria-current={on ? "page" : undefined} className={cx("inline-flex min-h-11 items-center rounded-full px-4 text-[15px] font-semibold", on ? "bg-card text-fg1" : "text-fg2 hover:text-fg1")}>
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}

// ── Tables ───────────────────────────────────────────────────────────────────

/** A table in a card, scrolling sideways when it is wider than the page. A blank heading is read out as `spoken`. */
export function Table({
  head,
  minWidth = 640,
  flat = false,
  children,
}: {
  head: Array<{ label: string; right?: boolean; spoken?: string }>;
  minWidth?: number;
  /** Inside a card already: no second border. */
  flat?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={cx("relative overflow-x-auto", !flat && cx("rounded-card bg-card border-line", HAIRLINE))}>
      <table className="w-full text-left text-[15px] leading-[21px]" style={{ minWidth }}>
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col" className={cx("whitespace-nowrap px-4 py-3 text-sm font-semibold text-fg2", h.right && "text-right")}>
                {h.label || <span className="sr-only">{h.spoken ?? "Actions"}</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

/** A table cell, with the hairline above its row. */
export function Td({ right, className, children, ...rest }: ComponentProps<"td"> & { right?: boolean }) {
  return (
    <td className={cx("border-t-[1.5px] border-line px-4 py-3 align-top", right && "text-right tabular-nums", className)} {...rest}>
      {children}
    </td>
  );
}

/** How far along something is; the figure is written beside it, never colour alone. */
export function ProgressBar({ value, label }: { value: number; label: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-grey2">
      <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
    </div>
  );
}

// ── Panels ───────────────────────────────────────────────────────────────────
