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
    <div className="flex flex-col gap-3">
      <Skeleton className="h-8 w-64 max-w-full" />
      <Skeleton className="h-4 w-80 max-w-full" />
    </div>
    <div className="grid grid-cols-2 gap-6 border-y border-line py-4 lg:grid-cols-4">
      {[0, 1, 2, 3].map((number) => (
        <Skeleton key={number} className="h-13 w-28" />
      ))}
    </div>
    <div className="grid gap-x-12 gap-y-8 xl:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="flex flex-col divide-y divide-line">
        {[0, 1, 2].map((row) => (
          <div key={row} className="py-5">
            <Skeleton className="h-8" />
          </div>
        ))}
      </div>
      <Skeleton className="h-48 rounded-xl" />
    </div>
  </SkeletonStatus>
);

export default Loading;
