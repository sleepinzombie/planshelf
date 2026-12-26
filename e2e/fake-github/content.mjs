/**
 * @file The made-up repository the end-to-end tests read and write: a README, an index, a short
 * plan, a plan long enough to scroll and a doc. Nothing here comes from a real repository.
 */

export const SHORT_PLAN = "plans/example-project/2026-01-02-add-a-cache.md";
export const LONG_PLAN = "plans/example-project/2026-01-03-tidy-the-logging.md";

/**
 * Writes one section of the long plan, with a paragraph, a table and a code block, so that its text
 * and its preview are far from being the same height.
 * @param {number} number - Which section it is.
 * @returns {string} The Markdown.
 */
const section = (number) => `## Step ${number}

Step ${number} moves one part of the logging to the shared format, then checks that nothing that
reads the old lines still depends on them.

| Part | Owner |
| --- | --- |
| ${number} | example |

\`\`\`js
const step = ${number};
console.log(step);
\`\`\`
`;

// A log with a short entry and one far longer than the three lines shown of an entry.
const LONG_LOG = `## Log

- 2026-01-04: ${"moved one more part of the logging to the shared format. ".repeat(20)}
- 2026-01-03: created.
`;

const LONG_BODY = [...Array.from({ length: 25 }, (_, index) => section(index + 1)), LONG_LOG].join(
  "\n",
);

/** @type {Readonly<Record<string, string>>} */
export const FILES = {
  "README.md": `# Plans and docs

Plans go in \`plans/<project>/\`. Every file has a row in \`INDEX.md\`.
`,
  "INDEX.md": `# Index

## example-project

| Status | Created | Updated | Plan |
| --- | --- | --- | --- |
| ![draft](https://img.shields.io/badge/-draft-6E7781) | 2026-01-03 | 2026-01-03 | [Tidy the logging](${LONG_PLAN}) |
| ![active](https://img.shields.io/badge/-active-2EA043) | 2026-01-02 | 2026-01-05 | [Add a cache](${SHORT_PLAN}) |

**Docs**

| Status | Kind | Updated | Doc |
| --- | --- | --- | --- |
| ![current](https://img.shields.io/badge/-current-1A7F37) | reference | 2026-01-04 | [How the cache works](docs/example-project/how-the-cache-works.md) |
`,
  [SHORT_PLAN]: `---
title: Add a cache
project: example-project
repos: [example-owner/example-repo]
status: active
created: 2026-01-02
updated: 2026-01-05
supersedes:
source:
---

# Add a cache

## Summary

Keep recent lookups in memory so repeat requests are fast.

## Log

- 2026-01-05: decided to start with a size limit of 100 entries.
- 2026-01-02: created.
`,
  [LONG_PLAN]: `---
title: Tidy the logging
project: example-project
repos: [example-owner/example-repo]
status: draft
created: 2026-01-03
updated: 2026-01-03
supersedes:
source:
---

# Tidy the logging

## Summary

Write every log line in one format.

${LONG_BODY}`,
  "docs/example-project/how-the-cache-works.md": `---
title: How the cache works
project: example-project
kind: reference
status: current
updated: 2026-01-04
---

# How the cache works

## Summary

The cache keeps the last 100 lookups and drops the oldest first.
`,
};
