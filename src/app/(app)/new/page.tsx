/**
 * @file The page that makes a new plan or doc. It reads the repository only to know which projects
 * exist and which entries a new one could replace, and checks the session itself like every page.
 */

import { RepositoryError } from "@/components/ui/repository-error";
import { loadNewPage } from "@/features/editor/load-new";
import { NewView } from "@/features/editor/new-view";

/**
 * Renders the page.
 * @returns The page's content.
 */
const New = async () => {
  const result = await loadNewPage();
  if (result.status === "error") {
    return <RepositoryError kind={result.kind} />;
  }
  return (
    <NewView
      sha={result.sha}
      projects={result.projects}
      choices={result.choices}
      today={result.today}
      canSave={result.canSave}
    />
  );
};

export default New;
