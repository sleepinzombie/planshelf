/**
 * @file What shows while two versions of a file are compared: the two versions' details and the
 * block of changed lines.
 */

import { Skeleton, SkeletonStatus } from "@/components/ui/skeleton";

/**
 * Renders the waiting state.
 * @returns The shapes and a message for a screen reader.
 */
const Loading = () => (
  <SkeletonStatus label="Comparing the versions...">
    <div className="flex flex-col items-start gap-3">
      <Skeleton className="h-7 w-52 rounded-full" />
      <Skeleton className="h-11 w-96 max-w-full" />
      <Skeleton className="h-4 w-72 max-w-full" />
    </div>
    <div className="grid gap-4 sm:grid-cols-2">
      <Skeleton variant="card" className="h-20" />
      <Skeleton variant="card" className="h-20" />
    </div>
    <Skeleton variant="card" className="h-72" />
  </SkeletonStatus>
);

export default Loading;
