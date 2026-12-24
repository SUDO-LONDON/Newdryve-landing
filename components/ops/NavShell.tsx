"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon, Pill, Wordmark } from "@/components/organisations/ui";
import { BOARD_NAV } from "@/lib/ops/types";
import { OUTREACH, RUN_SECTIONS, TEAM_SECTIONS, TODAY, isOutreachPath, type OpsSection } from "@/lib/ops/nav";

// The sidebar: seven places, in three groups, with plain names. The nine
// outreach boards only unfold while you are in Outreach, so the list at rest
// fits on one screen and reads top to bottom as "what is where".
export default function NavShell({
  email,
  children,
}: {
  email: string | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  const isActive = (href: string) => (href === "/ops" ? pathname === "/ops" : pathname.startsWith(href));
  const inOutreach = isOutreachPath(pathname);

  const item = (section: OpsSection, active: boolean) => (
    <Link
      key={section.href}
      href={section.href}
      onClick={close}
      aria-current={active ? "page" : undefined}
      title={section.blurb}
      className={`flex min-h-11 items-center gap-3 rounded-full px-4 text-[15px] font-semibold ${
        active ? "bg-mint text-on-tint" : "text-fg2 hover:bg-grey hover:text-fg1"
      }`}
    >
      <Icon name={section.icon} size={20} />
      {section.label}
    </Link>
  );

  const heading = (text: string) => <p className="px-4 pb-1 text-sm text-fg3">{text}</p>;

  const group = (text: string, sections: OpsSection[]) => (
    <div className="space-y-1">
      {heading(text)}
      {sections.map((s) => item(s, isActive(s.href)))}
    </div>
  );

  const nav = (
    <nav className="space-y-5" aria-label="Portal sections">
      {item(TODAY, isActive(TODAY.href))}

      {group("Run the business", RUN_SECTIONS)}

      <div className="space-y-1">
        {heading("Grow")}
        {item(OUTREACH, inOutreach)}
        {inOutreach && (
          <div className="ml-6 space-y-3 border-l-[1.5px] border-line py-2 pl-3">
            {BOARD_NAV.map((m) => (
              <div key={m.module}>
                <p className="px-3 text-[13px] text-fg3">{m.moduleName}</p>
                {m.boards.map((b) => {
                  const href = `${m.basePath}/${b.id}`;
                  const active = pathname === href;
                  return (
                    <Link
                      key={b.id}
                      href={href}
                      onClick={close}
                      aria-current={active ? "page" : undefined}
                      className={`flex min-h-11 items-center rounded-full px-3 text-[15px] ${
                        active ? "bg-grey font-semibold text-fg1" : "text-fg2 hover:bg-grey hover:text-fg1"
                      }`}
                    >
                      {b.name}
                    </Link>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>

      {group("The company", TEAM_SECTIONS)}
    </nav>
  );

  const account = (
    <div className="space-y-3">
      {email ? (
        <p className="truncate text-sm text-fg2" title={email}>
          {email}
        </p>
      ) : null}
      <form action="/ops/auth/signout" method="post">
        <Pill type="submit" variant="secondary" small>
          Sign out
        </Pill>
      </form>
    </div>
  );

  const mark = (size: number) => (
    <Link href="/ops" onClick={close} className="flex min-h-11 items-center gap-2 rounded-inner">
      <Wordmark size={size} />
      <span className="text-[15px] font-semibold text-fg2">Ops</span>
    </Link>
  );

  return (
    <div className="min-h-screen bg-paper text-fg1 lg:flex">
      <aside className="hidden w-64 shrink-0 border-r-[1.5px] border-line lg:block">
        <div className="sticky top-0 flex h-screen flex-col gap-6 overflow-y-auto px-4 py-6">
          <div className="px-4">{mark(24)}</div>
          <div className="flex-1">{nav}</div>
          <div className="px-4">{account}</div>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 border-b-[1.5px] border-line bg-paper lg:hidden">
          <div className="flex items-center justify-between gap-3 px-4 py-2 sm:px-6">
            {mark(22)}
            {/* At phone and half-window widths the sidebar folds away; the button
                has to read as the way to every section (QA 29 Oct #40). */}
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="ops-menu"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-grey px-4 text-[15px] font-semibold"
            >
              {open ? "Close menu" : "All sections"}
              <Icon name={open ? "x" : "menu"} size={18} />
            </button>
          </div>
          {open && (
            <div id="ops-menu" className="max-h-[calc(100dvh-61px)] overflow-y-auto border-t-[1.5px] border-line px-4 py-4">
              {nav}
              <div className="mt-6 border-t-[1.5px] border-line px-4 pt-4">{account}</div>
            </div>
          )}
        </header>
        <main className="mx-auto min-w-0 max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
