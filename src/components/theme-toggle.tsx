/**
 * @file The button that cycles the colour scheme between light, dark and the system's. It is a plain
 * form post, so the choice is stored by the server and the next page already has the right scheme.
 * It is a client component only to know the page it sits on, because the app sends
 * `Referrer-Policy: no-referrer` and the server cannot otherwise tell where to return to.
 */

"use client";

import { usePathname, useSearchParams } from "next/navigation";
import type { ReactElement } from "react";

import { THEME_PATH, nextChoice, type ForcedTheme } from "@/lib/theme";

const LABELS = { light: "Light", dark: "Dark", system: "System" } as const;

/**
 * Renders the toggle.
 * @param props - The component's props.
 * @param props.current - The scheme in force, or undefined when following the system.
 * @returns The form with its button.
 * @example
 * <ThemeToggle current="dark" />
 */
export const ThemeToggle = ({ current }: { current: ForcedTheme | undefined }): ReactElement => {
  const pathname = usePathname() ?? "/";
  const query = useSearchParams()?.toString() ?? "";
  const next = nextChoice(current);
  return (
    <form method="post" action={THEME_PATH}>
      <input type="hidden" name="theme" value={next} />
      <input type="hidden" name="returnTo" value={query ? `${pathname}?${query}` : pathname} />
      <button
        type="submit"
        title={`Theme: ${LABELS[current ?? "system"]}. Switch to ${LABELS[next].toLowerCase()}.`}
        className="rounded-md border border-line bg-surface px-3 py-2 text-sm text-muted hover:text-foreground sm:py-1"
      >
        Theme: {LABELS[current ?? "system"]}
      </button>
    </form>
  );
};
