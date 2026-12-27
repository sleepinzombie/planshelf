/**
 * @file `GET /api/head`: the head commit of the repository, which an open page asks for to learn that
 * there is something newer than what it shows. It reads nothing else.
 *
 * The request gate refuses anyone without a session with a 401 before this runs, and GitHub is asked
 * with the user's own token, so GitHub checks their access. The request is conditional, so it uses no
 * rate limit while the branch has not moved. Nothing is stored by a browser or a cache.
 */

import { isGitHubError } from "@/lib/github/reader/errors";
import { STATUS_FOR } from "@/lib/github/http-status";
import { readHeadSha } from "@/lib/github/repository";

export const dynamic = "force-dynamic";

const HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};

/**
 * Answers with the head commit's SHA.
 * @returns The SHA, or an error with a status that says whose problem it is.
 */
export const GET = async (): Promise<Response> => {
  try {
    return Response.json({ sha: await readHeadSha() }, { headers: HEADERS });
  } catch (error) {
    if (isGitHubError(error)) {
      return Response.json(
        { error: "The repository could not be read." },
        { status: STATUS_FOR[error.kind], headers: HEADERS },
      );
    }
    throw error;
  }
};
