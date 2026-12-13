/**
 * @file What shows while a page reads the repository, for the pages that have no loading state of
 * their own: a title and a few lines. The first read after a change fetches every file that
 * changed, which can take a moment.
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
    <div className="flex flex-col gap-3">
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  </SkeletonStatus>
);

export default Loading;
