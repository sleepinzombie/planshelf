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
    <div className="flex flex-col gap-3">
      <Skeleton className="h-9 w-40" />
      <Skeleton className="h-4 w-72 max-w-full" />
    </div>
    <Skeleton variant="card" className="h-24" />
    <div className="flex flex-col gap-6">
      {[0, 1, 2, 3].map((version) => (
        <div key={version} className="flex gap-4">
          <Skeleton className="mt-1.5 size-3 shrink-0 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-5 w-80 max-w-full" />
            <Skeleton className="h-3 w-56 max-w-full" />
          </div>
        </div>
      ))}
    </div>
  </SkeletonStatus>
);

export default Loading;
