import { PageBody } from "@/components/organisations/AppBar";

/**
 * Shown the moment a portal tab is opened, while its page waits on the API.
 * Without it a click did nothing visible for the two to five seconds the
 * server took, and the tabs read as broken rather than slow.
 */
export default function PortalLoading() {
  return (
    <PageBody>
      <div className="space-y-5" aria-label="Loading" aria-busy="true">
        <div className="h-9 w-48 animate-pulse rounded-inner bg-grey2" />
        <div className="overflow-hidden rounded-card border border-line bg-card">
          {Array.from({ length: 7 }).map((_, idx) => (
            <div key={idx} className="flex items-center gap-4 border-b border-line px-5 py-4 last:border-b-0">
              <div className="size-9 shrink-0 animate-pulse rounded-full bg-grey2" />
              <div className="h-4 w-40 animate-pulse rounded-full bg-grey2" />
              <div className="h-4 flex-1 animate-pulse rounded-full bg-grey" />
            </div>
          ))}
        </div>
      </div>
    </PageBody>
  );
}
