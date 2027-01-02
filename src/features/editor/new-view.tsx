/**
 * @file The New page's content: a header, a notice when saving is switched off, and the form.
 */

import type { ReactElement } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { CARD } from "@/components/ui/styles";

import type { ReplaceChoice } from "./load-new";
import { NewForm } from "./new-form";

/**
 * Renders the page.
 * @param props - The component's props.
 * @param props.sha - The commit the page was loaded at.
 * @param props.projects - The projects that exist.
 * @param props.choices - Every plan and doc, for the choice of what a new one replaces.
 * @param props.today - Today's date in the owner's time zone.
 * @param props.canSave - Whether saving is set up on this deployment.
 * @returns The page's content.
 * @example
 * <NewView sha={sha} projects={["alpha"]} choices={[]} today="2026-01-02" canSave />
 */
export const NewView = ({
  sha,
  projects,
  choices,
  today,
  canSave,
}: {
  sha: string;
  projects: readonly string[];
  choices: readonly ReplaceChoice[];
  today: string;
  canSave: boolean;
}): ReactElement => (
  <div className="flex flex-col gap-3.5">
    <PageHeader title="New plan or doc">
      Start from the sections below and fill in what you need. Saving makes one commit on the
      repository&apos;s main branch that holds the new file, its row in the index and, if it
      replaces an older one, that one&apos;s new status. The created and updated dates are set when
      you save.
    </PageHeader>
    {!canSave && (
      <p role="status" className={`${CARD} text-sm`}>
        Saving is switched off on this deployment, because the commit author or the time zone is not
        set. You can look around, but nothing can be saved.
      </p>
    )}
    <NewForm base={sha} projects={projects} choices={choices} today={today} canSave={canSave} />
  </div>
);
