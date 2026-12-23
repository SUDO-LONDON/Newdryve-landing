"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Icon, Menu, Wordmark, type IconName } from "@/components/organisations/ui";
import { createOrganisationSupabaseBrowserClient } from "@/lib/organisations/supabase-client";

const TABS: Array<{ href: string; label: string; icon: IconName }> = [
  { href: "/instructors/portal", label: "Calendar", icon: "calendar" },
  { href: "/instructors/portal/bookings", label: "Bookings", icon: "car" },
  { href: "/instructors/portal/sales", label: "Sales", icon: "trending" },
  { href: "/instructors/portal/expenses", label: "Expenses", icon: "doc" },
];

/** The frame of every page: tabs along the top as a desktop calendar has, along the bottom on a phone. */
export default function PortalFrame({ name, email, school, children }: { name: string | null; email: string | null; school: string | null; children: ReactNode }) {
  const pathname = usePathname();
  const [account, setAccount] = useState(false);
  // Keeps the session fresh while the portal is left open; pages can only read it.
  useEffect(() => { createOrganisationSupabaseBrowserClient(); }, []);
  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 items-center gap-1 border-b border-line bg-paper px-3 sm:px-4">
        <Link href="/instructors/portal" className="flex min-h-11 shrink-0 items-center rounded-inner px-2">
          <Wordmark size={22} />
          <span className="sr-only">instructor portal, home</span>
        </Link>
        <nav aria-label="Portal sections" className="ml-2 hidden h-full items-stretch lg:flex">
          {TABS.map((tab) => {
            const on = pathname === tab.href;
            return (
              <Link key={tab.href} href={tab.href} aria-current={on ? "page" : undefined} className={`relative flex items-center px-3.5 text-[15px] font-semibold ${on ? "text-fg1" : "text-fg2 hover:text-fg1"}`}>
                {tab.label}
                {on ? <span aria-hidden className="absolute inset-x-3 bottom-0 h-[3px] rounded-t-full bg-primary" /> : null}
              </Link>
            );
          })}
        </nav>
        <p className="min-w-0 flex-1 truncate px-2 text-right text-sm text-fg2">{school}</p>
        <div className="relative shrink-0">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={account}
            aria-label={name ? `Account, ${name}` : "Account"}
            onClick={() => setAccount((open) => !open)}
            className="inline-flex size-11 items-center justify-center rounded-full bg-primary text-[15px] font-semibold text-on-primary hover:opacity-90"
          >
            {(name ?? email ?? "?").slice(0, 1).toUpperCase()}
          </button>
          <Menu open={account} onClose={() => setAccount(false)} label="Account" align="right" className="w-72">
            <div className="px-4 pb-2 pt-1">
              {name ? <p className="truncate text-[15px] font-semibold">{name}</p> : null}
              {email ? <p className="truncate text-sm text-fg2" title={email}>{email}</p> : null}
            </div>
            <form action="/instructors/portal/signout" method="post">
              <button type="submit" role="menuitem" className="flex min-h-11 w-full items-center gap-3 px-4 text-left text-[15px] hover:bg-grey focus-visible:bg-grey">
                <Icon name="signout" size={20} className="shrink-0 text-fg2" />
                Sign out
              </button>
            </form>
          </Menu>
        </div>
      </header>
      {children}
      <nav aria-label="Portal sections" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-paper lg:hidden">
        {TABS.map((tab) => {
          const on = pathname === tab.href;
          return (
            <Link key={tab.href} href={tab.href} aria-current={on ? "page" : undefined} className={`flex min-h-16 flex-1 flex-col items-center justify-center gap-0.5 text-[12.5px] font-semibold ${on ? "text-fg1" : "text-fg2"}`}>
              <span className={`inline-flex h-7 w-14 items-center justify-center rounded-full ${on ? "bg-mint" : ""}`}><Icon name={tab.icon} size={20} /></span>
              {tab.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
