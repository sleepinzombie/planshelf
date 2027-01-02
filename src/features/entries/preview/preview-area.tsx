/**
 * @file The list with the preview of the chosen entry beside it, on a wide screen. The preview is a
 * column like the panel beside a document: it is a card level with the top of the list, stays in view
 * while the list scrolls, and has the width the reader gave that panel. On a narrower screen there is
 * only the list, whatever the address says.
 */

"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { createContext, useContext, type ReactElement, type ReactNode } from "react";

import { PanelHandle } from "@/components/panel/panel-handle";
import { PanelSizer } from "@/components/panel/panel-width";
import { Icon } from "@/components/ui/icon";
import { Skeleton } from "@/components/ui/skeleton";
import { viewHref } from "@/lib/navigation/hrefs";

import type { Filters } from "@/features/entries/filters";
import { usePreviewChoice } from "./preview-choice";
import { usePreview, type Preview } from "./use-preview";

const PreviewContext = createContext<Pick<Preview, "current" | "press">>({
  current: null,
  /**
   * Does nothing, so a row outside the area is an ordinary link.
   * @returns Nothing.
   */
  press: () => undefined,
});

/**
 * Renders the link that a row is.
 * @param props - The component's props.
 * @param props.path - The entry's path.
 * @param props.className - The row's classes.
 * @param props.children - What the row says.
 * @returns The link to the entry's document, marked when its preview is shown.
 * @example
 * <RowLink path={entry.path} className="grid">{entry.title}</RowLink>
 */
export const RowLink = ({
  path,
  className,
  children,
}: {
  path: string;
  className: string;
  children: ReactNode;
}): ReactElement => {
  const { current, press } = useContext(PreviewContext);
  return (
    <Link
      prefetch={false}
      href={viewHref(path)}
      title={path}
      data-entry={path}
      aria-current={path === current || undefined}
      onClick={(event) => press(event, path)}
      className={className}
    >
      {children}
    </Link>
  );
};

/**
 * Renders the column the preview is in.
 * @param props - The component's props.
 * @param props.busy - Whether another entry than the one shown is on its way.
 * @param props.onClose - Called to close it.
 * @param props.children - The preview, or null while the first one is on its way.
 * @returns The column.
 */
const PreviewPane = ({
  busy,
  onClose,
  children,
}: {
  busy: boolean;
  onClose: () => void;
  children: ReactNode;
}): ReactElement => (
  <aside
    aria-label="Preview"
    aria-busy={busy}
    data-preview
    className="relative hidden pl-px text-[13px]/5 xl:block"
  >
    <PanelSizer />
    <PanelHandle />
    <div className="sticky top-16 overflow-hidden rounded-2xl border border-line bg-card shadow-card [contain:inline-size]">
      <button
        type="button"
        aria-label="Close the preview"
        title="Close the preview"
        onClick={onClose}
        className="absolute top-5 right-2.5 z-10 flex size-8 items-center justify-center rounded-full bg-surface text-muted transition-colors hover:bg-raised hover:text-foreground"
      >
        <Icon icon={X} />
      </button>
      {children ?? (
        <div className="flex flex-col gap-4 px-5 py-5">
          <Skeleton className="h-5 w-3/5" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
        </div>
      )}
    </div>
  </aside>
);

/**
 * Renders the list and the preview.
 * @param props - The component's props.
 * @param props.filters - The filters that are set.
 * @param props.chosen - The path of the entry the preview is of, or null for none.
 * @param props.preview - The preview, rendered on the server.
 * @param props.children - The list.
 * @returns The two side by side, or the list alone.
 * @example
 * <PreviewArea filters={filters} chosen={path} preview={preview}>{list}</PreviewArea>
 */
export const PreviewArea = ({
  filters,
  chosen,
  preview,
  children,
}: {
  filters: Filters;
  chosen: string | null;
  preview: ReactNode;
  children: ReactNode;
}): ReactElement => {
  const { on } = usePreviewChoice();
  const { current, busy, area, press, onKeyDown, close } = usePreview(chosen, filters, on);
  const open = current !== null;
  return (
    <div
      ref={area}
      onKeyDown={onKeyDown}
      className={
        open
          ? "xl:grid xl:min-h-[calc(100vh-8rem)] xl:grid-cols-[minmax(0,1fr)_auto] xl:gap-x-5"
          : undefined
      }
    >
      <PreviewContext value={{ current, press }}>{children}</PreviewContext>
      <div aria-live="polite" className="hidden xl:contents">
        <span className="sr-only">
          {open && "A preview is shown after the list. Enter opens the document."}
        </span>
      </div>
      {open && (
        <PreviewPane busy={busy} onClose={close}>
          {chosen === null ? null : (
            <div
              key={chosen}
              className={`max-h-[calc(100vh-4.5rem)] overflow-y-auto overscroll-contain transition-opacity ${busy ? "opacity-50" : ""}`}
            >
              {preview}
            </div>
          )}
        </PreviewPane>
      )}
    </div>
  );
};
