/**
 * @file The colour scheme setting: the three choices as a row of buttons. Each is a plain form post
 * to `/theme`, so it works without a script, and with one the scheme changes at once.
 */

"use client";

import { Check } from "lucide-react";
import type { ReactElement } from "react";

import { THEME_CHOICES, ThemeChoiceForm } from "@/components/shell/theme-choice-form";
import { useTheme } from "@/components/shell/theme-provider";
import { Icon } from "@/components/ui/icon";
import type { ForcedTheme, ThemeChoice } from "@/lib/preferences/theme";

/** The page the choice comes back to when it is posted without a script. */
const SETTINGS_PATH = "/settings";

/**
 * Renders the choices.
 * @param props - The component's props.
 * @param props.theme - The scheme the server read, used when no provider is above.
 * @returns The group of buttons.
 * @example
 * <ThemeSetting theme="dark" />
 */
export const ThemeSetting = ({ theme }: { theme: ForcedTheme | undefined }): ReactElement => {
  const live = useTheme();
  const current: ThemeChoice = (live ? live.theme : theme) ?? "system";
  return (
    <div role="group" aria-label="Colour scheme" className="flex flex-wrap gap-2">
      {THEME_CHOICES.map(({ choice, label, icon }) => (
        <ThemeChoiceForm key={choice} choice={choice} returnTo={SETTINGS_PATH}>
          <button
            type="submit"
            aria-current={choice === current ? "true" : undefined}
            className="flex items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-sm transition-colors hover:bg-raised aria-[current=true]:border-accent aria-[current=true]:font-medium aria-[current=true]:text-accent sm:py-1.5"
          >
            <Icon icon={icon} />
            {label}
            {choice === current && <Icon icon={Check} />}
          </button>
        </ThemeChoiceForm>
      ))}
    </div>
  );
};
