/**
 * @file What shows while a document is read: its title and its text, with the panel beside them from
 * the `xl` width, so the page does not jump when the document arrives.
 */

import { Skeleton, SkeletonStatus } from "@/components/ui/skeleton";
import { PanelSizer } from "@/components/panel/panel-width";

/**
 * Renders the waiting state.
 * @returns The shapes and a message for a screen reader.
 */
const Loading = () => (
  <SkeletonStatus label="Reading the document...">
    <div className="xl:grid xl:min-h-[calc(100vh-8rem)] xl:grid-cols-[minmax(0,1fr)_auto] xl:grid-rows-[auto_1fr] xl:gap-x-5">
      <div className="mb-6 flex flex-col items-start gap-3 xl:col-start-1">
        <Skeleton className="h-7 w-52 rounded-full" />
        <Skeleton className="h-11 w-96 max-w-full" />
      </div>
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5 sm:px-6">
        {["w-full", "w-full", "w-5/6", "w-full", "w-2/3", "w-full", "w-3/4"].map((width, line) => (
          <Skeleton key={line} className={`h-4 ${width}`} />
        ))}
      </div>
      <div className="hidden xl:col-start-2 xl:row-start-2 xl:block xl:pl-px">
        <PanelSizer />
        <div className="flex flex-col gap-3 rounded-2xl border border-line bg-card px-6 py-6 shadow-card">
          {["w-32", "w-24", "w-36", "w-40", "w-28"].map((width) => (
            <Skeleton key={width} className={`h-4 ${width}`} />
          ))}
        </div>
      </div>
    </div>
  </SkeletonStatus>
);

export default Loading;
