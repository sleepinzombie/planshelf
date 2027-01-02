/**
 * @file The list of rows in the command palette: the pages and the plans and docs a search found. A
 * row is chosen by moving over it and opened by a click.
 */

import type { ReactElement } from "react";

import type { PaletteRowData } from "./palette";
import { PaletteRow } from "./palette-row";

/**
 * Renders the rows.
 * @param props - The component's props.
 * @param props.id - The list's id, which the search field points at.
 * @param props.rows - The rows to show.
 * @param props.terms - The words searched for, which are marked in the text around them.
 * @param props.current - The row that is chosen.
 * @param props.onChoose - Called with a row's number when the pointer moves over it.
 * @param props.onGo - Called with a row's address when it is clicked.
 * @returns The list.
 * @example
 * <PaletteList id="list" rows={rows} current={0} onChoose={setChosen} onGo={go} />
 */
export const PaletteList = ({
  id,
  rows,
  terms = [],
  current,
  onChoose,
  onGo,
}: {
  id: string;
  rows: readonly PaletteRowData[];
  terms?: readonly string[];
  current: number;
  onChoose: (index: number) => void;
  onGo: (href: string) => void;
}): ReactElement => (
  <ul id={id} role="listbox" aria-label="Results" className="max-h-[50vh] overflow-y-auto p-2">
    {rows.map((row, index) => (
      <li
        key={row.key}
        id={`${id}-${index}`}
        role="option"
        aria-selected={index === current}
        onMouseMove={() => onChoose(index)}
        onClick={() => onGo(row.href)}
        className="flex cursor-pointer items-center rounded-2xl px-3.5 py-2.5 text-sm aria-selected:bg-accent-soft aria-selected:text-foreground"
      >
        <PaletteRow content={row.content} terms={terms} />
      </li>
    ))}
  </ul>
);
