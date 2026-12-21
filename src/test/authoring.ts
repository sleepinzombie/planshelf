/**
 * @file A made-up index file and made-up entries for the authoring tests. They copy the quirks of a
 * real index: an intro that mentions the Docs label inline, a project with only docs, a title with
 * an escaped pipe, a project with only plans, and a details block at the end whose code fence holds
 * example tables that must never be touched.
 */

import { badge } from "@/lib/authoring/index-rows";

/** A made-up repository to list in front matter. */
export const EXAMPLE_REPO = "example-owner/example-repo";

/** The index file, as a repository would keep it. */
export const INDEX_TEXT = `# Index

One line per plan and doc, grouped by project, newest first. Each project lists its plans first, then its **Docs**. Keep this in step with each file's front matter.

## alpha

| Status | Created | Updated | Plan |
| --- | --- | --- | --- |
| ${badge("active")} | 2026-03-01 | 2026-03-05 | [Third plan](plans/alpha/2026-03-01-third.md) |
| ${badge("draft")} | 2026-02-01 | 2026-02-02 | [Pipes \\| in a title](plans/alpha/2026-02-01-pipes.md) |
| ${badge("done")} | 2026-01-01 | 2026-01-20 | [First plan](plans/alpha/2026-01-01-first.md) |

**Docs**

| Status | Kind | Updated | Doc |
| --- | --- | --- | --- |
| ${badge("current")} | reference | 2026-03-09 | [Notes](docs/alpha/notes.md) |
| ${badge("outdated")} | write-up | 2026-02-20 | [Design](docs/alpha/design.md) |

## beta

| Status | Created | Updated | Plan |
| --- | --- | --- | --- |
| ${badge("active")} | 2026-02-10 | 2026-02-11 | [Only plan](plans/beta/2026-02-10-only.md) |

## gamma

**Docs**

| Status | Kind | Updated | Doc |
| --- | --- | --- | --- |
| ${badge("current")} | decision | 2026-01-05 | [Choice](docs/gamma/choice.md) |

<details>
<summary>Layout</summary>

A project's docs table goes after its plans table:

\`\`\`markdown
## example

**Docs**

| Status | Kind | Updated | Doc |
| --- | --- | --- | --- |
| ${badge("current")} | reference | 2026-01-01 | [Example](docs/example/example.md) |
\`\`\`

</details>
`;

/** Every path the index above lists, as the repository would hold them. */
export const EXISTING_PATHS = new Set([
  "plans/alpha/2026-03-01-third.md",
  "plans/alpha/2026-02-01-pipes.md",
  "plans/alpha/2026-01-01-first.md",
  "docs/alpha/notes.md",
  "docs/alpha/design.md",
  "plans/beta/2026-02-10-only.md",
  "docs/gamma/choice.md",
  "INDEX.md",
]);

/** A plan with a comment, a key the app does not know, and a body with a reference. */
export const PLAN_TEXT = `---
title: Third plan
project: alpha
repos: [${EXAMPLE_REPO}]
status: active   # agreed
created: 2026-03-01
updated: 2026-03-05
supersedes:
reviewer: someone
source:
---

# Third plan

## Summary

Does the third thing. See #12.
`;

/** A doc with a kind and related entries. */
export const DOC_TEXT = `---
title: Notes
project: alpha
repos: [${EXAMPLE_REPO}]
kind: reference
status: current
created: 2026-02-01
updated: 2026-03-09
supersedes:
related: [plans/alpha/2026-03-01-third.md]
source:
---

# Notes

Some notes.
`;

/**
 * Builds a value that looks like a credential without writing one in the source, so that secret
 * scanners looking at this repository find nothing.
 * @param prefix - The start of the value.
 * @param length - How many filler characters follow it.
 * @returns The made-up value.
 * @example
 * fakeSecret("ghp_", 36);
 */
export const fakeSecret = (prefix: string, length: number): string =>
  `${prefix}${"a1B2".repeat(length).slice(0, length)}`;
