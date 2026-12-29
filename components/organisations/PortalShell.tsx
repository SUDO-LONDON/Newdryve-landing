"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import AppBar from "@/components/organisations/AppBar";
import NotificationBell from "@/components/organisations/NotificationBell";
import { Icon, PageHeading as UiPageHeading, Pill, Wordmark, type IconName } from "@/components/organisations/ui";
import { OPERATOR_HOME, type PortalRole } from "@/lib/organisations/role";

type NavItem = { href: string; label: string; icon: IconName };

/** The portal's sections: the day's work first, the school's setup last. */
export const NAV: NavItem[] = [
  { href: "/organisations", label: "Overview", icon: "home" },
  { href: "/organisations/students", label: "Students", icon: "phone" },
  { href: "/organisations/live", label: "Live", icon: "car" },
  { href: "/organisations/requests", label: "Requests", icon: "message" },
  // What was bought on the school's own website. An operator has it too, in their own nav.
  { href: "/organisations/orders", label: "Orders", icon: "card" },
  // Messages from the school's own website (an operator has them too), and its visits, which are the admin's.
  { href: "/organisations/website-enquiries", label: "Website enquiries", icon: "send" },
  { href: "/organisations/website-stats", label: "Website stats", icon: "trending" },
  { href: "/organisations/calendar", label: "Calendar", icon: "calendar" },
  { href: "/organisations/reassign", label: "Reassign", icon: "sync" },
  { href: "/organisations/learners", label: "Learners", icon: "users" },
  { href: "/organisations/packages", label: "Packages", icon: "gift" },
  { href: "/organisations/test-results", label: "Test results", icon: "flag" },
  { href: "/organisations/timesheets", label: "Timesheets", icon: "clock" },
  { href: "/organisations/invoices", label: "Invoices", icon: "doc" },
  // The school's own website (prices, dates, areas): a school admin's, never an operator's.
  { href: "/organisations/website", label: "Website", icon: "external" },
  { href: "/organisations/operators", label: "Operators", icon: "key" },
  { href: "/organisations/settings", label: "Settings", icon: "settings" },
];

/**
 * An operator's portal (ADR-109): the school's calendar, its students, the lesson requests and website enquiries
 * waiting for an answer (ADR-138), its packages and what was bought on its website. Tabs in the top bar.
 */
export const OPERATOR_NAV: NavItem[] = [
  { href: "/organisations/calendar", label: "Calendar", icon: "calendar" },
  { href: "/organisations/students", label: "Students", icon: "users" },
  { href: "/organisations/requests", label: "Requests", icon: "message" },
  { href: "/organisations/website-enquiries", label: "Enquiries", icon: "send" },
  { href: "/organisations/packages", label: "Packages", icon: "gift" },
  { href: "/organisations/orders", label: "Orders", icon: "doc" },
];

/** Who is signed in, for the parts of a page that differ by it. */
export interface PortalInfo {
  email: string | null;
  schoolChosen: boolean;
  role: PortalRole;
  /** A page's own top bar says it is there, so the frame adds no second one. */
  register: () => () => void;
}

const PortalContext = createContext<PortalInfo>({ email: null, schoolChosen: false, role: "admin", register: () => () => {} });

export function usePortal(): PortalInfo {
  return useContext(PortalContext);
}

export function navFor(role: PortalRole): NavItem[] {
  return role === "operator" ? OPERATOR_NAV : NAV;
}

export function isActive(pathname: string, href: string): boolean {
  return href === "/organisations" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

function NavList({ items, pathname, onNavigate }: { items: NavItem[]; pathname: string; onNavigate?: () => void }) {
  return (
    <ul className="space-y-1">
      {items.map((item) => {
        const on = isActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={on ? "page" : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-full px-4 text-[15px] font-semibold ${
                on ? "bg-mint text-on-tint" : "text-fg2 hover:bg-grey hover:text-fg1"
              }`}
            >
              <Icon name={item.icon} size={20} />
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function Account({ email, schoolChosen, pathname }: { email: string | null; schoolChosen: boolean; pathname: string }) {
  return (
    <div className="space-y-3">
      {email ? (
        <p className="truncate text-sm text-fg2" title={email}>
          {email}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {schoolChosen ? (
          <Link
            href={`/organisations/choose?next=${encodeURIComponent(pathname || "/organisations")}`}
            className="inline-flex min-h-11 items-center rounded-full border-[1.5px] border-line px-4 text-[15px] font-semibold text-fg1 hover:bg-grey"
          >
            Change school
          </Link>
        ) : null}
        <form action="/organisations/auth/signout" method="post">
          <Pill type="submit" variant="secondary" small>
            Sign out
          </Pill>
        </form>
      </div>
    </div>
  );
}

/** The frame of every signed-in portal page: sections on the left (a menu on a phone), the bell, the page. Hidden when printing. */
export default function PortalShell({
  email,
  schoolChosen = false,
  role = "admin",
  children,
}: {
  email: string | null;
  /** A school was chosen in the picker, so offer to change it. */
  schoolChosen?: boolean;
  /** An operator sees OPERATOR_NAV's pages only, and no bell (ADR-109). */
  role?: PortalRole;
  children: React.ReactNode;
}) {
  const pathname = usePathname() || "/organisations";
  const items = navFor(role);
  const home = role === "operator" ? OPERATOR_HOME : "/organisations";
  // The phone menu is open on the page it was opened on: a new page closes it.
  const [menuOpenOn, setMenuOpenOn] = useState<string | null>(null);
  const menuOpen = menuOpenOn === pathname;
  const current = items.find((item) => isActive(pathname, item.href));
  // An operator's pages bring their own top bar (the calendar's controls sit
  // in it); a page without one, such as an error, gets a plain one.
  const [bars, setBars] = useState(0);
  const [mounted, setMounted] = useState(false);
  const register = useCallback(() => {
    setBars((n) => n + 1);
    return () => setBars((n) => n - 1);
  }, []);
  useEffect(() => {
    // Known only once the page's own effects have run.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);
  const info = useMemo<PortalInfo>(() => ({ email, schoolChosen, role, register }), [email, schoolChosen, role, register]);

  // An operator's portal is one calendar app (the owner's decision of 15 Dec
  // 2026): no side menu, a top bar like a desktop calendar's, the page under it.
  if (role === "operator") {
    return (
      <PortalContext.Provider value={info}>
        <div className="min-h-dvh bg-paper text-fg1">
          {mounted && bars === 0 ? <AppBar fallback /> : null}
          {children}
        </div>
      </PortalContext.Provider>
    );
  }

  return (
    <PortalContext.Provider value={info}>
    <div className="min-h-screen bg-paper text-fg1 lg:flex">
      <aside className="hidden w-64 shrink-0 border-r-[1.5px] border-line print:hidden lg:block">
        <div className="sticky top-0 flex h-screen flex-col gap-6 overflow-y-auto px-4 py-6">
          <Link href={home} className="flex min-h-11 items-center gap-2 rounded-inner px-4">
            <Wordmark size={24} />
            <span className="sr-only">school portal, home</span>
          </Link>
          <nav aria-label="Portal sections" className="flex-1">
            <NavList items={items} pathname={pathname} />
          </nav>
          <div className="px-4">
            <Account email={email} schoolChosen={schoolChosen} pathname={pathname} />
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 border-b-[1.5px] border-line bg-paper print:hidden">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-2">
              <Link href={home} className="flex min-h-11 items-center rounded-inner lg:hidden">
                <Wordmark size={22} />
                <span className="sr-only">school portal, home</span>
              </Link>
              <p className="hidden truncate text-[15px] font-semibold text-fg2 lg:block">School portal</p>
            </div>
            <div className="flex items-center gap-2">
              {role === "admin" ? <NotificationBell /> : null}
              <button
                type="button"
                aria-expanded={menuOpen}
                aria-controls="portal-menu"
                onClick={() => setMenuOpenOn(menuOpen ? null : pathname)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-grey px-4 text-[15px] font-semibold lg:hidden"
              >
                {menuOpen ? "Close" : current?.label ?? "Menu"}
                <Icon name={menuOpen ? "x" : "down"} size={18} />
              </button>
            </div>
          </div>
          {menuOpen ? (
            <div id="portal-menu" className="max-h-[calc(100vh-61px)] overflow-y-auto border-t-[1.5px] border-line px-4 py-4 lg:hidden">
              <nav aria-label="Portal sections">
                <NavList items={items} pathname={pathname} onNavigate={() => setMenuOpenOn(null)} />
              </nav>
              <div className="mt-6 border-t-[1.5px] border-line px-4 pt-4">
                <Account email={email} schoolChosen={schoolChosen} pathname={pathname} />
              </div>
            </div>
          ) : null}
        </header>
        {/* The calendar takes the whole width, as a desktop calendar does. */}
        <main className={`mx-auto ${pathname.startsWith("/organisations/calendar") ? "max-w-none" : "max-w-6xl"} px-4 py-6 sm:px-6 sm:py-8 lg:px-8 print:max-w-none print:p-0`}>{children}</main>
      </div>
    </div>
    </PortalContext.Provider>
  );
}

/** The heading at the top of each portal page: sentence case, no eyebrow label. */
export function PageHeading({ title, children, action }: { eyebrow?: string; title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <UiPageHeading title={title} action={action}>
      {children}
    </UiPageHeading>
  );
}
