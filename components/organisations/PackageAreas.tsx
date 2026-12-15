/** The postcodes a package is sold for, as a small section of its box. Nothing when the school has not said. */
export default function PackageAreas({ areas }: { areas?: string | null }) {
  if (!areas) return null;
  return (
    <div className="mt-3 border-t border-line pt-2.5">
      <p className="text-[12.5px] font-semibold text-fg3">Postcodes</p>
      <p className="mt-0.5 text-sm font-semibold">{areas}</p>
    </div>
  );
}
