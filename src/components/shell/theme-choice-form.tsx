/**
 * @file The form for one colour scheme choice, shared by the account menu and the Settings page so
 * both behave the same. With a script, the submit is intercepted and the scheme changes in the browser
 * at once, with no reload and no request. Without one, the form posts to the server action, which stores
 * the choice and the page is rendered again with it.
 */

"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactElement, ReactNode } from "react";

import { useTheme } from "@/components/shell/theme-provider";
import type { ThemeChoice } from "@/lib/preferences/theme";

import { chooseTheme } from "./theme-action";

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
 * @param props.onChosen - Called after the scheme was changed in the browser, such as to close a menu.
 * @param props.children - The submit button.
 * @returns The form.
 * @example
 * <ThemeChoiceForm choice="dark"><button type="submit">Dark</button></ThemeChoiceForm>
 */
export const ThemeChoiceForm = ({
  choice,
  onChosen,
  children,
}: {
  choice: ThemeChoice;
  onChosen?: () => void;
  children: ReactNode;
}): ReactElement => {
  const live = useTheme();
  return (
    <form
      action={chooseTheme}
      onSubmit={(event) => {
        if (live) {
          event.preventDefault();
          live.setTheme(choice);
          onChosen?.();
        }
      }}
    >
      <input type="hidden" name="theme" value={choice} />
      {children}
    </form>
  );
};
