/**
 * @file The sidebar: the name, search, the pages, the projects with their counts, and the account.
 * The project list and the number of problems read the repository, so they stream in and the rest of
 * the sidebar, and the page, do not wait for them. If the repository cannot be read they are left
 * out, because the page itself already says so.
 */

import { BookOpen, LayoutDashboard, ListChecks, Plus, TriangleAlert } from "lucide-react";
import { Suspense, type ReactElement, type ReactNode } from "react";

import { AccountMenu } from "@/components/shell/account-menu";
import { Icon } from "@/components/ui/icon";
import { Mark } from "@/components/ui/mark";
import { projectColour } from "@/components/ui/project-colours";
import { NavLink } from "./nav-link";
import { SearchLauncher } from "@/components/shell/search-launcher";
import { Skeleton } from "@/components/ui/skeleton";
import { attentionItems } from "@/lib/catalog/attention";
import { listHref, CONVENTIONS_HREF } from "@/lib/navigation/hrefs";
import { loadRepository } from "@/lib/catalog/load";
import { summarise, type ProjectSummary } from "@/lib/catalog/summary";
import type { ForcedTheme } from "@/lib/preferences/theme";

/**
 * The projects, one link each, with how many entries they have.
 * @param props - The component's props.
 * @param props.projects - The projects to list, from the catalog.
 * @returns The list.
 * @example
 * <ProjectLinks projects={summarise(catalog.entries)} />
 */
export const ProjectLinks = ({
  projects,
}: {
  projects: readonly ProjectSummary[];
}): ReactElement => (
  <ul className="flex flex-col gap-0.5">
    {projects.map(({ project, total }, index) => (
      <li key={project}>
        <NavLink
          href={listHref({ project })}
          match={{ kind: "project", project }}
          count={total}
          label={project}
          icon={
            <>
              <span
                aria-hidden="true"
                className={`size-2.5 shrink-0 rounded-full ${projectColour(index)} lg:group-data-[collapsed=true]/side:hidden`}
              />
              <span
                aria-hidden="true"
                className="relative hidden size-7 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-surface text-xs font-semibold text-foreground uppercase lg:group-data-[collapsed=true]/side:flex"
              >
                {[...project][0]}
                <span className={`absolute inset-x-0 bottom-0 h-0.75 ${projectColour(index)}`} />
              </span>
            </>
          }
        >
          {project}
        </NavLink>
      </li>
    ))}
  </ul>
);

/**
 * The projects, read from the repository.
 * @returns The list, or nothing when the repository could not be read.
 */
const ProjectList = async (): Promise<ReactElement | null> => {
  const result = await loadRepository();
  if (result.status !== "ok") {
    return null;
  }
  const projects = summarise(result.catalog.entries);
  return projects.length === 0 ? null : <ProjectLinks projects={projects} />;
};

/**
 * What shows in place of the project list while the repository is read.
 * @returns Grey bars of about the size of the links.
 */
const ProjectsPlaceholder = (): ReactElement => (
  <div role="status" aria-label="Reading the projects" className="flex flex-col gap-2 px-2.5">
    {[0, 1, 2].map((bar) => (
      <Skeleton key={bar} className="h-5" />
    ))}
  </div>
);

/**
 * How many things need attention, read from the repository. A screen reader hears what is counted.
 * @returns The number, or nothing when everything is in order or the repository could not be read.
 */
export const ProblemCount = async (): Promise<ReactElement | null> => {
  const result = await loadRepository();
  const count = result.status === "ok" ? attentionItems(result.catalog).length : 0;
  return count === 0 ? null : (
    <span className="block min-w-4.5 rounded-full bg-warn px-1.5 text-center text-[11px] leading-4.5 font-bold text-surface">
      <span className="sr-only">, needing attention: </span>
      {count}
    </span>
  );
};

/** The pages the sidebar links to, in its order. */
const PAGES = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/entries", label: "List", icon: ListChecks },
  { href: "/new", label: "New", icon: Plus },
  { href: CONVENTIONS_HREF, label: "Conventions", icon: BookOpen },
  { href: "/drift", label: "Drift", icon: TriangleAlert },
] as const;

/**
 * Renders the sidebar's content. It is placed by the app frame, which is also what turns it into
 * a drawer on a phone.
 * @param props - The component's props.
 * @param props.login - The signed-in user's GitHub login.
 * @param props.avatarUrl - The address of the user's profile picture, when there is one.
 * @param props.theme - The colour scheme in force, or undefined when following the system.
 * @param props.toggle - The button that collapses the sidebar, which sits beside the name.
 * @param props.version - The app's version, shown in the account menu.
 * @returns The content.
 * @example
 * <Sidebar login="example-user" theme="dark" version="1.2.3" />
 */
export const Sidebar = ({
  login,
  avatarUrl,
  theme,
  toggle,
  version,
}: {
  version?: string;
  login: string;
  avatarUrl?: string;
  theme?: ForcedTheme;
  toggle?: ReactNode;
}): ReactElement => (
  <div className="flex min-h-full flex-col gap-5 text-sm">
    <div className="flex items-center gap-2.5 px-2 lg:group-data-[collapsed=true]/side:flex-col lg:group-data-[collapsed=true]/side:px-0">
      <Mark />
      <span className="text-base font-semibold tracking-tight lg:group-data-[collapsed=true]/side:sr-only">
        Planshelf
      </span>
      {toggle}
    </div>
    <SearchLauncher />
    <nav aria-label="Main">
      <ul className="flex flex-col gap-0.5">
        {PAGES.map(({ href, label, icon }) => (
          <li key={href}>
            <NavLink
              href={href}
              match={href === "/entries" ? { kind: "list" } : { kind: "path", path: href }}
              icon={<Icon icon={icon} />}
              label={label}
              keepCount={href === "/drift"}
              count={
                href === "/drift" ? (
                  <Suspense>
                    <ProblemCount />
                  </Suspense>
                ) : undefined
              }
            >
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
    <nav
      aria-label="Projects"
      className="lg:group-data-[collapsed=true]/side:border-t lg:group-data-[collapsed=true]/side:border-line lg:group-data-[collapsed=true]/side:pt-4"
    >
      <h2 className="px-3 pb-1.5 font-mono text-[11px] tracking-wide text-muted uppercase lg:group-data-[collapsed=true]/side:sr-only">
        Projects
      </h2>
      <Suspense fallback={<ProjectsPlaceholder />}>
        <ProjectList />
      </Suspense>
    </nav>
    <div className="mt-auto">
      <AccountMenu login={login} avatarUrl={avatarUrl} theme={theme} version={version} />
    </div>
  </div>
);
