/**
 * @file What shows while a file's history is read: its title, the form that compares two versions
 * and a timeline of versions.
 */

import { Skeleton, SkeletonStatus } from "@/components/ui/skeleton";

/**
 * Renders the waiting state.
 * @returns The shapes and a message for a screen reader.
 */
const Loading = () => (
  <SkeletonStatus label="Reading the history...">
    <div className="flex flex-col items-start gap-3">
      <Skeleton className="h-7 w-52 rounded-full" />
      <Skeleton className="h-11 w-96 max-w-full" />
      <Skeleton className="h-4 w-72 max-w-full" />
    </div>
    <Skeleton variant="card" className="h-24" />
    <Skeleton variant="card" className="h-64" />
  </SkeletonStatus>
);

export default Loading;
