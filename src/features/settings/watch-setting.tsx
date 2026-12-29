/**
 * @file The setting for what happens when a new commit reaches the repository while the app is open,
 * and how often to check for one. It says when GitHub is asked, because anything but the first choice
 * makes requests while nobody is pressing anything.
 */

import type { ReactElement } from "react";

import { CARD } from "@/components/ui/styles";
import { WATCH_CHOICES, WATCH_INTERVALS, type WatchMode } from "@/lib/preferences/watch";

import { ChoiceRow } from "./choice-row";
import { setWatch, setWatchEvery } from "./watch-action";
import { WatchGuide } from "./watch-guide";

/**
 * Renders the card with the choices. The interval is only offered when something is checked.
 * @param props - The component's props.
 * @param props.mode - The choice in force.
 * @param props.every - How often to check, in seconds.
 * @returns The card.
 * @example
 * <WatchSetting mode="off" every={30} />
 */
export const WatchSetting = ({ mode, every }: { mode: WatchMode; every: number }): ReactElement => (
  <section aria-labelledby="watch" className={`${CARD} flex flex-col gap-3`}>
    <div>
      <h3 id="watch" className="text-base font-semibold">
        When the repository changes
      </h3>
      <p className="text-sm text-muted">
        With a dot or automatic updates, Planshelf checks for a new commit while its tab is visible,
        and when you return to it. It never checks on the Edit and New pages.
      </p>
    </div>
    <ChoiceRow
      label="When the repository changes"
      name="watch"
      choices={WATCH_CHOICES.map(({ mode: value, label }) => ({ value, label }))}
      value={mode}
      action={setWatch}
    />
    {mode !== "off" && (
      <div className="flex flex-col gap-2">
        <p className="text-sm text-muted">Check every</p>
        <ChoiceRow
          label="Check every"
          name="every"
          choices={WATCH_INTERVALS.map(({ seconds, label }) => ({ value: String(seconds), label }))}
          value={String(every)}
          action={setWatchEvery}
        />
      </div>
    )}
    <WatchGuide />
  </section>
);
