/**
 * @file What is inside the account menu: who is signed in, the colour scheme choices, links to
 * Settings and the changelog, which says the app's version, and Sign out. The scheme choices and
 * Sign out are plain form posts, so they work without a script.
 */

import { Check, LogOut, ScrollText, Settings } from "lucide-react";
import Link from "next/link";
import type { ReactElement } from "react";

import { Icon } from "@/components/ui/icon";
import { CHANGELOG_HREF } from "@/lib/navigation/hrefs";
import type { ThemeChoice } from "@/lib/preferences/theme";

import { THEME_CHOICES, ThemeChoiceForm } from "./theme-choice-form";

const ITEM =
  "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-raised";

/**
 * Renders the menu's contents.
 * @param props - The component's props.
 * @param props.login - The signed-in user's GitHub login.
 * @param props.current - The colour scheme that is in use.
 * @param props.version - The app's version, shown beside the link to the changelog.
 * @param props.onLeave - Called when a choice or a link is used, so the menu can close.
 * @returns The contents.
 * @example
 * <AccountItems login="example-user" current="dark" version="1.2.3" onLeave={() => undefined} />
 */
export const AccountItems = ({
  login,
  current,
  version,
  onLeave,
}: {
  login: string;
  current: ThemeChoice;
  version?: string;
  onLeave: () => void;
}): ReactElement => (
  <>
    <p className="truncate px-2.5 pt-1.5 pb-1 font-medium">{login}</p>
    <p className="px-2.5 pb-1 text-xs tracking-wider text-muted uppercase">Theme</p>
    <div role="group" aria-label="Theme" className="flex flex-col">
      {THEME_CHOICES.map(({ choice, label, icon }) => (
        <ThemeChoiceForm key={choice} choice={choice} onChosen={onLeave}>
          <button
            type="submit"
            aria-current={choice === current ? "true" : undefined}
            className={`${ITEM} aria-[current=true]:font-medium aria-[current=true]:text-accent`}
          >
            <Icon icon={icon} />
            {label}
            {choice === current && <Icon icon={Check} className="ml-auto" />}
          </button>
        </ThemeChoiceForm>
      ))}
    </div>
    <hr className="my-1.5 border-line" />
    <Link href="/settings" className={`${ITEM} text-muted hover:text-foreground`} onClick={onLeave}>
      <Icon icon={Settings} />
      Settings
    </Link>
    <Link
      href={CHANGELOG_HREF}
      className={`${ITEM} text-muted hover:text-foreground`}
      onClick={onLeave}
    >
      <Icon icon={ScrollText} />
      Changelog
      {version && <span className="ml-auto text-xs">v{version}</span>}
    </Link>
    <form method="post" action="/auth/logout">
      <button type="submit" className={`${ITEM} text-muted hover:text-foreground`}>
        <Icon icon={LogOut} />
        Sign out
      </button>
    </form>
  </>
);
