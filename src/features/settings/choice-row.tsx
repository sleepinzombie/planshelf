/**
 * @file A setting with a few choices, as a row of buttons. Each is an ordinary form post to a server
 * action, so they work without a script. With one, the pressed choice is marked at once with
 * `useOptimistic`, and the state the server has replaces it when the page is rendered again.
 */

"use client";

import { Check } from "lucide-react";
import { useOptimistic, useTransition, type ReactElement } from "react";

import { Icon } from "@/components/ui/icon";

/**
 * Renders the choices.
 * @param props - The component's props.
 * @param props.label - What the group is called.
 * @param props.name - The form field the action reads.
 * @param props.choices - Each choice's value and what it is called.
 * @param props.value - The value in force, as the server last rendered it.
 * @param props.action - The server action that stores the choice.
 * @returns The group of buttons.
 * @example
 * <ChoiceRow label="Size" name="size" choices={sizes} value="small" action={saveSize} />
 */
export const ChoiceRow = ({
  label,
  name,
  choices,
  value,
  action,
}: {
  label: string;
  name: string;
  choices: readonly { value: string; label: string }[];
  value: string;
  action: (form: FormData) => Promise<void>;
}): ReactElement => {
  const [current, setCurrent] = useOptimistic(value);
  const [, startTransition] = useTransition();

  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {choices.map((choice) => (
        <form
          key={choice.value}
          action={action}
          onSubmit={(event) => {
            event.preventDefault();
            startTransition(async () => {
              setCurrent(choice.value);
              const form = new FormData();
              form.set(name, choice.value);
              await action(form);
            });
          }}
        >
          <input type="hidden" name={name} value={choice.value} />
          <button
            type="submit"
            aria-current={choice.value === current ? "true" : undefined}
            className="flex items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-sm transition-colors hover:bg-raised aria-[current=true]:border-accent aria-[current=true]:font-medium aria-[current=true]:text-accent sm:py-1.5"
          >
            {choice.label}
            {choice.value === current && <Icon icon={Check} />}
          </button>
        </form>
      ))}
    </div>
  );
};
