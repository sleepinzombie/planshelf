/**
 * @file The sidebar: the name, search, the pages, the projects with their counts, and the account.
 * The project list reads the repository, so it streams in behind a placeholder and the rest of the
 * sidebar, and the page, do not wait for it. If the repository cannot be read the list is left
 * out, because the page itself already says so.
 */

import { BookOpen, LayoutDashboard, ListChecks, TriangleAlert } from "lucide-react";
import { Suspense, type ReactElement, type ReactNode } from "react";

import { Icon } from "@/components/icon";
import { NavLink } from "@/components/nav-link";
import { SearchLauncher } from "@/components/search-launcher";
import { Skeleton } from "@/components/skeleton";
import { ThemeToggle } from "@/components/theme-toggle";
import { Tooltip } from "@/components/tooltip";
import { listHref } from "@/lib/plans/filters";
import { loadRepository } from "@/lib/plans/load";
import { CONVENTIONS_HREF } from "@/lib/plans/routes";
import { summarise } from "@/lib/plans/summary";
import type { ForcedTheme } from "@/lib/theme";

/**
 * The projects, one link each, with how many entries they have.
 * @returns The list, or nothing when the repository could not be read.
 */
const ProjectList = async (): Promise<ReactElement | null> => {
  const result = await loadRepository();
  if (result.status !== "ok") {
    return null;
  }
  const projects = summarise(result.catalog.entries);
  if (projects.length === 0) {
    return null;
  }
  return (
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
 * @param props.theme - The colour scheme in force, or undefined when following the system.
 * @param props.toggle - The button that collapses the sidebar, which sits beside the name.
 * @returns The content.
 * @example
 * <Sidebar login="example-user" theme="dark" />
 */
export const Sidebar = ({
  login,
  theme,
  toggle,
}: {
  login: string;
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
    <Tooltip label={login}>
      <div
        role="img"
        aria-label={login}
        className="mt-auto hidden size-10 items-center justify-center self-center rounded-full bg-accent-soft font-semibold text-accent uppercase lg:group-data-[collapsed=true]/side:flex"
      >
        {[...login][0]}
      </div>
    </Tooltip>
    <div className="mt-auto flex flex-col gap-3 rounded-xl border border-line bg-surface p-3 lg:group-data-[collapsed=true]/side:hidden">
      <span className="min-w-0 truncate font-medium">{login}</span>
      <div className="flex flex-wrap gap-2">
        <ThemeToggle current={theme} />
        <form method="post" action="/auth/logout">
          <button
            type="submit"
            className="rounded-md border border-line px-3 py-2 text-sm text-muted hover:text-foreground sm:py-1"
          >
            Sign out
          </button>
        </form>
      </div>
    </div>
  </div>
);
