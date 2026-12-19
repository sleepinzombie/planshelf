/**
 * @file The form for one colour scheme choice, shared by the account menu and the Settings page so
 * both behave the same. It posts to `/theme`, which works without a script. With a script, the
 * submit is intercepted and the scheme changes in the browser at once, with no reload.
 */

"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactElement, ReactNode } from "react";

import { useTheme } from "@/components/shell/theme-provider";
import { THEME_PATH, type ThemeChoice } from "@/lib/preferences/theme";

/** The scheme choices, in the order they are listed. */
export const THEME_CHOICES: readonly { choice: ThemeChoice; label: string; icon: LucideIcon }[] = [
  { choice: "system", label: "System", icon: Monitor },
  { choice: "light", label: "Light", icon: Sun },
  { choice: "dark", label: "Dark", icon: Moon },
];

/**
 * Renders the form around a choice's button.
 * @param props - The component's props.
 * @param props.choice - The choice the button makes.
 * @param props.returnTo - The page to come back to after a post without a script.
 * @param props.onChosen - Called after the scheme was changed in the browser, such as to close a menu.
 * @param props.children - The submit button.
 * @returns The form.
 * @example
 * <ThemeChoiceForm choice="dark" returnTo="/settings"><button type="submit">Dark</button></ThemeChoiceForm>
 */
export const ThemeChoiceForm = ({
  choice,
  returnTo,
  onChosen,
  children,
}: {
  choice: ThemeChoice;
  returnTo: string;
  onChosen?: () => void;
  children: ReactNode;
}): ReactElement => {
  const live = useTheme();
  return (
    <form
      method="post"
      action={THEME_PATH}
      onSubmit={(event) => {
        if (live) {
          event.preventDefault();
          live.setTheme(choice);
          onChosen?.();
        }
      }}
    >
      <input type="hidden" name="theme" value={choice} />
      <input type="hidden" name="returnTo" value={returnTo} />
      {children}
    </form>
  );
};
