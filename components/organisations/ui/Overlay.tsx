"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

/** Where a pop-up points: the box of what was clicked, in the window. */
export interface Anchor {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export function anchorOf(el: Element): Anchor {
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
}

const FOCUSABLE = "input:not([type=hidden]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), a[href]";

/** The pop-ups open now, the newest last: only that one answers the keyboard. */
const open: symbol[] = [];

/** Escape closes it, focus starts inside it and goes back where it was. */
function useOverlay(ref: React.RefObject<HTMLElement | null>, onClose: () => void) {
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    const me = Symbol("overlay");
    open.push(me);
    const before = document.activeElement as HTMLElement | null;
    const el = ref.current;
    const first = el?.querySelector<HTMLElement>("[data-autofocus]") ?? el?.querySelector<HTMLElement>("input:not([type=hidden]):not([disabled])") ?? el;
    first?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (open[open.length - 1] !== me) return;
      if (event.key === "Escape") {
        event.stopPropagation();
        close.current();
      } else if (event.key === "Tab" && el) {
        // Keep the tab key inside the pop-up while it is open.
        const items = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)];
        if (!items.length) return;
        const firstItem = items[0]!;
        const last = items[items.length - 1]!;
        if (event.shiftKey && document.activeElement === firstItem) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          firstItem.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      open.splice(open.indexOf(me), 1);
      before?.focus?.();
    };
  }, [ref]);
}

/** Whether a pop-up is open, so the page's own keys stand down. */
export function overlayOpen(): boolean {
  return open.length > 0;
}

/**
 * A pop-up beside what was clicked, as a desktop calendar opens a lesson or a
 * new one: to its right when there is room, else its left, kept on screen. On
 * a phone it comes up from the bottom. One of the two places a shadow is used.
 */
export function Popover({
  anchor,
  label,
  onClose,
  children,
}: {
  anchor: Anchor | null;
  label: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<{ left: number; top: number } | "sheet" | null>(null);
  useOverlay(ref, onClose);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (vw < 640) return setPlace("sheet");
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (!anchor) return setPlace({ left: Math.max(8, (vw - w) / 2), top: Math.max(8, (vh - h) / 3) });
      let left = anchor.right + 12;
      if (left + w > vw - 8) left = anchor.left - 12 - w;
      if (left < 8) left = Math.max(8, Math.min(vw - w - 8, (anchor.left + anchor.right) / 2 - w / 2));
      setPlace({ left, top: Math.max(8, Math.min(vh - h - 12, anchor.top - 32)) });
    };
    fit();
    // Its height changes as it fills in (a learner found, an error shown).
    const watch = typeof ResizeObserver === "function" ? new ResizeObserver(fit) : null;
    watch?.observe(el);
    window.addEventListener("resize", fit);
    return () => {
      watch?.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, [anchor]);

  const sheet = place === "sheet";
  return (
    <>
      <div aria-hidden className={`fixed inset-0 z-40 ${sheet ? "bg-scrim" : ""}`} onMouseDown={onClose} />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={`fixed z-50 overflow-y-auto bg-card text-fg1 shadow-pop outline-none ${
          sheet ? "inset-x-0 bottom-0 max-h-[88dvh] rounded-t-card" : "max-h-[calc(100dvh-20px)] w-[448px] max-w-[calc(100vw-16px)] rounded-card"
        } ${place === null ? "opacity-0" : ""}`}
        style={place && place !== "sheet" ? { left: place.left, top: place.top } : undefined}
      >
        {children}
      </div>
    </>
  );
}

/** A box in the middle of the screen over a dimmed page, for a job with a few steps. */
export function Dialog({ label, onClose, children, wide = false }: { label: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useOverlay(ref, onClose);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div aria-hidden className="absolute inset-0 bg-scrim" onMouseDown={onClose} />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={`relative max-h-[92dvh] w-full overflow-y-auto rounded-t-card bg-card text-fg1 shadow-pop outline-none sm:rounded-card ${wide ? "sm:max-w-2xl" : "sm:max-w-lg"}`}
      >
        <div className="sticky top-0 z-10 flex justify-end bg-card px-3 pt-3">
          <CloseButton onClick={onClose} />
        </div>
        <div className="px-6 pb-6">{children}</div>
      </div>
    </div>
  );
}

/** The "i" in a section's heading: the page says the key fact, this says the rest. */
export function InfoButton({ about, children }: { about: string; children: ReactNode }) {
  const [shown, setShown] = useState(false);
  const title = about.charAt(0).toUpperCase() + about.slice(1);
  return (
    <>
      <button type="button" aria-label={`More about ${about}`} onClick={() => setShown(true)} className="-my-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-fg2 hover:bg-grey hover:text-fg1">
        <Icon name="info" size={20} />
      </button>
      {shown ? (
        <Dialog label={title} onClose={() => setShown(false)}>
          <h2 className="font-heading text-xl leading-tight tracking-[-0.02em]">{title}</h2>
          <div className="mt-3 space-y-3 text-[15px] leading-[22px] text-fg2">{children}</div>
        </Dialog>
      ) : null}
    </>
  );
}

/** The round close button at the top of a pop-up. */
export function CloseButton({ onClick, label = "Close" }: { onClick: () => void; label?: string }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="inline-flex size-10 shrink-0 items-center justify-center rounded-full text-fg2 hover:bg-grey hover:text-fg1">
      <Icon name="x" size={20} />
    </button>
  );
}

/**
 * A short menu under its button. Put it in a `relative` box with the button;
 * a click anywhere else, or Escape, closes it.
 */
export function Menu({
  open,
  onClose,
  label,
  align = "left",
  up = false,
  className = "",
  children,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  align?: "left" | "right";
  /** Open above the button, for one at the bottom of the screen. */
  up?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (event: MouseEvent) => {
      const box = ref.current?.parentElement;
      if (box && !box.contains(event.target as Node)) onClose();
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", key);
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div
      ref={ref}
      role="menu"
      aria-label={label}
      className={`absolute z-30 min-w-56 rounded-field bg-card py-2 text-fg1 shadow-pop ${up ? "bottom-full mb-2" : "top-full mt-1"} ${align === "right" ? "right-0" : "left-0"} ${className}`}
    >
      {children}
    </div>
  );
}

const MENU_ITEM = "flex min-h-11 w-full items-center gap-3 px-4 text-left text-[15px] hover:bg-grey focus-visible:bg-grey";

export function MenuItem({ icon, hint, href, onClick, children }: { icon?: IconName; hint?: string; href?: string; onClick?: () => void; children: ReactNode }) {
  const inner = (
    <>
      {icon ? <Icon name={icon} size={20} className="shrink-0 text-fg2" /> : null}
      <span className="min-w-0 flex-1">{children}</span>
      {hint ? <span className="text-[13px] text-fg3">{hint}</span> : null}
    </>
  );
  return href ? (
    <Link role="menuitem" href={href} onClick={onClick} className={MENU_ITEM}>{inner}</Link>
  ) : (
    <button type="button" role="menuitem" onClick={onClick} className={MENU_ITEM}>{inner}</button>
  );
}

/** A question before something that can't be quietly undone, in the portal's own box. */
export interface Question {
  title: string;
  body?: string;
  /** The button that goes ahead, in its own words: "Hold it", "Let go". */
  yes: string;
  danger?: boolean;
}

function ConfirmBox({ question, onAnswer }: { question: Question; onAnswer: (yes: boolean) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useOverlay(ref, () => onAnswer(false));
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div aria-hidden className="absolute inset-0 bg-scrim" onMouseDown={() => onAnswer(false)} />
      <div ref={ref} role="alertdialog" aria-modal="true" aria-label={question.title} tabIndex={-1} className="relative w-full max-w-md rounded-card bg-card p-6 text-fg1 shadow-pop outline-none">
        <h2 className="font-heading text-xl leading-tight tracking-[-0.02em]">{question.title}</h2>
        {question.body ? <p className="mt-2 text-[15px] leading-[22px] text-fg2">{question.body}</p> : null}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={() => onAnswer(false)} className="min-h-11 rounded-full px-5 text-[15px] font-semibold text-fg1 hover:bg-grey">
            Cancel
          </button>
          <button
            type="button"
            data-autofocus
            onClick={() => onAnswer(true)}
            className={`min-h-11 rounded-full px-5 text-[15px] font-semibold hover:opacity-90 ${question.danger ? "bg-red-ink text-on-primary" : "bg-primary text-on-primary"}`}
          >
            {question.yes}
          </button>
        </div>
      </div>
    </div>
  );
}

/** `const [ask, box] = useConfirm()`: render `box`, then `if (await ask({...}))`. */
export function useConfirm(): [(question: Question) => Promise<boolean>, ReactNode] {
  const [asked, setAsked] = useState<{ question: Question; resolve: (yes: boolean) => void } | null>(null);
  const ask = useCallback((question: Question) => new Promise<boolean>((resolve) => setAsked({ question, resolve })), []);
  const box = asked ? (
    <ConfirmBox
      question={asked.question}
      onAnswer={(yes) => {
        asked.resolve(yes);
        setAsked(null);
      }}
    />
  ) : null;
  return [ask, box];
}

/** A line at the bottom of the screen saying what was just done; it goes after a few seconds. */
export function Toast({ children, onDone }: { children: ReactNode; onDone: () => void }) {
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    const timer = window.setTimeout(() => done.current(), 7000);
    return () => window.clearTimeout(timer);
  }, [children]);
  return (
    <div role="status" className="fixed bottom-20 left-4 right-4 z-[70] flex items-center gap-3 rounded-field bg-primary py-2 pl-5 pr-2 text-[15px] text-on-primary shadow-pop sm:right-auto sm:max-w-md lg:bottom-6 lg:left-6">
      <span className="min-w-0 flex-1 py-1.5">{children}</span>
      <button type="button" aria-label="Dismiss" onClick={onDone} className="inline-flex size-9 shrink-0 items-center justify-center rounded-full hover:opacity-80">
        <Icon name="x" size={18} />
      </button>
    </div>
  );
}
