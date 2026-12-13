/**
 * @file What shows while a document is read: its title, a row for its details and its text, with
 * the contents beside it from the `lg` width, so the page does not jump when the document arrives.
 */

import { Skeleton, SkeletonStatus } from "@/components/ui/skeleton";

/**
 * Renders the waiting state.
 * @returns The shapes and a message for a screen reader.
 */
const Loading = () => (
  <SkeletonStatus label="Reading the document...">
    <div className="flex flex-col gap-4 border-b border-line pb-6">
      <Skeleton className="h-9 w-96 max-w-full" />
      <div className="flex gap-3">
        <Skeleton className="h-6 w-20 rounded-full" />
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-6 w-32" />
      </div>
    </div>
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_16rem]">
      <div className="flex flex-col gap-3">
        {["w-full", "w-full", "w-5/6", "w-full", "w-2/3", "w-full", "w-3/4"].map((width, line) => (
          <Skeleton key={line} className={`h-4 ${width}`} />
        ))}
      </div>
      <div className="hidden flex-col gap-3 lg:flex">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-4 w-32" />
      </div>
    </div>
  </SkeletonStatus>
);

export default Loading;
