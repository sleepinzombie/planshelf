/**
 * @file The Settings page: the viewer's preferences. It reads nothing from the repository, only the
 * viewer's cookies, but still checks the session itself
 * like every page.
 */

import { cookies } from "next/headers";

import { SettingsView } from "@/features/settings/settings-view";
import { requireUser } from "@/lib/auth/viewer";
import { LOOKUP_COOKIE, isLookupOn } from "@/lib/preferences/lookup";
import { THEME_COOKIE, forcedTheme } from "@/lib/preferences/theme";

/**
 * Renders the settings.
 * @returns The page's content.
 */
const Settings = async () => {
  await requireUser();
  const jar = await cookies();
  return (
    <SettingsView
      theme={forcedTheme(jar.get(THEME_COOKIE)?.value)}
      lookupOn={isLookupOn(jar.get(LOOKUP_COOKIE)?.value)}
    />
  );
};

export default Settings;
