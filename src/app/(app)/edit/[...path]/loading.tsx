/**
 * @file What shows while the editor loads: a title, a grid for the fields and two panes for the text
 * and its preview, so the page does not jump when the form arrives.
 */

import { Skeleton, SkeletonStatus } from "@/components/ui/skeleton";

/**
 * Renders the waiting state.
 * @returns The shapes and a message for a screen reader.
 */
const Loading = () => (
  <SkeletonStatus label="Opening the editor...">
    <Skeleton className="h-9 w-96 max-w-full" />
    <div className="grid gap-4 sm:grid-cols-2">
      <Skeleton className="h-9 sm:col-span-2" />
      <Skeleton className="h-9" />
      <Skeleton className="h-9" />
    </div>
    <div className="grid gap-4 lg:grid-cols-2">
      <Skeleton className="h-[32rem]" />
      <Skeleton className="h-[32rem]" />
    </div>
  </SkeletonStatus>
);

export default Loading;
