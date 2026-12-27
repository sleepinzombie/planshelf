/**
 * @file The Changelog page: what changed in each version of the app. It reads nothing from the
 * repository, only the files the build was made from, but still checks the session itself like
 * every page.
 */

import { ChangelogView } from "@/features/changelog/changelog-view";
import { requireUser } from "@/lib/auth/viewer";
import { appVersion, loadChangelog } from "@/lib/changelog/load";

/**
 * Renders the changelog.
 * @returns The page's content.
 */
const Changelog = async () => {
  await requireUser();
  return <ChangelogView releases={loadChangelog()} version={appVersion()} />;
};

export default Changelog;
