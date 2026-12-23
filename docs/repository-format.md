# The repository format

What Planshelf reads, so that you can build a plans repository that works the first time. Everything here is made up
for illustration. Each part names the code that reads it, and a change to the format updates this page in the same pull
request. A test builds a repository from the example files on this page and fails when it shows a drift warning or an
unknown status (`src/lib/catalog/format-docs.test.ts`).

The examples use the project `example-project`, which is a folder name, and the repository `example-owner/example-repo`.

## At a glance

```text
README.md                                        the Conventions page
INDEX.md                                         one table row for every plan and doc
plans/<project>/<file>.md                        a plan
docs/<project>/<file>.md                         a doc
```

- A **plan** is a proposal to carry out. A **doc** is a write-up, a reference note or a decision record that is kept up
  to date.
- Only Markdown files exactly one folder below `plans/` or `docs/` are plans and docs. A file deeper than that, or in
  any other folder, is not an entry. Anything may live next to them, and relative links and images in a document are
  resolved against the repository's files.
- Planshelf never needs a configuration file. The repository it reads is named by `PLANS_REPO_OWNER` and
  `PLANS_REPO_NAME` in the environment of the deployment.

## Folders and file names

Read by `locateEntry` in [`src/lib/catalog/entries.ts`](../src/lib/catalog/entries.ts).

- The first folder says what it is: `plans` makes a plan, `docs` makes a doc.
- The second folder is the **project**. A project exists as soon as one entry is in its folder, and the dashboard shows
  one card for each.
- The file must end in `.md`. Its name without the extension is the title when the front matter has none.
- Entries are listed plans first, then docs, then by project, then by file name. A plan's name starts with its creation
  date so that the list reads in order.

What Planshelf writes for a new entry, so a repository stays consistent when you edit from the app (see
[`src/lib/authoring/slug.ts`](../src/lib/authoring/slug.ts)):

- A plan is `plans/<project>/<YYYY-MM-DD>-<slug>.md`, where the date is the day it was created.
- A doc is `docs/<project>/<slug>.md`, with no date, because a doc is updated instead of dated.
- The project and the slug are kebab-case: lower-case letters and digits joined by single hyphens.

Planshelf reads any name that fits the folders above, so files you write yourself need not follow this shape.

## Front matter

Read by `parseFrontMatter` and `readEntry` in [`src/lib/catalog/front-matter.ts`](../src/lib/catalog/front-matter.ts)
and [`entries.ts`](../src/lib/catalog/entries.ts).

The file starts with a line holding only `---`, then one `key: value` per line, then a line starting with `---`. The
first line must be exactly `---` followed by a line feed. A file saved with Windows line endings has no front matter as
far as Planshelf is concerned.

- Keys are letters, digits, `_` and `-`, and start with a letter or `_`.
- A value is the rest of the line. It ends at a space followed by `#`, which starts a comment, so `C# rewrite` keeps its
  `#` and `draft  # still thinking` is `draft`. Quotes around a value are removed.
- A value stays on one line. A block scalar (`>` or `|`) is not followed onto the lines below it.
- A list is written on one line, as `[a, b, c]`. Quotes around each item are removed.
- A key Planshelf does not know is ignored when reading, and the editor keeps it when it saves.

| Field | For | Holds |
| --- | --- | --- |
| `title` | both | The name shown everywhere. Without it, the file name without `.md`. |
| `project` | both | Not read. Planshelf takes the project from the folder, so keep the two the same. |
| `status` | both | Where the entry stands. See the statuses below. |
| `kind` | docs | `write-up`, `reference` or `decision`. Used for filtering and shown in the index row. |
| `created` | plans | The date it was started, as `YYYY-MM-DD`. Shown as written. |
| `updated` | both | The date of its last change, as `YYYY-MM-DD`. Shown as written. |
| `repos` | both | The repositories it is about, as `[owner/name, ...]`. See references below. |
| `supersedes` | both | The path of the older entry this one replaces, such as `plans/example-project/2026-01-01-old.md`. A link when the entry exists, plain text when it does not. |
| `related` | docs | A list of paths of related entries. Shown as links. |
| `source` | both | Where another copy lives. Free text. Planshelf does not read it, and the editor keeps it. |
| `summary` | both | A one or two sentence description for lists. See below. |

The dates are not checked and are shown as written, so use `YYYY-MM-DD` throughout. A plan is dated by
`created` and a doc by `updated` in lists.

### Statuses

Read by [`src/lib/catalog/statuses.ts`](../src/lib/catalog/statuses.ts). Any other word is an **unknown status**: the
entry is still shown, and the drift page lists it.

| Entry | Statuses | Shown by default |
| --- | --- | --- |
| Plan | `active`, `draft`, `done`, `abandoned` | `active`, `draft` |
| Doc | `current`, `outdated`, `archived` | `current`, `outdated` |

`active` is being carried out, `draft` is still a proposal, `done` is finished, `abandoned` was dropped. `current` is
right as it stands, `outdated` needs a check against reality before it is relied on, `archived` is kept for the record.

### The summary

Read by `entrySummary` in [`src/lib/catalog/entry-summary.ts`](../src/lib/catalog/entry-summary.ts). Lists and search
results show the `summary` field when it has one. Without it they show the first paragraph under a heading called
`Summary` (any level, any case), as plain text. Both are cut to about 200 characters at the end of a sentence where
possible. An entry with neither has no summary.

## Plans and docs

The text under the front matter is ordinary GitHub-flavoured Markdown, rendered the way GitHub does it: tables, task
lists, alerts, footnotes, code highlighted in light and dark, and `mermaid` blocks drawn as diagrams. Raw HTML is
sanitised against an allowlist, so scripts, styles and unknown attributes are removed.

Nothing in the text is required, but the editor starts a new plan with these sections, and a doc with `Summary` and
`Details`, and a decision with `Context`, `Options`, `Decision` and `Consequences`
([`src/lib/authoring/templates.ts`](../src/lib/authoring/templates.ts)):

- A plan: `Summary`, `Context`, `Goals and non-goals`, `Decisions`, `Plan`, `Risks`, `Open questions`, `Log`.

### The log

Read by `logOf` and `tagsOf` in [`src/lib/markdown/log.ts`](../src/lib/markdown/log.ts) and
[`log-tags.ts`](../src/lib/markdown/log-tags.ts).

A section whose heading is `Log` (any level, any case) is shown as a timeline when at least one of its bullets starts
with a real date.

- Each bullet is one entry. Start it with `YYYY-MM-DD:`, a real calendar date, then the text. A bullet with no date is
  shown without one.
- A line that is indented or follows a blank line belongs to the bullet above, so an entry can run to several
  paragraphs.
- The list ends at the next heading of the same or a higher level. Fences are respected.
- An entry gets a small tag when its text says what it records, and only when that is clear:
  **Decision** for the words `decided`, `decision` or `decisions`; **Merged** for `merged`, unless it follows `not`,
  `never`, `until` or `before`; **Release** when a release verb (`released`, `published`, `tagged` or `shipped`) and a
  version such as `1.2.0` or `v1.2.0` both appear.

The timeline shows the newest date first, whatever order the bullets are in.

### Repositories and references

Read by [`src/lib/markdown/references.ts`](../src/lib/markdown/references.ts) and
[`context.ts`](../src/lib/markdown/context.ts).

A pull request or an issue is written `#12` or `owner/name#12`. When the optional lookup is switched on in Settings,
Planshelf shows its title and state, using the viewer's own token.

- `owner/name#12` always links to that repository.
- A bare `#12` links only when `repos` lists exactly one repository, because with several a guess could point at the
  wrong one. So keep `repos` accurate.
- `PR 12`, `pull request 12` and `issue 12` do not link. A reference inside backticks, a code block or an existing
  link is left as written.

### Links and images

A relative link or image is resolved from the repository's own list of files and never copied from the text, so it
cannot point outside the repository. A link to another plan or doc opens it in the reader. Pictures
(`png`, `jpg`, `jpeg`, `gif`, `webp`, `avif`, `svg`) are served by the app, and nothing that is a page, a script or a
style is. Images from other sites are never requested.

## The index

Read by `parseIndexRows` and `findDrift` in [`src/lib/catalog/index-file.ts`](../src/lib/catalog/index-file.ts). The
format Planshelf writes is in [`src/lib/authoring/index-rows.ts`](../src/lib/authoring/index-rows.ts).

`INDEX.md` is a human overview of the repository, and Planshelf uses it to find **drift**, the places where it and the
files disagree. The drift page lists each, with how to fix it. A repository with no `INDEX.md` is shown, with one
notice that the index is missing.

What counts as a row:

- A line that starts with `|` and contains a link to `plans/...md` or `docs/...md`, written `](path)`. Lines inside a
  fenced code block are ignored.
- The status of the row is the alt text of a badge image on the same line, written `![status](...)`, in lower-case
  letters. A row with no badge has an empty status.

Three kinds of drift:

- A file with **no row** in the index.
- A file whose **status differs** from its row's badge.
- A row that links a file that **does not exist**.

Everything else in the file is yours. Planshelf's own layout is a heading per project, the plans in a table directly
under it with the columns `Status`, `Created`, `Updated` and `Plan`, and the docs in a second table after a bold
`**Docs**` line, with the columns `Status`, `Kind`, `Updated` and `Doc`. Plans are newest first by creation date, and
docs by update date. A `|` in a title is written `\|`. When the editor saves, it changes only the rows it has to.

## The README

`README.md` at the root is shown under **Conventions** in the sidebar, and its history is available like any other
file's ([`src/app/(app)/conventions/page.tsx`](../src/app/(app)/conventions/page.tsx)). Use it to explain how your
plans and docs are organised, for the people who write them. It is not an entry and has no front matter requirements.

## An example repository

Four files make a repository that Planshelf shows with no error and no drift. The test named at the top reads these
blocks, so they stay correct.

````markdown file=README.md
# Plans and docs

Plans go in `plans/<project>/`, named `YYYY-MM-DD-<slug>.md`. Docs go in `docs/<project>/`. Every file has a row in
`INDEX.md`.
````

````markdown file=INDEX.md
# Index

## example-project

| Status | Created | Updated | Plan |
| --- | --- | --- | --- |
| ![active](https://img.shields.io/badge/-active-2EA043) | 2026-01-02 | 2026-01-05 | [Add a cache](plans/example-project/2026-01-02-add-a-cache.md) |

**Docs**

| Status | Kind | Updated | Doc |
| --- | --- | --- | --- |
| ![current](https://img.shields.io/badge/-current-1A7F37) | reference | 2026-01-04 | [How the cache works](docs/example-project/how-the-cache-works.md) |
````

````markdown file=plans/example-project/2026-01-02-add-a-cache.md
---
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

- 2026-01-05: decided to start with a size limit of 100 entries. #12 is merged.
- 2026-01-02: created.
````

````markdown file=docs/example-project/how-the-cache-works.md
---
title: How the cache works
project: example-project
kind: reference
status: current
updated: 2026-01-04
related: [plans/example-project/2026-01-02-add-a-cache.md]
---

# How the cache works

## Summary

The cache keeps the last 100 lookups and drops the oldest first.
````

## Keeping this page true

A change to what Planshelf reads (a field, a status, the log or the index) updates this page and its example in the
same pull request, like [`baseline.md`](baseline.md) does for the setup around the code.
