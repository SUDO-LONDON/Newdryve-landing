import Link from "next/link";
import { Icon } from "@/components/organisations/ui";
import { addMonths, monthLabel } from "@/lib/organisations/calendar";

/** The month a page shows, with the ones either side. */
export default function MonthBar({ month, path }: { month: string; path: string }) {
  const to = (months: number) => `${path}?month=${addMonths(`${month}-01`, months).slice(0, 7)}`;
  const arrow = "inline-flex size-11 items-center justify-center rounded-full text-fg1 hover:bg-grey";
  return (
    <nav aria-label="Month" className="flex items-center gap-1">
      <Link href={to(-1)} aria-label="Earlier month" className={arrow}><Icon name="back" size={20} /></Link>
      <span className="min-w-36 text-center text-base font-semibold">{monthLabel(`${month}-01`)}</span>
      <Link href={to(1)} aria-label="Later month" className={arrow}><Icon name="chevron" size={20} /></Link>
    </nav>
  );
}
