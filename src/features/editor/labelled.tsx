/**
 * @file A label and the control it names, with a line under it that says what the field does.
 */

import type { ReactElement } from "react";

/**
 * Renders a label and the control it names.
 * @param props - The component's props.
 * @param props.id - The control's id.
 * @param props.label - What the control is called.
 * @param props.hint - A line under the control that says what it does.
 * @param props.wide - Whether it takes the whole row.
 * @param props.children - The control.
 * @returns The labelled control.
 */
export const Labelled = ({
  id,
  label,
  hint,
  wide,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  wide?: boolean;
  children: ReactElement;
}): ReactElement => (
  <div className={`flex flex-col gap-1 ${wide ? "sm:col-span-2" : ""}`}>
    <label htmlFor={id} className="text-sm font-medium">
      {label}
    </label>
    {children}
    {hint && (
      <p id={`${id}-hint`} className="text-xs text-muted">
        {hint}
      </p>
    )}
  </div>
);
