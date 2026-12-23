/** Shown the moment a tab is opened, while its page waits on the API. */
export default function Loading() {
  return (
    <main className="mx-auto max-w-5xl space-y-5 px-4 pt-6 sm:px-6" aria-label="Loading" aria-busy="true">
      <div className="h-9 w-48 animate-pulse rounded-inner bg-grey2" />
      <div className="h-80 animate-pulse rounded-card bg-grey" />
    </main>
  );
}
