export default function OpsLoading() {
  const bar = "animate-pulse rounded-inner bg-grey2";
  return (
    <div className="space-y-6" role="status" aria-label="Loading">
      <div className={`h-10 w-48 ${bar}`} />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="h-28 animate-pulse rounded-tile bg-grey" />
        ))}
      </div>
      <div className="space-y-3 rounded-card border-[1.5px] border-line bg-card p-5">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className={`h-10 ${bar}`} />
        ))}
      </div>
    </div>
  );
}
