/**
 * @file What shows while the dashboard reads the repository: shapes about the size of its header,
 * its numbers, its projects and its panel. The first read after a change fetches every file that changed, which
 * can take a moment.
 */

import { Skeleton, SkeletonStatus } from "@/components/ui/skeleton";

/**
 * Renders the waiting state.
 * @returns The shapes and a message for a screen reader.
 */
const Loading = () => (
  <SkeletonStatus label="Reading the repository...">
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-col items-center gap-4 py-6">
        <Skeleton className="h-7 w-48 rounded-full" />
        <Skeleton className="h-12 w-96 max-w-full" />
        <Skeleton className="h-12 w-80 max-w-full" />
        <Skeleton className="h-9 w-[32rem] max-w-full rounded-full" />
      </div>
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((card) => (
          <Skeleton key={card} variant="card" className="h-40" />
        ))}
      </div>
      <div className="grid gap-3.5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Skeleton variant="card" className="h-64" />
        <Skeleton variant="card" className="h-48" />
      </div>
    </div>
  </SkeletonStatus>
);

export default Loading;
