/**
 * @file A switch: a button that shows whether something is on and changes it when pressed. The state
 * is told to assistive technology with `role="switch"` and `aria-checked`, and the label is inside the
 * button, so pressing the text works too and the label is the switch's name. It is a submit button,
 * so inside a form it works without a script, and a script can take over with `onClick`.
 */

import type { ComponentPropsWithoutRef, ReactElement } from "react";

/**
 * Renders the switch.
 * @param props - The props of a `button` element, apart from its type and role.
 * @param props.on - Whether the switch is on.
 * @param props.className - Extra classes for the button.
 * @param props.children - The label, which says what the switch turns on.
 * @returns The switch with its label.
 * @example
 * <form action={setLookup}>
 *   <Switch on={false}>Show titles</Switch>
 * </form>
 */
export const Switch = ({
  on,
  className = "",
  children,
  ...props
}: Omit<ComponentPropsWithoutRef<"button">, "type" | "role" | "aria-checked"> & {
  on: boolean;
}): ReactElement => (
  <button
    {...props}
    type="submit"
    role="switch"
    aria-checked={on}
    className={`flex items-center gap-3 rounded-lg text-left text-sm ${className}`}
  >
    <span
      aria-hidden="true"
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-line transition-colors ${on ? "bg-accent" : "bg-raised"}`}
    >
      <span
        className={`size-4 rounded-full shadow-card transition-transform ${on ? "translate-x-6 bg-background" : "translate-x-1 bg-muted"}`}
      />
    </span>
    <span>{children}</span>
  </button>
);
