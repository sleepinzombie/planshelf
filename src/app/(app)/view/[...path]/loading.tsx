/**
 * @file What shows while a document is read: its title and its text, with the panel beside them from
 * the `xl` width, so the page does not jump when the document arrives.
 */

import { Skeleton, SkeletonStatus } from "@/components/ui/skeleton";
import { PanelSizer } from "@/features/document/panel-width";

/**
 * Renders the waiting state.
 * @returns The shapes and a message for a screen reader.
 */
const Loading = () => (
  <SkeletonStatus label="Reading the document...">
    <div className="xl:-mr-10 xl:grid xl:min-h-[calc(100vh-8rem)] xl:grid-cols-[minmax(0,1fr)_auto] xl:gap-x-10">
      <div className="flex flex-col gap-3">
        <Skeleton className="mb-5 h-9 w-96 max-w-full" />
        {["w-full", "w-full", "w-5/6", "w-full", "w-2/3", "w-full", "w-3/4"].map((width, line) => (
          <Skeleton key={line} className={`h-4 ${width}`} />
        ))}
      </div>
      <div className="hidden border-l border-line xl:-my-8 xl:block">
        <PanelSizer />
        <div className="flex flex-col gap-3 px-6 py-7">
          {["w-32", "w-24", "w-36", "w-40", "w-28"].map((width) => (
            <Skeleton key={width} className={`h-4 ${width}`} />
          ))}
        </div>
      </div>
    </div>
  </SkeletonStatus>
);

export default Loading;
