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
    <div className="flex flex-col gap-4 border-b border-line pb-6">
      <Skeleton className="h-9 w-96 max-w-full" />
      <div className="flex gap-3">
        <Skeleton className="h-6 w-20 rounded-full" />
        <Skeleton className="h-6 w-32" />
      </div>
    </div>
    <div className="flex flex-col gap-6">
      {[0, 1, 2, 3].map((entry) => (
        <div key={entry} className="flex flex-col gap-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      ))}
    </div>
  </SkeletonStatus>
);

export default Loading;
