/**
 * @file The lookup switch, which flips at once when it is pressed and lets the server confirm behind
 * it. Without a script it is an ordinary form post to the server action, which works because the
 * action itself is the form's `action`. Once the page has loaded, a press is handled here instead: the
 * new state is shown on the current frame with `useOptimistic`, and the action runs in a transition,
 * so the optimistic state lasts exactly as long as the action is pending. When the page is rendered
 * again, the state the server has takes its place, so a change the server did not make is undone on
 * its own. Pressing it twice in a row reads the state on screen, not a stale one.
 */

"use client";

import { useOptimistic, useTransition, type ReactElement, type SubmitEvent } from "react";

import { Switch } from "@/components/ui/switch";
import { toggledLookupChoice } from "@/lib/preferences/lookup";

/**
 * Renders the switch and its form.
 * @param props - The component's props.
 * @param props.on - Whether the lookup is on, as the server last rendered it.
 * @param props.action - The server action that stores the choice from a form with a `lookup` field.
 * @returns The form with the switch.
 * @example
 * <LookupSwitch on={false} action={setLookup} />
 */
export const LookupSwitch = ({
  on,
  action,
}: {
  on: boolean;
  action: (form: FormData) => Promise<void>;
}): ReactElement => {
  const [optimisticOn, setOptimisticOn] = useOptimistic(on);
  const [, startTransition] = useTransition();

  /**
   * Shows the new state at once and sends the choice, instead of the browser's own form post.
   * @param event - The form's submit event.
   */
  const onSubmit = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const choice = toggledLookupChoice(optimisticOn);
    startTransition(async () => {
      setOptimisticOn(choice === "on");
      const form = new FormData();
      form.set("lookup", choice);
      await action(form);
    });
  };

  return (
    <form action={action} onSubmit={onSubmit}>
      <input type="hidden" name="lookup" value={toggledLookupChoice(optimisticOn)} />
      <Switch on={optimisticOn}>Show titles and status of pull requests and issues</Switch>
    </form>
  );
};
