/**
 * @file What shows while the list reads the repository: its title, the filter bar and a few rows.
 */

import { Skeleton, SkeletonStatus } from "@/components/ui/skeleton";

/**
 * Renders the waiting state.
 * @returns The shapes and a message for a screen reader.
 */
const Loading = () => (
  <SkeletonStatus label="Reading the list...">
    <div className="flex flex-col gap-3">
      <Skeleton className="h-9 w-40" />
      <Skeleton className="h-4 w-96 max-w-full" />
    </div>
    <Skeleton variant="card" className="h-24" />
    <div className="flex flex-col gap-px overflow-hidden rounded-2xl border border-line bg-line">
      {[0, 1, 2, 3, 4, 5].map((row) => (
        <Skeleton key={row} variant="card" className="h-16 rounded-none border-0" />
      ))}
    </div>
  </SkeletonStatus>
);

export default Loading;
