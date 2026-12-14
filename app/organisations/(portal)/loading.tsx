import { Card } from "@/components/organisations/ui";

/**
 * Shown the moment a portal tab is opened, while its page waits on the API.
 * Without it a click did nothing visible for the two to five seconds the
 * server took, and the tabs read as broken rather than slow.
 */
export default function PortalLoading() {
  return (
    <div className="space-y-6" aria-label="Loading" aria-busy="true">
      <div>
        <div className="h-9 w-48 animate-pulse rounded-inner bg-grey2" />
        <div className="mt-3 h-4 w-80 max-w-full animate-pulse rounded-full bg-grey" />
      </div>

      <Card as="div">
        <div className="h-6 w-40 animate-pulse rounded-inner bg-grey2" />
        <div className="mt-4 space-y-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-11 animate-pulse rounded-inner bg-grey" />
          ))}
        </div>
      </Card>
    </div>
  );
}
