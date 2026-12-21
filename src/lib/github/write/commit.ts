/**
 * @file Makes one commit on the default branch of the configured repository, with the signed-in
 * user's token, holding several files at once. The Git Data API builds it in steps: find the
 * branch and its head, build a tree on the head's tree, create the commit, and move the branch to
 * it without force. The branch moves only if it is still where the editor started, so a change an
 * agent pushed in the meantime is never overwritten.
 *
 * The repository is fixed when the writer is created, from the same configuration the reader uses,
 * and no request can name another. This matters because the GitHub App's write permission applies
 * to every repository it is installed on.
 */

import "server-only";

import { logFailure } from "@/lib/github/api";
import { isValidRepo, type RepoConfig } from "@/lib/github/config";
import { OBJECT_SHA } from "@/lib/github/reader/http";

import type { CommitAuthor } from "./config";
import { writeError, writeErrorFor } from "./errors";
import { checkRequest, type CommitRequest, type FileWrite } from "./request";
import { createSend, readJson, type Send } from "./send";

/** The commit that was made. */
export type Committed = {
  /** The new commit's SHA. */
  sha: string;
};

/** Makes commits on the repository it was created for. */
export type Writer = {
  /** Commits the files in one commit on the default branch. */
  readonly commit: (token: string, request: CommitRequest) => Promise<Committed>;
};

/** What a writer needs. */
export type WriterOptions = {
  /** The repository to write to, from the configuration the reader uses. */
  repo: RepoConfig;
  /** Who the commits are by, as author and as committer. */
  author: CommitAuthor;
  /** The `fetch` to use. Defaults to the global one. */
  fetchImpl?: typeof fetch;
  /** The clock, for the time on the commit. Defaults to the current time. */
  now?: () => Date;
};

/** What every step of a commit shares. */
type Context = {
  send: Send;
  repoPath: string;
  token: string;
};

// A branch name goes into a request path, so only the usual characters are accepted.
const BRANCH = /^(?!.*\.\.)[A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)*$/;

/**
 * Reads a value from a reply that is not trusted.
 * @param value - Anything.
 * @returns The value as an object, or an empty one when it is not an object.
 */
const asRecord = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};

/**
 * Sends one request and reads its JSON answer, or throws the error it means.
 * @param ctx - The repository and the token.
 * @param method - The HTTP method.
 * @param path - The path below the repository.
 * @param step - Which call this is, for the log.
 * @param options - The body, what a 404 means, and whether a 422 means the branch moved.
 * @param options.body - The JSON body to send.
 * @param options.missing - What a 404 means.
 * @param options.conflictOn422 - Whether a 422 means the branch moved.
 * @returns The parsed answer, which is not trusted.
 */
const call = async (
  ctx: Context,
  method: "GET" | "POST" | "PATCH",
  path: string,
  step: string,
  options: { body?: unknown; missing: "not-found" | "forbidden"; conflictOn422?: boolean },
): Promise<unknown> => {
  const response = await ctx.send(ctx.token, method, `${ctx.repoPath}${path}`, step, options.body);
  if (!response.ok) {
    throw writeErrorFor(response, step, options.missing, options.conflictOn422);
  }
  return readJson(response, step);
};

/**
 * Takes a commit SHA out of a reply, or throws when there is none.
 * @param value - The part of the reply that should be a SHA.
 * @param step - Which call it came from, for the log.
 * @returns The SHA.
 */
const shaOf = (value: unknown, step: string): string => {
  if (typeof value !== "string" || !OBJECT_SHA.test(value)) {
    logFailure("Write", step, "no SHA");
    throw writeError("invalid", "GitHub did not return an object name.");
  }
  return value;
};

/**
 * Finds the repository's default branch, which is where commits go.
 * @param ctx - The repository and the token.
 * @returns The branch name.
 */
const readDefaultBranch = async (ctx: Context): Promise<string> => {
  const body = asRecord(
    await call(ctx, "GET", "", "reading the repository", { missing: "not-found" }),
  );
  const branch = body.default_branch;
  if (typeof branch !== "string" || !BRANCH.test(branch)) {
    throw writeError("invalid", "GitHub did not return a usable branch name.");
  }
  return branch;
};

/**
 * Reads the head commit of a branch.
 * @param ctx - The repository and the token.
 * @param branch - The branch name.
 * @returns The head commit's SHA.
 */
const readHead = async (ctx: Context, branch: string): Promise<string> => {
  const step = "reading the branch";
  const body = asRecord(
    await call(ctx, "GET", `/git/ref/heads/${branch}`, step, { missing: "not-found" }),
  );
  return shaOf(asRecord(body.object).sha, step);
};

/**
 * Reads the tree a commit points at.
 * @param ctx - The repository and the token.
 * @param commit - The commit's SHA.
 * @returns The tree's SHA.
 */
const readTreeOf = async (ctx: Context, commit: string): Promise<string> => {
  const step = "reading the head commit";
  const body = asRecord(
    await call(ctx, "GET", `/git/commits/${commit}`, step, { missing: "not-found" }),
  );
  return shaOf(asRecord(body.tree).sha, step);
};

/**
 * Builds a tree that is the base tree with the files added or replaced. The text goes in the
 * request itself, so no separate blobs are made.
 * @param ctx - The repository and the token.
 * @param baseTree - The tree to build on.
 * @param files - The files to put in it.
 * @returns The new tree's SHA.
 */
const createTree = async (
  ctx: Context,
  baseTree: string,
  files: readonly FileWrite[],
): Promise<string> => {
  const step = "creating the tree";
  const body = await call(ctx, "POST", "/git/trees", step, {
    missing: "forbidden",
    body: {
      base_tree: baseTree,
      tree: files.map((file) => ({
        path: file.path,
        mode: "100644",
        type: "blob",
        content: file.text,
      })),
    },
  });
  return shaOf(asRecord(body).sha, step);
};

/**
 * Creates the commit, with the same person as author and committer so that GitHub never fills in
 * an identity of its own.
 * @param ctx - The repository and the token.
 * @param commit - What the commit holds.
 * @param commit.tree - The tree it points at.
 * @param commit.parent - The commit it follows.
 * @param commit.message - The commit message.
 * @param commit.author - Who it is by.
 * @param commit.date - When, as an ISO time.
 * @returns The new commit's SHA.
 */
const createCommit = async (
  ctx: Context,
  commit: { tree: string; parent: string; message: string; author: CommitAuthor; date: string },
): Promise<string> => {
  const step = "creating the commit";
  const person = { name: commit.author.name, email: commit.author.email, date: commit.date };
  const body = await call(ctx, "POST", "/git/commits", step, {
    missing: "forbidden",
    body: {
      message: commit.message,
      tree: commit.tree,
      parents: [commit.parent],
      author: person,
      committer: person,
    },
  });
  return shaOf(asRecord(body).sha, step);
};

/**
 * Moves the branch to the new commit, without force. GitHub refuses when the branch is no longer
 * where the commit started, which is the check that nothing was overwritten.
 * @param ctx - The repository and the token.
 * @param branch - The branch name.
 * @param sha - The new commit's SHA.
 */
const moveBranch = async (ctx: Context, branch: string, sha: string): Promise<void> => {
  await call(ctx, "PATCH", `/git/refs/heads/${branch}`, "moving the branch", {
    missing: "forbidden",
    conflictOn422: true,
    body: { sha, force: false },
  });
};

/**
 * Creates the writer for a repository.
 * @param options - The repository, the author, and optionally the `fetch` and the clock.
 * @returns The writer.
 * @throws {WriteError} Of kind `refused` when the repository is not a valid one.
 * @example
 * const writer = createWriter({ repo: getRepoConfig(), author: getWriteConfig().author });
 * await writer.commit(token, { baseSha: snapshot.sha, files, message: "Update a plan" });
 */
export const createWriter = (options: WriterOptions): Writer => {
  const { repo, author, fetchImpl = fetch, now = () => new Date() } = options;
  if (!isValidRepo(repo)) {
    throw writeError("refused", "The repository is not a valid one.");
  }
  const send = createSend(fetchImpl);
  const repoPath = `/repos/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}`;

  /**
   * Makes the commit.
   * @param token - The signed-in user's access token.
   * @param request - The files, the message and the head the editor started from.
   * @returns The new commit.
   */
  const commit = async (token: string, request: CommitRequest): Promise<Committed> => {
    checkRequest(request);
    const ctx: Context = { send, repoPath, token };
    const branch = await readDefaultBranch(ctx);
    const head = await readHead(ctx, branch);
    if (head !== request.baseSha) {
      throw writeError("conflict", "The branch moved since the text was loaded.");
    }
    const tree = await createTree(ctx, await readTreeOf(ctx, head), request.files);
    const sha = await createCommit(ctx, {
      tree,
      parent: head,
      message: request.message,
      author,
      date: now().toISOString(),
    });
    await moveBranch(ctx, branch, sha);
    return { sha };
  };

  return { commit };
};
