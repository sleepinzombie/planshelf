/**
 * @file What shows while the changes in a file are worked out: the page's title, the two
 * versions' details and a block for the changed sections.
 */

import { Skeleton, SkeletonStatus } from "@/components/ui/skeleton";

/**
 * Renders the waiting state.
 * @returns The shapes and a message for a screen reader.
 */
const Loading = () => (
  <SkeletonStatus label="Finding what changed...">
    <div className="flex flex-col items-start gap-3">
      <Skeleton className="h-7 w-52 rounded-full" />
      <Skeleton className="h-11 w-96 max-w-full" />
      <Skeleton className="h-4 w-72 max-w-full" />
    </div>
    <Skeleton variant="card" className="h-20" />
    <div className="grid gap-4 sm:grid-cols-2">
      <Skeleton variant="card" className="h-20" />
      <Skeleton variant="card" className="h-20" />
    </div>
    <Skeleton variant="card" className="h-48" />
  </SkeletonStatus>
);

export default Loading;
