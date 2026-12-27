/**
 * @file The Changelog page's content: a card for each release, newest first, with its changes by
 * kind and the running version marked.
 */

import type { ReactElement } from "react";

import { renderMarkdown } from "@/components/markdown/markdown";
import { PageHeader } from "@/components/ui/page-header";
import { CARD } from "@/components/ui/styles";
import type { Release } from "@/lib/changelog/changelog";
import { formatDate } from "@/lib/format/date";
import { releaseUrl } from "@/lib/navigation/hrefs";

/**
 * Renders one release.
 * @param props - The component's props.
 * @param props.release - The release.
 * @param props.current - Whether it is the version that is running.
 * @returns The card.
 */
const ReleaseCard = ({
  release: { version, date, groups },
  current,
}: {
  release: Release;
  current: boolean;
}): ReactElement => {
  const id = version === null ? "unreleased" : `v${version}`;
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`${CARD} flex scroll-mt-16 flex-col gap-4 ${current ? "border-accent/60" : ""}`}
    >
      <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 id={`${id}-title`} className="text-base font-semibold">
          <a href={`#${id}`} className="hover:text-accent">
            {version === null ? "Unreleased" : id}
          </a>
        </h2>
        {current && (
          <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent">
            Current
          </span>
        )}
        {date === null ? (
          <span className="text-sm text-muted">Coming in the next release</span>
        ) : (
          <time dateTime={date} className="text-sm text-muted">
            {formatDate(date)}
          </time>
        )}
        {version !== null && (
          <a
            href={releaseUrl(version)}
            className="ml-auto inline-block py-1.5 text-sm text-muted hover:text-accent sm:py-0"
          >
            Release on GitHub
          </a>
        )}
      </header>
      {groups.map(({ title, body }) => (
        <div key={title} className="flex flex-col gap-1">
          <h3 className="text-xs font-medium tracking-wider text-muted uppercase">{title}</h3>
          {renderMarkdown(body).content}
        </div>
      ))}
    </section>
  );
};

/**
 * Renders the page's content.
 * @param props - The component's props.
 * @param props.releases - The releases, newest first.
 * @param props.version - The version that is running.
 * @returns The header and the releases.
 * @example
 * <ChangelogView releases={loadChangelog()} version={appVersion()} />
 */
export const ChangelogView = ({
  releases,
  version,
}: {
  releases: readonly Release[];
  version: string;
}): ReactElement => (
  <div className="flex flex-col gap-6">
    <PageHeader title="Changelog">
      What changed in Planshelf. You are using version {version}.
    </PageHeader>
    {releases.map((release) => (
      <ReleaseCard
        key={release.version ?? "unreleased"}
        release={release}
        current={release.version === version}
      />
    ))}
  </div>
);
