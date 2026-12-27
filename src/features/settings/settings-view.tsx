/**
 * @file The Settings page's content: a header and a card for each preference, grouped under how the
 * app looks (Appearance) and what it asks GitHub for (Content), then what app this is (About).
 */

import type { ReactElement, ReactNode } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { CARD } from "@/components/ui/styles";
import { TextLink } from "@/components/ui/text-link";
import { CHANGELOG_HREF } from "@/lib/navigation/hrefs";
import type { ForcedTheme } from "@/lib/preferences/theme";
import { DEFAULT_WATCH_EVERY, type WatchMode } from "@/lib/preferences/watch";

import { LookupSetting } from "./lookup-setting";
import { ThemeSetting } from "./theme-setting";
import { WatchSetting } from "./watch-setting";

/**
 * A heading with the cards that belong under it.
 * @param props - The component's props.
 * @param props.title - What the group is called.
 * @param props.children - Its cards.
 * @returns The group.
 */
const Group = ({ title, children }: { title: string; children: ReactNode }): ReactElement => (
  <div className="flex flex-col gap-3">
    <h2 className="text-xs font-medium tracking-wider text-muted uppercase">{title}</h2>
    {children}
  </div>
);

/**
 * Renders the page's content.
 * @param props - The component's props.
 * @param props.theme - The colour scheme the server read from the cookie.
 * @param props.lookupOn - Whether the viewer turned on the lookup of pull request and issue details.
 * @param props.watchMode - What happens when a new commit reaches the repository.
 * @param props.watchEvery - How often to check for one, in seconds.
 * @param props.version - The app's version.
 * @returns The header and the settings.
 * @example
 * <SettingsView theme={undefined} lookupOn={false} watchMode="off" version="1.2.3" />
 */
export const SettingsView = ({
  theme,
  lookupOn,
  watchMode,
  watchEvery = DEFAULT_WATCH_EVERY,
  version,
}: {
  version?: string;
  theme: ForcedTheme | undefined;
  lookupOn: boolean;
  watchMode: WatchMode;
  watchEvery?: number;
}): ReactElement => (
  <div className="flex flex-col gap-6">
    <PageHeader title="Settings">
      Preferences for this browser. They are stored in cookies.
    </PageHeader>
    <Group title="Appearance">
      <section aria-labelledby="scheme" className={`${CARD} flex flex-col gap-3`}>
        <div>
          <h3 id="scheme" className="text-base font-semibold">
            Colour scheme
          </h3>
          <p className="text-sm text-muted">
            System follows your device&apos;s light or dark setting.
          </p>
        </div>
        <ThemeSetting theme={theme} />
      </section>
    </Group>
    <Group title="Content">
      <LookupSetting on={lookupOn} />
      <WatchSetting mode={watchMode} every={watchEvery} />
    </Group>
    <Group title="About">
      <section aria-labelledby="about" className={`${CARD} flex flex-col gap-1`}>
        <h3 id="about" className="text-base font-semibold">
          {version ? `Planshelf ${version}` : "Planshelf"}
        </h3>
        <p className="text-sm text-muted">
          <TextLink href={CHANGELOG_HREF}>See what changed in each version</TextLink>
        </p>
      </section>
    </Group>
  </div>
);
