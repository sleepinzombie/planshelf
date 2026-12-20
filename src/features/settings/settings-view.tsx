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
 * @param props.lookupOn - Whether the viewer turned on the lookup of pull request and issue details.
 * @returns The header and the settings.
 * @example
 * <SettingsView theme={undefined} lookupOn={false} />
 */
export const SettingsView = ({
  theme,
  lookupOn,
}: {
  theme: ForcedTheme | undefined;
  lookupOn: boolean;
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
    <LookupSetting on={lookupOn} />
  </div>
);
