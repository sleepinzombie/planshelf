/**
 * @file The dashboard: every project with its entries counted by status, and what needs
 * attention. It is the page people land on after signing in.
 */

import { Dashboard } from "@/features/dashboard/dashboard";
import { RepositoryError } from "@/components/ui/repository-error";
import { loadRepository } from "@/lib/catalog/load";

/**
 * Renders the dashboard, or says why the repository could not be read.
 * @returns The page's content.
 */
const Home = async () => {
  const result = await loadRepository();
  return result.status === "ok" ? (
    <Dashboard catalog={result.catalog} />
  ) : (
    <RepositoryError kind={result.kind} />
  );
};

export default Home;
