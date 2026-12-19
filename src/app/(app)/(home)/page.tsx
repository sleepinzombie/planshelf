/**
 * @file The dashboard: every project with its entries counted by status, and what needs
 * attention. It is the page people land on after signing in.
 */

import { Dashboard } from "@/features/dashboard/dashboard";
import { loadActivity } from "@/features/dashboard/load-activity";
import { RepositoryError } from "@/components/ui/repository-error";
import { loadRepository } from "@/lib/catalog/load";

/**
 * Renders the dashboard, or says why the repository could not be read.
 * @returns The page's content.
 */
const Home = async () => {
  const result = await loadRepository();
  if (result.status === "error") {
    return <RepositoryError kind={result.kind} />;
  }
  return (
    <Dashboard
      catalog={result.catalog}
      activity={await loadActivity(result.catalog, result.snapshot)}
    />
  );
};

export default Home;
