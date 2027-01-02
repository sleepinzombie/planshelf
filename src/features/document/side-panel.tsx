/**
 * @file The frame around what is said about a document. On a wide screen it is a column beside the
 * text that stays in view. Below that it is one folded block above the text, so the text still starts
 * near the top of a phone.
 *
 * Both are the same `details` element, so nothing in it is in the page twice. The stylesheet shows its
 * content on a wide screen whether it is open or not, and only hides the line that opens it in a
 * browser that can do that. Any other browser keeps a block that works by pressing it.
 *
 * As a column its width is the reader's choice. The sizer gives it, and the content is kept from
 * having a say in it, or a long word would make the column wider.
 */

import type { ReactElement, ReactNode } from "react";

import { PanelHandle } from "@/components/panel/panel-handle";
import { PanelSizer } from "@/components/panel/panel-width";

/**
 * Renders the frame: one card, with a thin line between its parts.
 * @param props - The component's props.
 * @param props.children - The parts. One that renders nothing takes no space.
 * @returns The panel.
 * @example
 * <SidePanel><DocumentDetails entry={entry} path={path} titles={titles} /></SidePanel>
 */
export const SidePanel = ({ children }: { children: ReactNode }): ReactElement => (
  <aside
    aria-label="About this document"
    className="text-[13px]/5 xl:relative xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:-mt-8 xl:grid xl:grid-rows-subgrid xl:pl-px"
  >
    {/* The column starts at the top of the page, so the line beside it needs no scrolling to be focused. */}
    <PanelSizer />
    <PanelHandle />
    <details className="rounded-2xl border border-line bg-card shadow-card xl:sticky xl:top-16 xl:row-start-2 xl:max-h-[calc(100vh-4.5rem)] xl:self-start xl:overflow-y-auto xl:[contain:inline-size] xl:[&::details-content]:[content-visibility:visible]">
      <summary className="cursor-pointer px-4 py-3 text-sm font-medium xl:supports-[selector(::details-content)]:hidden">
        Details and contents
      </summary>
      <div className="flex flex-col divide-y divide-line px-4 xl:px-6 xl:py-1 [&>*]:py-5">
        {children}
      </div>
    </details>
  </aside>
);
