"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { OPERATOR_NAV, isActive, usePortal } from "@/components/organisations/PortalShell";
import { Icon, Menu, MenuItem, Wordmark } from "@/components/organisations/ui";
import WhatsAppLink from "@/components/organisations/WhatsAppLink";
import { WHATSAPP_FAQ_URL } from "@/lib/organisations/operators";
import { OPERATOR_HOME } from "@/lib/organisations/role";

/**
 * The top of a page. For an operator it is the whole frame, as a desktop
 * calendar's top bar is: the wordmark, its pages (OPERATOR_NAV)
 * as tabs, the page's own controls (`children`), and the account. On a phone or a
 * narrow window the tabs sit along the bottom. For an admin, whose frame is the side menu, it is
 * only the row of the page's controls.
 */
export default function AppBar({ children, fallback = false }: { children?: ReactNode; fallback?: boolean }) {
  const { email, schoolChosen, role, register } = usePortal();
  const pathname = usePathname() || OPERATOR_HOME;
  const [account, setAccount] = useState(false);
  const [whatsapp, setWhatsapp] = useState(false);
  useEffect(() => (fallback ? undefined : register()), [fallback, register]);

  if (role !== "operator") {
    return children ? <div className="mb-4 flex min-h-11 flex-wrap items-center gap-2 print:hidden">{children}</div> : null;
  }

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 items-center gap-1 bg-paper px-2 sm:px-4 print:hidden">
        <Link href={OPERATOR_HOME} className="hidden min-h-11 shrink-0 items-center rounded-inner px-2 sm:flex xl:hidden 2xl:flex">
          <Wordmark size={22} />
          <span className="sr-only">school portal, home</span>
        </Link>
        <nav aria-label="Portal sections" className="ml-1 hidden h-full shrink-0 items-stretch xl:flex">
          {OPERATOR_NAV.map((item) => {
            const on = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={on ? "page" : undefined}
                className={`relative flex items-center px-3 text-[15px] font-semibold ${on ? "text-fg1" : "text-fg2 hover:text-fg1"}`}
              >
                {item.label}
                {on ? <span aria-hidden className="absolute inset-x-3 bottom-0 h-[3px] rounded-t-full bg-primary" /> : null}
              </Link>
            );
          })}
        </nav>
        <div className="flex min-w-0 flex-1 items-center gap-1 sm:gap-2 xl:pl-3">{children}</div>
        <div className="relative shrink-0">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={account}
            aria-label={email ? `Account, ${email}` : "Account"}
            onClick={() => setAccount((open) => !open)}
            className="inline-flex size-10 items-center justify-center rounded-full bg-primary text-[15px] font-semibold text-on-primary hover:opacity-90"
          >
            {(email ?? "?").slice(0, 1).toUpperCase()}
          </button>
          <Menu open={account} onClose={() => setAccount(false)} label="Account" align="right" className="w-72">
            {email ? (
              <p className="truncate px-4 pb-2 pt-1 text-sm text-fg2" title={email}>
                {email}
              </p>
            ) : null}
            <MenuItem icon="message" onClick={() => { setAccount(false); setWhatsapp(true); }}>
              Link WhatsApp
            </MenuItem>
            <MenuItem icon="info" href={WHATSAPP_FAQ_URL} onClick={() => setAccount(false)}>
              WhatsApp questions
            </MenuItem>
            {schoolChosen ? (
              <MenuItem icon="building" href={`/organisations/choose?next=${encodeURIComponent(pathname)}`} onClick={() => setAccount(false)}>
                Change school
              </MenuItem>
            ) : null}
            <form action="/organisations/auth/signout" method="post">
              <button type="submit" role="menuitem" className="flex min-h-11 w-full items-center gap-3 px-4 text-left text-[15px] hover:bg-grey focus-visible:bg-grey">
                <Icon name="signout" size={20} className="shrink-0 text-fg2" />
                Sign out
              </button>
            </form>
          </Menu>
        </div>
      </header>
      {whatsapp ? <WhatsAppLink onClose={() => setWhatsapp(false)} /> : null}

      <nav aria-label="Portal sections" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-paper xl:hidden print:hidden">
        {OPERATOR_NAV.map((item) => {
          const on = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={on ? "page" : undefined}
              className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[12.5px] font-semibold ${on ? "text-fg1" : "text-fg2"}`}
            >
              <span className={`inline-flex h-7 w-14 items-center justify-center rounded-full ${on ? "bg-mint" : ""}`}>
                <Icon name={item.icon} size={20} />
              </span>
              {item.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}

/** The body of a page that is a list, not the calendar: a centred column under an operator's bar; an admin's frame already has one. */
export function PageBody({ children }: { children: ReactNode }) {
  const { role } = usePortal();
  return role === "operator" ? <main className="mx-auto max-w-6xl px-4 pb-24 pt-3 sm:px-6 xl:pb-10">{children}</main> : <>{children}</>;
}

/** The search box in the top bar, as a desktop calendar's: grey, rounded, an icon at its start. */
export function SearchBox({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (value: string) => void; placeholder: string }) {
  return (
    <label className="relative block w-full max-w-xl">
      <span className="sr-only">{label}</span>
      <Icon name="search" size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-fg2" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        className="min-h-11 w-full rounded-full border-[1.5px] border-grey bg-grey pl-12 pr-4 text-[15px] text-fg1 hover:border-line focus-visible:border-fg1 focus-visible:bg-card"
      />
    </label>
  );
}
