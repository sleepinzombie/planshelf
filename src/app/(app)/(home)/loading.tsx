/**
 * @file What shows while the dashboard reads the repository: shapes about the size of its header,
 * its cards and its panel. The first read after a change fetches every file that changed, which
 * can take a moment.
 */

import { Skeleton, SkeletonStatus } from "@/components/ui/skeleton";

/**
 * Renders the waiting state.
 * @returns The shapes and a message for a screen reader.
 */
const Loading = () => (
  <SkeletonStatus label="Reading the repository...">
    <div className="flex flex-col gap-3">
      <Skeleton className="h-8 w-64 max-w-full" />
      <Skeleton className="h-4 w-80 max-w-full" />
    </div>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {[0, 1, 2, 3].map((card) => (
        <Skeleton key={card} variant="card" className="h-24" />
      ))}
    </div>
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-3">
        {[0, 1].map((card) => (
          <Skeleton key={card} variant="card" className="h-36" />
        ))}
      </div>
      <Skeleton variant="card" className="h-48" />
    </div>
  </SkeletonStatus>
);

export default Loading;
