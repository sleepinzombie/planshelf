/**
 * @file `GET /api/search?q=<words>`: the search the command palette runs as someone types. It is the
 * search page's search, so a file matches when it holds every word, and the answer is shortened to
 * what the palette shows.
 *
 * The request gate refuses anyone without a session with a 401 before this runs, and the files are
 * read with the user's own token, so GitHub checks their access. The query is cut and split by the
 * search itself and is only ever matched as plain text. Nothing is stored by a browser or a cache.
 */

import { isGitHubError } from "@/lib/github/reader/errors";
import { STATUS_FOR } from "@/lib/github/http-status";
import { loadRepository } from "@/lib/catalog/load";
import { toPaletteResponse } from "@/components/shell/command-palette/palette";
import { MAX_QUERY_LENGTH, parseQuery, searchEntries } from "@/lib/catalog/search";

export const dynamic = "force-dynamic";

const HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};

/**
 * Answers with JSON that is never stored.
 * @param body - What to send.
 * @param status - HTTP status.
 * @returns The response.
 */
const json = (body: unknown, status = 200): Response =>
  Response.json(body, { status, headers: HEADERS });

/**
 * Searches the plans and docs.
 * @param request - The incoming request, which holds the query as `q`.
 * @returns The best matches, or an error with a status that says whose problem it is.
 */
export const GET = async (request: Request): Promise<Response> => {
  const terms = parseQuery(
    (new URL(request.url).searchParams.get("q") ?? "").slice(0, MAX_QUERY_LENGTH),
  );
  if (terms.length === 0) {
    return json({ results: [], total: 0 });
  }
  const result = await loadRepository();
  if (result.status === "error") {
    return json({ error: "The repository could not be read." }, STATUS_FOR[result.kind]);
  }
  try {
    return json(
      toPaletteResponse(await searchEntries(result.snapshot, result.catalog.entries, terms)),
    );
  } catch (error) {
    if (isGitHubError(error)) {
      return json({ error: "The repository could not be read." }, STATUS_FOR[error.kind]);
    }
    throw error;
  }
};
