/**
 * @file The drift page: every mismatch between the files' front matter and the index file, and
 * every file with a status nobody knows.
 */

import { DriftReport } from "@/components/drift-report";
import { RepositoryError } from "@/components/repository-error";
import { loadRepository } from "@/lib/plans/load";
import { driftReport } from "@/lib/plans/summary";

/**
 * Renders the problems, or says why the repository could not be read.
 * @returns The page's content.
 */
const Drift = async () => {
  const result = await loadRepository();
  return result.status === "ok" ? (
    <DriftReport {...driftReport(result.catalog)} />
  ) : (
    <RepositoryError kind={result.kind} />
  );
};

export default Drift;
