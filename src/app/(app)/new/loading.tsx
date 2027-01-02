/**
 * @file What shows while the New page loads: a title, a grid for the fields and two panes for the
 * text and its preview, so the page does not jump when the form arrives.
 */

import { Skeleton, SkeletonStatus } from "@/components/ui/skeleton";

/**
 * Renders the waiting state.
 * @returns The shapes and a message for a screen reader.
 */
const Loading = () => (
  <SkeletonStatus label="Opening the form...">
    <Skeleton className="h-11 w-72 max-w-full" />
    <Skeleton variant="card" className="h-96" />
    <div className="grid gap-3.5 lg:grid-cols-2">
      <Skeleton variant="card" className="h-[24rem]" />
      <Skeleton variant="card" className="h-[24rem]" />
    </div>
  </SkeletonStatus>
);

export default Loading;
