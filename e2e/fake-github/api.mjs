/**
 * @file The answers of the parts of GitHub the app calls: the token exchange, the signed-in user, the
 * repository reads and the calls that make a commit. Anything else is refused, so a test never gets a
 * made-up success for a call nobody thought about.
 */

import { addCommit, addTree, load, save } from "./repository.mjs";

/** The token the fake sign-in gives out. Every API call has to carry it. */
export const TOKEN = "ghu_madeUpEndToEndToken";

/** Who the fake sign-in says is signed in. */
export const USER = { id: 1001, login: "example-user" };

const SESSION_SECONDS = 8 * 60 * 60;
const REPOSITORY = "/repos/example-owner/example-plans";

/**
 * Answers with JSON.
 * @param {unknown} body - The body.
 * @param {number} [status] - The status.
 * @returns {Response} The response.
 */
const json = (body, status = 200) => Response.json(body, { status });

/**
 * Answers the exchange of a sign-in code, or of a refresh token, for tokens.
 * @returns {Response} New tokens.
 */
export const tokenResponse = () =>
  json({
    access_token: TOKEN,
    expires_in: SESSION_SECONDS,
    refresh_token: "ghr_madeUpEndToEndRefreshToken",
    refresh_token_expires_in: SESSION_SECONDS * 2,
    token_type: "bearer",
  });

/**
 * Lists the commits that changed a file, newest first.
 * @param {import("./repository.mjs").State} state - The repository.
 * @param {string} from - The commit to start at.
 * @param {string} filePath - The file.
 * @returns {unknown[]} The commits, in GitHub's shape.
 */
const historyOf = (state, from, filePath) => {
  const found = [];
  for (let sha = from; sha; sha = state.commits[sha].parents[0]) {
    const commit = state.commits[sha];
    const parent = state.commits[commit.parents[0]];
    const now = state.trees[commit.tree][filePath];
    if (now !== (parent ? state.trees[parent.tree][filePath] : undefined)) {
      found.push({ sha, commit: { message: commit.message, author: commit.author } });
    }
  }
  return found;
};

/**
 * Lists a tree the way GitHub does.
 * @param {import("./repository.mjs").State} state - The repository.
 * @param {Record<string, string>} tree - Blob SHA by path.
 * @returns {Response} The listing.
 */
const treeResponse = (state, tree) =>
  json({
    truncated: false,
    tree: Object.entries(tree).map(([filePath, blob]) => ({
      path: filePath,
      mode: "100644",
      type: "blob",
      sha: blob,
      size: Buffer.byteLength(state.blobs[blob]),
    })),
  });

/**
 * Answers a read of one git object: a commit, a tree or a blob.
 * @param {import("./repository.mjs").State} state - The repository.
 * @param {string} route - The path below the repository, such as `git/trees/abc`.
 * @returns {Response | null} The answer, or null when this is not one.
 */
const readObject = (state, route) => {
  const [, kind, sha] = /^git\/(commits|trees|blobs)\/([0-9a-f]{40})$/.exec(route) ?? [];
  if (kind === "commits" && state.commits[sha]) {
    return json({ sha, tree: { sha: state.commits[sha].tree } });
  }
  const tree = kind === "trees" && state.trees[state.commits[sha]?.tree ?? sha];
  if (tree) {
    return treeResponse(state, tree);
  }
  return kind === "blobs" && sha in state.blobs ? new Response(state.blobs[sha]) : null;
};

/**
 * Answers a read of the branch, of the history or of a file at a commit.
 * @param {import("./repository.mjs").State} state - The repository.
 * @param {string} route - The path below the repository.
 * @param {URLSearchParams} query - The query.
 * @param {Headers} headers - The request's headers.
 * @returns {Response | null} The answer, or null when this is not a read it knows.
 */
const read = (state, route, query, headers) => {
  if (route === "") {
    return json({ default_branch: "main" });
  }
  if (route === "commits/HEAD") {
    const etag = `"${state.head}"`;
    return headers.get("if-none-match") === etag
      ? new Response(null, { status: 304, headers: { etag } })
      : new Response(state.head, { headers: { etag } });
  }
  if (route === "commits") {
    return json(historyOf(state, query.get("sha") ?? state.head, query.get("path") ?? ""));
  }
  if (route === "git/ref/heads/main") {
    return json({ object: { sha: state.head } });
  }
  if (route.startsWith("contents/")) {
    const filePath = route.slice("contents/".length).split("/").map(decodeURIComponent).join("/");
    const commit = state.commits[query.get("ref") ?? state.head];
    const blob = commit && state.trees[commit.tree][filePath];
    return blob ? new Response(state.blobs[blob]) : json({ message: "Not Found" }, 404);
  }
  return readObject(state, route);
};

/**
 * @typedef {object} WriteBody
 * @property {string} base_tree - For a tree: the tree it starts from.
 * @property {{ path: string, content: string }[]} tree - For a tree, the files that change. For a
 * commit, the tree's SHA instead.
 * @property {string[]} parents - For a commit: its parents.
 * @property {string} message - For a commit: its message.
 * @property {import("./repository.mjs").Commit["author"]} author - For a commit: who made it.
 * @property {string} sha - For the branch: the commit to move it to.
 */

/**
 * Answers the calls that make a commit and move the branch to it.
 * @param {import("./repository.mjs").State} state - The repository.
 * @param {string} route - The path below the repository.
 * @param {string} method - The method.
 * @param {WriteBody} body - The parsed request body.
 * @returns {Response | null} The answer, or null when this is not a write it knows.
 */
const write = (state, route, method, body) => {
  if (method === "POST" && route === "git/trees") {
    const sha = addTree(state, body.base_tree, body.tree);
    save(state);
    return json({ sha }, 201);
  }
  if (method === "POST" && route === "git/commits") {
    const { tree, parents, message, author } = body;
    const sha = addCommit(state, { tree, parents, message, author });
    save(state);
    return json({ sha }, 201);
  }
  if (method === "PATCH" && route === "git/refs/heads/main") {
    // As GitHub does without `force`, a commit that does not follow the head is refused.
    if (state.commits[body.sha]?.parents[0] !== state.head) {
      return json({ message: "Update is not a fast forward" }, 422);
    }
    state.head = body.sha;
    save(state);
    return json({ object: { sha: body.sha } });
  }
  return null;
};

/**
 * Answers one call to `api.github.com`.
 * @param {URL} url - The address.
 * @param {string} method - The method.
 * @param {Headers} headers - The headers.
 * @param {string | undefined} rawBody - The body, if there is one.
 * @returns {Response} The answer. A call nobody thought about is a 501.
 */
export const apiResponse = (url, method, headers, rawBody) => {
  // Signing out revokes the token with the app's own credentials, not with the token.
  if (method === "DELETE" && url.pathname === "/applications/e2e-client-id/token") {
    return new Response(null, { status: 204 });
  }
  if (headers.get("authorization") !== `Bearer ${TOKEN}`) {
    return json({ message: "Bad credentials" }, 401);
  }
  if (url.pathname === "/user") {
    return json(USER);
  }
  if (url.pathname === REPOSITORY || url.pathname.startsWith(`${REPOSITORY}/`)) {
    const route = url.pathname.slice(REPOSITORY.length + 1);
    const state = load();
    const answer =
      method === "GET"
        ? read(state, route, url.searchParams, headers)
        : write(state, route, method, JSON.parse(rawBody ?? "{}"));
    if (answer) {
      return answer;
    }
  }
  return json({ message: `The fake does not answer ${method} ${url.pathname}` }, 501);
};
