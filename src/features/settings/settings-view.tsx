/**
 * @file The Settings page's content: a header and a card for each group of preferences. Later
 * preferences are added as further cards.
 */

import type { ReactElement } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { CARD } from "@/components/ui/styles";
import type { ForcedTheme } from "@/lib/preferences/theme";

import { LookupSetting } from "./lookup-setting";
import { ThemeSetting } from "./theme-setting";

/**
 * Renders the page's content.
 * @param props - The component's props.
 * @param props.theme - The colour scheme the server read from the cookie.
 * @param props.lookup - The pull request and issue lookup setting, or null when this deployment does
 * not allow lookups, so there is nothing to choose.
 * @returns The header and the settings.
 * @example
 * <SettingsView theme={undefined} lookup={null} />
 */
export const SettingsView = ({
  theme,
  lookup,
}: {
  theme: ForcedTheme | undefined;
  lookup: { on: boolean } | null;
}): ReactElement => (
  <div className="flex flex-col gap-6">
    <PageHeader title="Settings">
      Preferences for this browser. They are stored in cookies.
    </PageHeader>
    <section aria-labelledby="appearance" className={`${CARD} flex flex-col gap-3`}>
      <div>
        <h2 id="appearance" className="text-lg font-semibold">
          Appearance
        </h2>
        <p className="text-sm text-muted">
          Colour scheme. System follows your device&apos;s light or dark setting.
        </p>
      </div>
      <ThemeSetting theme={theme} />
    </section>
    {lookup && <LookupSetting on={lookup.on} />}
  </div>
);
