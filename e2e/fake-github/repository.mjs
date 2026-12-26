/**
 * @file A very small git repository kept in one JSON file: blobs, trees, commits and the head of the
 * main branch. The server under test and the tests are different processes, so every read loads the
 * file and every change writes it back. A tree is a flat list of paths, which is all the app asks of it.
 */

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";

import { FILES } from "./content.mjs";

/**
 * @typedef {object} Commit
 * @property {string} tree - The tree's SHA.
 * @property {string[]} parents - The parents' SHAs.
 * @property {string} message - The commit message.
 * @property {{ name: string, email: string, date: string }} author - Who made it and when.
 */

/**
 * @typedef {object} State
 * @property {string} head - The SHA of the newest commit on main.
 * @property {Record<string, string>} blobs - Text by SHA.
 * @property {Record<string, Record<string, string>>} trees - Blob SHA by path, by tree SHA.
 * @property {Record<string, Commit>} commits - Commits by SHA.
 */

const SEED_AUTHOR = {
  name: "Example Person",
  email: "person@example.test",
  date: "2026-01-05T12:00:00Z",
};

/**
 * Names an object after its content, as git does.
 * @param {string} kind - `blob`, `tree` or `commit`.
 * @param {string} content - The content.
 * @returns {string} Forty hex digits.
 */
const shaOf = (kind, content) =>
  createHash("sha1")
    .update(`${kind} ${Buffer.byteLength(content)}\0${content}`)
    .digest("hex");

/**
 * Keeps a text.
 * @param {State} state - The repository.
 * @param {string} text - The text.
 * @returns {string} Its SHA.
 */
export const addBlob = (state, text) => {
  const sha = shaOf("blob", text);
  state.blobs[sha] = text;
  return sha;
};

/**
 * Keeps a tree made from another one and some files with new text.
 * @param {State} state - The repository.
 * @param {string | null} base - The tree to start from, or null for an empty one.
 * @param {{ path: string, content: string }[]} files - The files that change.
 * @returns {string} The new tree's SHA.
 */
export const addTree = (state, base, files) => {
  const tree = { ...(base ? state.trees[base] : {}) };
  for (const file of files) {
    tree[file.path] = addBlob(state, file.content);
  }
  const sha = shaOf("tree", JSON.stringify(Object.entries(tree).sort()));
  state.trees[sha] = tree;
  return sha;
};

/**
 * Keeps a commit. It does not move the branch.
 * @param {State} state - The repository.
 * @param {Commit} commit - The commit.
 * @returns {string} Its SHA.
 */
export const addCommit = (state, commit) => {
  const sha = shaOf("commit", JSON.stringify(commit));
  state.commits[sha] = commit;
  return sha;
};

/**
 * Says where the file that holds the repository is.
 * @returns {string} The path in `E2E_GITHUB_STATE`.
 */
const stateFile = () => {
  const file = process.env.E2E_GITHUB_STATE;
  if (!file) {
    throw new Error("E2E_GITHUB_STATE is not set.");
  }
  return file;
};

/**
 * Writes the repository, all at once, so a reader never sees half a file.
 * @param {State} state - The repository.
 */
export const save = (state) => {
  const file = stateFile();
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(`${file}.${process.pid}`, JSON.stringify(state));
  renameSync(`${file}.${process.pid}`, file);
};

/**
 * Makes the repository as it starts: one commit with the made-up files.
 * @returns {State} The repository.
 */
const seed = () => {
  const state = { head: "", blobs: {}, trees: {}, commits: {} };
  const files = Object.entries(FILES).map(([filePath, content]) => ({ path: filePath, content }));
  const tree = addTree(state, null, files);
  state.head = addCommit(state, {
    tree,
    parents: [],
    message: "Add the example files",
    author: SEED_AUTHOR,
  });
  return state;
};

/**
 * Puts the repository back to how it starts.
 */
export const reset = () => {
  save(seed());
};

/**
 * Reads the repository, starting it first when there is none.
 * @returns {State} The repository.
 */
export const load = () => {
  if (!existsSync(stateFile())) {
    reset();
  }
  return JSON.parse(readFileSync(stateFile(), "utf8"));
};

/**
 * Reads a file as it is on the branch.
 * @param {string} filePath - The file's path.
 * @returns {string | undefined} Its text, or undefined when there is none.
 * @example
 * textAtHead("INDEX.md");
 */
export const textAtHead = (filePath) => {
  const state = load();
  const sha = state.trees[state.commits[state.head].tree][filePath];
  return sha === undefined ? undefined : state.blobs[sha];
};

/**
 * Reads the newest commit on the branch.
 * @returns {Commit} The commit.
 */
export const headCommit = () => {
  const state = load();
  return state.commits[state.head];
};

/**
 * Commits a change to the branch from outside the app, as another person pushing would.
 * @param {string} filePath - The file to change.
 * @param {string} content - Its new text.
 */
export const pushFromOutside = (filePath, content) => {
  const state = load();
  const tree = addTree(state, state.commits[state.head].tree, [{ path: filePath, content }]);
  state.head = addCommit(state, {
    tree,
    parents: [state.head],
    message: "Change a file elsewhere",
    author: { ...SEED_AUTHOR, date: new Date().toISOString() },
  });
  save(state);
};
