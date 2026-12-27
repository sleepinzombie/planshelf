/**
 * @file A guide to what each check interval costs, folded away under the choices. The figures are
 * worked out from the intervals offered, so they cannot drift from them. They are upper estimates
 * for the free plan of the host the app is written for, with one tab visible for thirty days.
 */

import type { ReactElement } from "react";

import { WATCH_INTERVALS } from "@/lib/preferences/watch";

/** The function calls Vercel's Hobby plan includes each month. */
const FREE_CALLS = 1_000_000;

/** A check is counted twice, as the sign-in gate runs before the route and may be billed apart. */
const CALLS_PER_CHECK = 2;

const DAYS = 30;

/**
 * Says what share of the free calls a month of checking takes.
 * @param seconds - How long between two checks.
 * @param hoursADay - How long the tab is visible each day.
 * @returns The share, such as "17%".
 */
const share = (seconds: number, hoursADay: number): string => {
  const checks = (DAYS * hoursADay * 3600) / seconds;
  const percent = (checks * CALLS_PER_CHECK * 100) / FREE_CALLS;
  return percent < 1 ? "under 1%" : `${Math.round(percent)}%`;
};

/**
 * Renders the guide.
 * @returns A closed section with a table.
 * @example
 * <WatchGuide />
 */
export const WatchGuide = (): ReactElement => (
  <details className="text-sm">
    <summary className="cursor-pointer font-medium">What does checking cost?</summary>
    <div className="mt-3 flex flex-col gap-3">
      <div className="overflow-x-auto">
        <table className="w-full max-w-xl text-left">
          <thead className="text-muted">
            <tr className="border-b border-line">
              <th scope="col" className="py-2 pr-4 font-medium">
                Check every
              </th>
              <th scope="col" className="py-2 pr-4 font-medium">
                Checks an hour
              </th>
              <th scope="col" className="py-2 pr-4 font-medium">
                Visible 8 hours a day
              </th>
              <th scope="col" className="py-2 font-medium">
                Visible all day
              </th>
            </tr>
          </thead>
          <tbody>
            {WATCH_INTERVALS.map(({ seconds, label }) => (
              <tr key={seconds} className="border-b border-line last:border-0">
                <th scope="row" className="py-2 pr-4 font-normal">
                  {label}
                </th>
                <td className="py-2 pr-4">{3600 / seconds}</td>
                <td className="py-2 pr-4">{share(seconds, 8)}</td>
                <td className="py-2">{share(seconds, 24)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-muted">
        A rough guide, not a measurement: the share of the 1,000,000 function calls a month on
        Vercel&apos;s free Hobby plan that one visible tab uses at most. More tabs or devices add
        up. Asking GitHub uses none of its rate limit while nothing has changed.
      </p>
    </div>
  </details>
);
