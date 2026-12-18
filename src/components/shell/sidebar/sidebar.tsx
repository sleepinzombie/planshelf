/**
 * @file The sidebar: the name, search, the pages, the projects with their counts, and the account.
 * The project list reads the repository, so it streams in behind a placeholder and the rest of the
 * sidebar, and the page, do not wait for it. If the repository cannot be read the list is left
 * out, because the page itself already says so.
 */

import { BookOpen, LayoutDashboard, ListChecks, TriangleAlert } from "lucide-react";
import { Suspense, type ReactElement, type ReactNode } from "react";

import { AccountMenu } from "@/components/shell/account-menu";
import { Icon } from "@/components/ui/icon";
import { NavLink } from "./nav-link";
import { SearchLauncher } from "@/components/shell/search-launcher";
import { Skeleton } from "@/components/ui/skeleton";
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
    {projects.map(({ project, total }) => (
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
                className="size-2 shrink-0 rounded-full bg-accent/60 lg:group-data-[collapsed=true]/side:hidden"
              />
              <span
                aria-hidden="true"
                className="hidden size-6 shrink-0 items-center justify-center rounded-md bg-accent-soft text-xs font-semibold text-accent uppercase lg:group-data-[collapsed=true]/side:flex"
              >
                {[...project][0]}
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
 * Renders the sidebar's content. It is placed by the app frame, which is also what turns it into
 * a drawer on a phone.
 * @param props - The component's props.
 * @param props.login - The signed-in user's GitHub login.
 * @param props.avatarUrl - The address of the user's profile picture, when there is one.
 * @param props.theme - The colour scheme in force, or undefined when following the system.
 * @param props.toggle - The button that collapses the sidebar, which sits beside the name.
 * @returns The content.
 * @example
 * <Sidebar login="example-user" theme="dark" />
 */
export const Sidebar = ({
  login,
  avatarUrl,
  theme,
  toggle,
}: {
  login: string;
  avatarUrl?: string;
  theme?: ForcedTheme;
  toggle?: ReactNode;
}): ReactElement => (
  <div className="flex min-h-full flex-col gap-5 text-sm">
    <div className="flex items-center gap-2.5 px-2 lg:group-data-[collapsed=true]/side:flex-col lg:group-data-[collapsed=true]/side:px-0">
      <span
        aria-hidden="true"
        className="size-6 rounded-lg bg-linear-to-br from-accent to-fuchsia-500"
      />
      <span className="text-base font-semibold tracking-tight lg:group-data-[collapsed=true]/side:sr-only">
        Planshelf
      </span>
      {toggle}
    </div>
    <SearchLauncher />
    <nav aria-label="Main">
      <ul className="flex flex-col gap-0.5">
        <li>
          <NavLink
            href="/"
            match={{ kind: "path", path: "/" }}
            icon={<Icon icon={LayoutDashboard} />}
            label="Dashboard"
          >
            Dashboard
          </NavLink>
        </li>
        <li>
          <NavLink
            href="/entries"
            match={{ kind: "list" }}
            icon={<Icon icon={ListChecks} />}
            label="List"
          >
            List
          </NavLink>
        </li>
        <li>
          <NavLink
            href={CONVENTIONS_HREF}
            match={{ kind: "path", path: CONVENTIONS_HREF }}
            icon={<Icon icon={BookOpen} />}
            label="Conventions"
          >
            Conventions
          </NavLink>
        </li>
        <li>
          <NavLink
            href="/drift"
            match={{ kind: "path", path: "/drift" }}
            icon={<Icon icon={TriangleAlert} />}
            label="Drift"
          >
            Drift
          </NavLink>
        </li>
      </ul>
    </nav>
    <nav aria-label="Projects">
      <h2 className="px-2.5 pb-1.5 text-xs font-medium tracking-wider text-muted uppercase lg:group-data-[collapsed=true]/side:sr-only">
        Projects
      </h2>
      <Suspense fallback={<ProjectsPlaceholder />}>
        <ProjectList />
      </Suspense>
    </nav>
    <div className="mt-auto">
      <AccountMenu login={login} avatarUrl={avatarUrl} theme={theme} />
    </div>
  </div>
);
