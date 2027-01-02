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
    <div className="flex flex-col items-start gap-3">
      <Skeleton className="h-7 w-52 rounded-full" />
      <Skeleton className="h-11 w-96 max-w-full" />
      <Skeleton className="h-4 w-80 max-w-full" />
    </div>
    <Skeleton variant="card" className="h-64" />
    <div className="grid gap-3.5 lg:grid-cols-2">
      <Skeleton variant="card" className="h-[32rem]" />
      <Skeleton variant="card" className="h-[32rem]" />
    </div>
  </SkeletonStatus>
);

export default Loading;
