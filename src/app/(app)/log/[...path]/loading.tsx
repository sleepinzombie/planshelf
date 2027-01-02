/**
 * @file What shows while a document's log is read: its title, a row for its details and a block for
 * each of a few entries, so the page does not jump when the log arrives.
 */

import { Skeleton, SkeletonStatus } from "@/components/ui/skeleton";

/**
 * Renders the waiting state.
 * @returns The shapes and a message for a screen reader.
 */
const Loading = () => (
  <SkeletonStatus label="Reading the log...">
    <div className="flex flex-col items-start gap-3">
      <Skeleton className="h-7 w-52 rounded-full" />
      <Skeleton className="h-11 w-96 max-w-full" />
    </div>
    <div className="flex flex-col gap-3">
      {[0, 1, 2, 3].map((entry) => (
        <Skeleton key={entry} variant="card" className="h-24" />
      ))}
    </div>
  </SkeletonStatus>
);

export default Loading;
