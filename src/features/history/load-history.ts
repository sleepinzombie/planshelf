/**
 * @file Loads a file's history, one of its earlier versions, the comparison of two, or what changed
 * in it since an earlier version, for their pages.
 *
 * Only files the repository's own listing contains can be asked about: the entries of the catalog,
 * and the README. A commit is read only when it is one of the commits that changed that file, so a
 * request cannot make the app read anything but the file's own versions. A path or commit that
 * matches nothing is "not found" without anything having been read for it.
 */

import "server-only";

import { isGitHubError, type GitHubErrorKind } from "@/lib/github/reader/errors";
import { type HistoryCommit } from "@/lib/github/reader/types";

import { chooseSince } from "./changes-since";
import { diffLines, withContext, type DiffRow } from "@/lib/diff/diff";
import { compareSections, type SectionComparison } from "./section-changes";
import { readEntry, type Entry, README_PATH } from "@/lib/catalog/entries";
import { loadRepository } from "@/lib/catalog/load";

/** What a history page needs to know about the file, wherever it came from. */
type Base = {
  /** The file's path from the repository root. */
  path: string;
  /** The file's current entry. Null for the README, which is not a plan or a doc. */
  entry: Entry | null;
  /** Every commit that changed the file, newest first. */
  commits: readonly HistoryCommit[];
};

/** The shared outcome of the loaders that can fail. */
type Failure = { status: "not-found" } | { status: "error"; kind: GitHubErrorKind };

/** A file's history. */
export type HistoryResult = ({ status: "ok" } & Base) | Failure;

/** One earlier version of a file. */
export type VersionResult =
  | ({
      status: "ok";
      /** The commit this version is from. */
      commit: HistoryCommit;
      /** Whether this is the newest version, which the repository holds now. */
      isCurrent: boolean;
      /** The whole file at that commit, front matter included. */
      text: string;
      /** That version's own entry fields. Null for the README. */
      versionEntry: Entry | null;
      /** The title of every current entry, by path. */
      titles: ReadonlyMap<string, string>;
      /** The path of every current file in the repository. */
      files: ReadonlySet<string>;
    } & Base)
  | Failure;

/** The comparison of two versions of a file. */
export type ComparisonResult =
  | ({
      status: "ok";
      /** The older side. */
      from: HistoryCommit;
      /** The newer side. */
      to: HistoryCommit;
      /** What is left of the comparison after unchanged stretches are collapsed, or null when the versions are too large to compare. */
      rows: DiffRow[] | null;
      /** How many lines were added. */
      added: number;
      /** How many lines were removed. */
      removed: number;
    } & Base)
  | Failure;

/** What changed in a file since an earlier version. */
export type ChangesResult =
  | ({
      status: "ok";
      /** The latest version, which the changes lead to. */
      latest: HistoryCommit;
      /** The version the changes are counted from, or null when the file has no earlier one. */
      since: HistoryCommit | null;
      /** Whether the date asked for is before the file's first version, so that was used. */
      beforeFirst: boolean;
      /** The sections that changed. Null when there is no earlier version to compare with. */
      comparison: SectionComparison | null;
    } & Base)
  | Failure;

/**
 * Runs a read and turns a failure of GitHub into a result a page can show.
 * @param work - The read.
 * @returns What it returned, or the kind of failure.
 */
const guarded = async <T>(work: () => Promise<T>): Promise<T | Failure> => {
  try {
    return await work();
  } catch (error) {
    if (isGitHubError(error)) {
      return error.kind === "not-found"
        ? { status: "not-found" }
        : { status: "error", kind: error.kind };
    }
    throw error;
  }
};

/** What every history loader starts from. */
type Opened = {
  status: "ok";
  base: Base;
  /** Reads the file as it was at one of its commits. */
  read: (commit: string) => Promise<string>;
  /** The title of every current entry, by path. */
  titles: ReadonlyMap<string, string>;
  /** The path of every current file. */
  files: ReadonlySet<string>;
};

/**
 * Opens the repository and finds the history of one of its files.
 * @param path - A path that has already passed the shape check.
 * @returns What every history page needs, or why there is nothing to show.
 */
const open = async (path: string): Promise<Opened | Failure> => {
  const repository = await loadRepository();
  if (repository.status === "error") {
    return repository;
  }
  const { catalog, snapshot } = repository;
  const entry = catalog.entries.find((candidate) => candidate.path === path) ?? null;
  if (!snapshot.entries.some((file) => file.path === path) || (!entry && path !== README_PATH)) {
    return { status: "not-found" };
  }
  const commits = await guarded(() => snapshot.history(path));
  if (!Array.isArray(commits)) {
    return commits;
  }
  /**
   * Reads the file as it was at one of its commits.
   * @param commit - The commit's SHA.
   * @returns The file's text then.
   */
  const read = (commit: string): Promise<string> => snapshot.readAt(path, commit);
  return {
    status: "ok",
    base: { path, entry, commits },
    read,
    titles: new Map(catalog.entries.map((candidate) => [candidate.path, candidate.title])),
    files: new Set(snapshot.entries.map((file) => file.path)),
  };
};

/**
 * Loads the history of a file as the signed-in user.
 * @param path - A path that has already passed `parseHistoryPath`.
 * @returns The commits that changed it, `not-found` when the repository has no such entry, or the
 * kind of failure GitHub reported.
 * @example
 * const result = await loadHistory("plans/example-project/2026-01-01-a.md");
 */
export const loadHistory = async (path: string): Promise<HistoryResult> => {
  const opened = await open(path);
  return opened.status === "ok" ? { status: "ok", ...opened.base } : opened;
};

/**
 * Loads one earlier version of a file as the signed-in user.
 * @param path - A path that has already passed `parseHistoryPath`.
 * @param commit - A commit SHA that has already passed `parseCommitParam`.
 * @returns The version, `not-found` when the file or the commit is not one of the file's own, or
 * the kind of failure GitHub reported.
 * @example
 * const result = await loadVersion(path, sha);
 */
export const loadVersion = async (path: string, commit: string): Promise<VersionResult> => {
  const opened = await open(path);
  if (opened.status !== "ok") {
    return opened;
  }
  const index = opened.base.commits.findIndex((candidate) => candidate.sha === commit);
  if (index < 0) {
    return { status: "not-found" };
  }
  const text = await guarded(() => opened.read(commit));
  if (typeof text !== "string") {
    return text;
  }
  return {
    status: "ok",
    ...opened.base,
    commit: opened.base.commits[index] as HistoryCommit,
    isCurrent: index === 0,
    text,
    versionEntry: opened.base.entry ? readEntry(path, text) : null,
    titles: opened.titles,
    files: opened.files,
  };
};

/**
 * Loads the comparison of two versions of a file as the signed-in user.
 * @param path - A path that has already passed `parseHistoryPath`.
 * @param from - The older commit's SHA, which has already passed `parseCommitParam`.
 * @param to - The newer commit's SHA, likewise.
 * @returns The comparison, `not-found` when the file or either commit is not one of the file's
 * own, or the kind of failure GitHub reported.
 * @example
 * const result = await loadComparison(path, fromSha, toSha);
 */
export const loadComparison = async (
  path: string,
  from: string,
  to: string,
): Promise<ComparisonResult> => {
  const opened = await open(path);
  if (opened.status !== "ok") {
    return opened;
  }
  const older = opened.base.commits.find((candidate) => candidate.sha === from);
  const newer = opened.base.commits.find((candidate) => candidate.sha === to);
  if (!older || !newer) {
    return { status: "not-found" };
  }
  const texts = await guarded(() => Promise.all([opened.read(from), opened.read(to)]));
  if (!Array.isArray(texts)) {
    return texts;
  }
  const lines = diffLines(texts[0], texts[1]);
  return {
    status: "ok",
    ...opened.base,
    from: older,
    to: newer,
    rows: lines ? withContext(lines) : null,
    added: lines?.filter((line) => line.type === "add").length ?? 0,
    removed: lines?.filter((line) => line.type === "remove").length ?? 0,
  };
};

/**
 * Loads what changed in a file since an earlier version, as the signed-in user.
 * @param path - A path that has already passed `parseHistoryPath`.
 * @param ask - Which earlier version to compare with.
 * @param ask.since - The SHA of a commit, already through `parseCommitParam`, or null.
 * @param ask.date - A day as `YYYY-MM-DD`, already through `parseDateParam`, or null.
 * @returns The changes, `not-found` when the file or the commit is not one of the file's own, or
 * the kind of failure GitHub reported.
 * @example
 * const result = await loadChanges(path, { since: null, date: null });
 */
export const loadChanges = async (
  path: string,
  ask: { since: string | null; date: string | null },
): Promise<ChangesResult> => {
  const opened = await open(path);
  if (opened.status !== "ok") {
    return opened;
  }
  const latest = opened.base.commits[0];
  const choice = chooseSince(opened.base.commits, ask);
  if (!latest || choice.status === "not-found") {
    return { status: "not-found" };
  }
  const { since, beforeFirst } = choice;
  const base = { status: "ok", ...opened.base, latest, since, beforeFirst } as const;
  if (since === null) {
    return { ...base, comparison: null };
  }
  if (since.sha === latest.sha) {
    return { ...base, comparison: { changes: [], tooLarge: false } };
  }
  const texts = await guarded(() => Promise.all([opened.read(since.sha), opened.read(latest.sha)]));
  return Array.isArray(texts)
    ? { ...base, comparison: compareSections(texts[0], texts[1]) }
    : texts;
};
