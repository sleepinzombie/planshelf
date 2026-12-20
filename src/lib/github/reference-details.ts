/**
 * @file Asks GitHub for the title and live state of the pull requests and issues a document
 * mentions, with the signed-in user's own token, so GitHub itself decides what can be seen. It sends
 * one GraphQL request for all of them, with an aliased lookup for each, which returns partial
 * answers: a reference the token cannot see is simply missing. At most 50 references are asked about,
 * in the order given, and the request is given up on after three seconds. Nothing is cached, so the state is as old as the page view. A failed lookup is
 * logged in one line that holds no token and no repository name, and returns no details, so the
 * page falls back to what it shows without them.
 *
 * Everything in the answer is untrusted text. A title is cut to a fixed length and is only ever
 * meant to be shown as plain text.
 */

import "server-only";

import { API_BASE, USER_AGENT, logFailure } from "@/lib/github/api";
import { referenceKey, type Reference } from "@/lib/markdown/references";

/** What a pull request or an issue is like right now. */
export type ReferenceState = "open" | "draft" | "merged" | "closed" | "not-planned";

/** What GitHub says about one reference. */
export type ReferenceDetail = {
  /** The title, as plain text. */
  title: string;
  /** Whether it is open, a draft, merged, closed, or an issue closed as not planned. */
  state: ReferenceState;
};

/** How many references one lookup asks about. */
export const MAX_REFERENCES = 50;

/** How long the lookup may take, in milliseconds. It is decoration, so it gives up early. */
export const LOOKUP_TIMEOUT_MS = 3000;

/** The longest title that is kept. */
const MAX_TITLE_LENGTH = 300;

const GRAPHQL_URL = `${API_BASE}/graphql`;

/** What the request asks about one reference. */
const NODE_FIELDS =
  "__typename ... on PullRequest { title state isDraft merged } ... on Issue { title state stateReason }";

/** The part of GitHub's answer the lookup reads. */
type Answer = { data?: Record<string, { issueOrPullRequest?: unknown } | null> | null };

/**
 * Builds the query and its variables. Values go in as variables and never into the query's text,
 * so nothing in a repository name can change the query.
 * @param asked - The references to ask about.
 * @returns The query and its variables.
 */
const buildRequest = (
  asked: readonly Reference[],
): { query: string; variables: Record<string, string | number> } => {
  const variables: Record<string, string | number> = {};
  const parameters: string[] = [];
  const fields = asked.map(({ repo, number }, index) => {
    const [owner = "", name = ""] = repo.split("/");
    variables[`o${index}`] = owner;
    variables[`n${index}`] = name;
    variables[`i${index}`] = number;
    parameters.push(`$o${index}: String!`, `$n${index}: String!`, `$i${index}: Int!`);
    return `r${index}: repository(owner: $o${index}, name: $n${index}) { issueOrPullRequest(number: $i${index}) { ${NODE_FIELDS} } }`;
  });
  return { query: `query(${parameters.join(", ")}) { ${fields.join(" ")} }`, variables };
};

/**
 * Turns one node of GitHub's answer into what the page shows, or nothing when it is not usable.
 * @param node - The node, which may be null, as it is for something the token cannot see.
 * @returns The title and state, or null.
 */
const detailOf = (node: unknown): ReferenceDetail | null => {
  if (typeof node !== "object" || node === null) {
    return null;
  }
  const { __typename, title, state, isDraft, merged, stateReason } = node as Record<
    string,
    unknown
  >;
  if (typeof title !== "string" || title.trim() === "") {
    return null;
  }
  const text = title.slice(0, MAX_TITLE_LENGTH);
  if (__typename === "PullRequest") {
    if (merged === true) {
      return { title: text, state: "merged" };
    }
    if (state === "OPEN") {
      return { title: text, state: isDraft === true ? "draft" : "open" };
    }
    return state === "CLOSED" ? { title: text, state: "closed" } : null;
  }
  if (__typename === "Issue") {
    if (state === "OPEN") {
      return { title: text, state: "open" };
    }
    if (state === "CLOSED") {
      return { title: text, state: stateReason === "NOT_PLANNED" ? "not-planned" : "closed" };
    }
  }
  return null;
};

/**
 * Picks the references to ask about: each one once, up to the cap, in the order given so the same
 * ones are asked about on every view of a page.
 * @param references - The references a document mentions.
 * @returns The references to ask about.
 */
const pickReferences = (references: readonly Reference[]): Reference[] => {
  const seen = new Set<string>();
  return references
    .filter((reference) => {
      const key = referenceKey(reference).toLowerCase();
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    })
    .slice(0, MAX_REFERENCES);
};

/**
 * Asks GitHub for the title and state of some pull requests and issues.
 * @param references - The references a document mentions.
 * @param token - The signed-in user's access token. It is sent to GitHub and nowhere else.
 * @param fetchImpl - The `fetch` to use.
 * @returns What it could read, by `owner/name#number`. A reference the token cannot see and one past
 * the cap are missing. When the whole lookup fails
 * there is nothing in it.
 * @example
 * const details = await fetchReferenceDetails(refs, token);
 * details.get("example-owner/example-repo#12"); // { title: "Add retries", state: "merged" }
 */
export const fetchReferenceDetails = async (
  references: readonly Reference[],
  token: string,
  fetchImpl: typeof fetch = fetch,
): Promise<Map<string, ReferenceDetail>> => {
  const details = new Map<string, ReferenceDetail>();
  const asked = pickReferences(references);
  if (asked.length === 0) {
    return details;
  }
  try {
    const response = await fetchImpl(GRAPHQL_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "User-Agent": USER_AGENT,
      },
      body: JSON.stringify(buildRequest(asked)),
      cache: "no-store",
      signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS),
    });
    if (!response.ok) {
      logFailure("Lookup", "asking GitHub for details", response.status);
      return details;
    }
    const answer = (await response.json()) as Answer;
    if (typeof answer.data !== "object" || answer.data === null) {
      logFailure("Lookup", "reading GitHub's answer");
      return details;
    }
    asked.forEach((reference, index) => {
      const detail = detailOf(answer.data?.[`r${index}`]?.issueOrPullRequest);
      if (detail) {
        details.set(referenceKey(reference), detail);
      }
    });
  } catch (error) {
    // Only the kind of failure is logged, never the error itself, which may hold the address asked for.
    const kind =
      error instanceof DOMException && error.name === "TimeoutError"
        ? "timeout"
        : error instanceof SyntaxError
          ? "invalid"
          : "network";
    logFailure("Lookup", "asking GitHub for details", kind);
    details.clear();
  }
  return details;
};
