/**
 * @file What shows while the list reads the repository: its title, the tabs, the filters and a few rows.
 */

import { Skeleton, SkeletonStatus } from "@/components/ui/skeleton";

/**
 * Renders the waiting state.
 * @returns The shapes and a message for a screen reader.
 */
const Loading = () => (
  <SkeletonStatus label="Reading the list...">
    <div className="flex flex-col gap-2">
      <Skeleton className="h-7 w-20" />
      <Skeleton className="h-4 w-72 max-w-full" />
    </div>
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {["w-32", "w-16", "w-20", "w-20", "w-24"].map((width, tab) => (
          <Skeleton key={tab} className={`h-8 rounded-lg ${width}`} />
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {[0, 1, 2, 3].map((filter) => (
          <Skeleton key={filter} className="h-9 w-36 rounded-lg" />
        ))}
      </div>
    </div>
    <div className="flex flex-col divide-y divide-line rounded-xl border border-line">
      {["w-56", "w-72", "w-48", "w-64", "w-52", "w-60"].map((width) => (
        <div key={width} className="flex h-16 items-center px-4">
          <Skeleton className={`h-4 max-w-full ${width}`} />
        </div>
      ))}
    </div>
  </SkeletonStatus>
);

export default Loading;
