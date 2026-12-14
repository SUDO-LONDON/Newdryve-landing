"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { IconButton } from "./index";

const cx = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(" ");
const HAIRLINE = "border-[1.5px]";

/**
 * A side panel over the page: from the right on a wide screen, from the
 * bottom on a phone. Flat, with a hairline and the scrim behind it. Escape or
 * the close button closes it, and focus goes back where it was.
 */
export function Sheet({
  title,
  open,
  onClose,
  children,
}: {
  title: string;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    const first = panel.current?.querySelector<HTMLElement>("input, select, textarea, button:not([data-sheet-close])");
    (first ?? panel.current)?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      before?.focus?.();
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 print:hidden">
      <button type="button" aria-label="Close" tabIndex={-1} className="absolute inset-0 size-full bg-scrim" onClick={onClose} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cx(
          "absolute inset-x-0 bottom-0 max-h-[92vh] overflow-y-auto rounded-t-card bg-card p-5 sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:w-[440px] sm:rounded-none sm:border-l-[1.5px] sm:border-line",
          HAIRLINE,
          "border-line"
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id={titleId} className="font-heading text-xl leading-tight tracking-[-0.02em]">{title}</h2>
          <IconButton icon="x" label="Close" onClick={onClose} data-sheet-close />
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}
