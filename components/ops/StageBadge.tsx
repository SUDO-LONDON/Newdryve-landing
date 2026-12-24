import { StatusPill } from "@/components/organisations/ui";

// A stage always shows its word. The tint only says how it went: mint for a
// good end, red for a lost one, grey for everything still in between.
const GOOD = new Set([
  "Interested", "Active", "Agreed", "Live", "Published", "Posted", "Complete", "Delivered",
  "Accepted", "Signed up", "Booked first lesson", "Actively engaged",
]);
const LOST = new Set(["Not interested", "Declined", "Rejected", "Fell through", "Passed", "Lapsed", "Overdue"]);

export default function StageBadge({ stage }: { stage: string | null | undefined }) {
  if (!stage) return <span className="text-fg3">No stage</span>;
  return <StatusPill label={stage} tone={GOOD.has(stage) ? "mint" : LOST.has(stage) ? "red" : "grey"} />;
}
