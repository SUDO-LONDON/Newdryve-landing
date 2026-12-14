"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { notificationKindLabel, type NotificationsResponse, type OrganisationNotification } from "@/lib/organisations/types";
import { shortDate, time } from "@/lib/organisations/format";
import { apiError, readJson } from "@/lib/organisations/http";
import { EmptyCopy, IconButton, Notice, Pill, StatusPill, TextButton, type StatusTone } from "@/components/organisations/ui";

const PAGE_SIZE = 20;
const POLL_MS = 60_000;

/**
 * The header bell: instructors joining and leaving the school, and its
 * instructors calling in sick, cancelling a lesson or recording a no-show.
 * Each shows a short tag for its kind, then the API's title and body.
 *
 * Polls once a minute, and only while the tab is visible — a portal left open
 * in a background tab all day should not keep asking. Coming back to the tab
 * refreshes straight away. Read state is per admin login, so marking one read
 * here does not clear it for a colleague.
 */
const ROSE_KINDS = new Set<string>(["lesson_no_show", "card_payment_disputed"]);
const AMBER_KINDS = new Set<string>([
  "instructor_sick_day",
  "sick_cover_plan",
  "lesson_cancelled_by_instructor",
  "lesson_cancelled_by_learner",
  "learner_blocked",
  "seat_paused",
]);

/**
 * Red for a no-show or a card dispute, amber for absences, cancellations,
 * blocks and paused seats, mint for a completed lesson or a caller who
 * confirmed, grey for the rest (membership changes, a closed dispute). The
 * tag always says the word.
 */
function kindTone(kind: OrganisationNotification["kind"]): StatusTone {
  if (ROSE_KINDS.has(kind)) return "red";
  if (AMBER_KINDS.has(kind)) return "amber";
  if (kind === "lesson_completed" || kind === "desk_hold_update") return "mint";
  return "grey";
}

export default function NotificationBell() {
  const [items, setItems] = useState<OrganisationNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [nextOffset, setNextOffset] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // A login the bell cannot serve (a super admin without a school chosen, or
  // a session that ended) hides it rather than showing a broken badge.
  const [hidden, setHidden] = useState(false);
  // Set once the admin has paged past the first page: a poll then keeps
  // those older items instead of collapsing the list back to one page.
  const extendedRef = useRef(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const headingId = useId();

  /** The first page and the unread count; keeps any older pages already loaded. */
  const refresh = useCallback(async () => {
    try {
      const response = await fetch(`/organisations/api/notifications?limit=${PAGE_SIZE}`, { cache: "no-store" });
      const body = await readJson(response);
      if (!response.ok) {
        if (response.status === 401 || response.status === 403 || response.status === 422) setHidden(true);
        else setError(apiError(body, response.status, "Could not load notifications.").message);
        return;
      }
      const page = body as NotificationsResponse;
      setHidden(false);
      setError(null);
      setUnread(page.unread_count);
      if (extendedRef.current) {
        // Older pages the admin already loaded stay put underneath.
        setItems((current) => {
          const fresh = new Set(page.items.map((n) => n.id));
          return [...page.items, ...current.filter((n) => !fresh.has(n.id))];
        });
      } else {
        setItems(page.items);
        setNextOffset(page.next_offset);
      }
    } catch {
      setError("Could not load notifications.");
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };
    const start = () => {
      stop();
      void refresh();
      timer = setInterval(() => void refresh(), POLL_MS);
    };
    const onVisibility = () => (document.visibilityState === "visible" ? start() : stop());
    if (document.visibilityState === "visible") start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refresh]);

  // Click outside or Escape closes, and Escape hands focus back to the bell.
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function loadMore() {
    if (nextOffset == null) return;
    setLoadingMore(true);
    try {
      const response = await fetch(`/organisations/api/notifications?limit=${PAGE_SIZE}&offset=${nextOffset}`, { cache: "no-store" });
      const body = await readJson(response);
      if (!response.ok) {
        setError(apiError(body, response.status, "Could not load more notifications.").message);
        return;
      }
      const page = body as NotificationsResponse;
      extendedRef.current = true;
      setUnread(page.unread_count);
      setItems((current) => [...current, ...page.items.filter((n) => !current.some((c) => c.id === n.id))]);
      setNextOffset(page.next_offset);
    } catch {
      setError("Could not load more notifications.");
    } finally {
      setLoadingMore(false);
    }
  }

  async function markRead(notification: OrganisationNotification) {
    if (notification.read_at) return;
    const readAt = new Date().toISOString();
    // Optimistic: the API call is idempotent, and a failure puts it back.
    setItems((current) => current.map((n) => (n.id === notification.id ? { ...n, read_at: readAt } : n)));
    setUnread((n) => Math.max(0, n - 1));
    try {
      const response = await fetch(`/organisations/api/notifications/${notification.id}/read`, { method: "POST" });
      if (!response.ok) throw new Error(apiError(await readJson(response), response.status, "Could not mark that read.").message);
    } catch (cause) {
      setItems((current) => current.map((n) => (n.id === notification.id ? { ...n, read_at: null } : n)));
      setUnread((n) => n + 1);
      setError(cause instanceof Error ? cause.message : "Could not mark that read.");
    }
  }

  async function markAllRead() {
    setMarkingAll(true);
    setError(null);
    try {
      const response = await fetch("/organisations/api/notifications/read-all", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{}",
      });
      const body = await readJson(response);
      if (!response.ok) throw new Error(apiError(body, response.status, "Could not mark them read.").message);
      const readAt = new Date().toISOString();
      setItems((current) => current.map((n) => (n.read_at ? n : { ...n, read_at: readAt })));
      setUnread(0);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not mark them read.");
    } finally {
      setMarkingAll(false);
    }
  }

  if (hidden) return null;

  return (
    <div className="relative">
      <IconButton
        ref={buttonRef}
        label="Notifications"
        icon="bell"
        badge={unread}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      />
      {/* Announces new arrivals from the poll without moving focus. */}
      <span className="sr-only" role="status" aria-live="polite">
        {loaded && unread > 0 ? `${unread} unread notification${unread === 1 ? "" : "s"}` : ""}
      </span>

      {open ? (
        <div
          ref={panelRef}
          id={panelId}
          role="dialog"
          aria-labelledby={headingId}
          className="absolute right-0 z-30 mt-2 w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-tile border-[1.5px] border-line bg-card text-fg1"
        >
          <div className="flex items-center justify-between gap-3 border-b-[1.5px] border-line px-4 py-2">
            <h2 id={headingId} className="font-heading text-lg tracking-[-0.02em]">
              Notifications
            </h2>
            <TextButton onClick={() => void markAllRead()} disabled={unread === 0 || markingAll}>
              {markingAll ? "Marking…" : "Mark all as read"}
            </TextButton>
          </div>

          {error ? (
            <div className="mx-4 mt-3">
              <Notice tone="red" icon="alert">{error}</Notice>
            </div>
          ) : null}

          <div className="max-h-[min(28rem,70vh)] overflow-y-auto">
            {!loaded ? (
              <p className="px-4 py-8 text-center text-sm text-fg2">Loading…</p>
            ) : items.length === 0 ? (
              <EmptyCopy
                title="No notifications yet"
                body="You'll see instructors joining or leaving, sick days, cancellations, no-shows, blocks, card disputes and callers confirming here."
              />
            ) : (
              <ul>
                {items.map((notification, index) => {
                  const isUnread = !notification.read_at;
                  const kindLabel = notificationKindLabel(notification.kind);
                  return (
                    <li key={notification.id} className={index ? "border-t-[1.5px] border-line" : undefined}>
                      <button
                        type="button"
                        onClick={() => void markRead(notification)}
                        className={`flex w-full gap-3 px-4 py-3 text-left ${isUnread ? "bg-mint-soft" : "hover:bg-grey"}`}
                      >
                        {/* Hot pink only as this dot (DESIGN.md). */}
                        <span aria-hidden="true" className={`mt-2 size-2 shrink-0 rounded-full ${isUnread ? "bg-hot" : "bg-transparent"}`} />
                        <span className="min-w-0 space-y-1">
                          {isUnread ? <span className="sr-only">Unread: </span> : null}
                          {kindLabel ? (
                            <span data-kind-tag data-tone={kindTone(notification.kind)} className="contents">
                              <StatusPill label={kindLabel} tone={kindTone(notification.kind)} />
                            </span>
                          ) : null}
                          <span className={`block text-[15px] leading-5 ${isUnread ? "font-bold" : "font-semibold"}`}>{notification.title}</span>
                          <span className="block text-sm leading-5 text-fg2">{notification.body}</span>
                          <span className="block text-[13px] text-fg3">
                            {shortDate(notification.created_at)}, {time(notification.created_at)}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {nextOffset != null ? (
              <div className="border-t-[1.5px] border-line p-3 text-center">
                <Pill variant="secondary" small onClick={() => void loadMore()} disabled={loadingMore}>
                  {loadingMore ? "Loading…" : "Show older"}
                </Pill>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
