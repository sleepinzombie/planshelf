/**
 * @file A made-up repository for tests of how documents are rendered: where its files are on
 * GitHub, and a document, `plans/alpha/2026-01-02-doc.md`, set in it with the files and entries
 * its links and images can point at.
 */

import type { RepoContext } from "@/lib/markdown/context";

/** Where the made-up repository's files are on GitHub. */
export const GITHUB = "https://github.com/example-owner/example-plans/blob/abc";

/**
 * Where a file is on GitHub in the made-up repository.
 * @param path - The file's path.
 * @returns The address.
 */
export const githubUrl = (path: string): string => `${GITHUB}/${path}`;

/** The made-up repository around the document. */
export const context: RepoContext = {
  documentPath: "plans/alpha/2026-01-02-doc.md",
  files: new Set([
    "README.md",
    "INDEX.md",
    "plans/alpha/2026-01-02-doc.md",
    "plans/alpha/2026-01-01-other.md",
    "plans/beta/2026-01-03-third.md",
    "docs/alpha/notes.md",
    "templates/plan.md",
    "assets/banner.svg",
    "plans/alpha/pic one.png",
    "plans/alpha/script.js",
    "plans/alpha/page.html",
  ]),
  entries: new Set([
    "plans/alpha/2026-01-02-doc.md",
    "plans/alpha/2026-01-01-other.md",
    "plans/beta/2026-01-03-third.md",
    "docs/alpha/notes.md",
  ]),
  repos: [],
  githubUrl,
};
