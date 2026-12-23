/**
 * @file The text a new plan or doc starts from. The title heading is left out, because the title is
 * typed into its own field and the heading is added from it when the entry is made. The sections
 * are the ones plans and docs in the repository format usually have, as a starting point to fill in
 * or delete.
 */

import type { EntryType } from "@/lib/catalog/entries";

const PLAN = `## Summary

What this plan does and why, in a few sentences.

## Context

What exists today, with links to what it builds on.

## Goals and non-goals

- Goal
- Not in scope:

## Decisions

| # | Topic | Decision | Why |
| --- | --- | --- | --- |
| 1 | | | |

## Plan

Ordered steps or phases, each with what "done" looks like.

## Risks

| Risk | Mitigation |
| --- | --- |
| | |

## Open questions

None open.

## Log

- Created.
`;

const DOC = `## Summary

What this is and who it is for, in a few sentences.

## Details

The content.
`;

const DECISION = `## Context

What made a decision necessary: the problem, the constraints, the forces at play.

## Options

| Option | For | Against |
| --- | --- | --- |
| | | |

## Decision

What was decided, and why.

## Consequences

What changes because of it, and what it makes harder.
`;

/**
 * Gives the text a new entry starts from.
 * @param type - Plan or doc.
 * @param kind - A doc's kind. A decision has its own sections.
 * @returns The text below the title heading, ending in a newline.
 * @example
 * templateFor("doc", "decision").startsWith("## Context"); // true
 */
export const templateFor = (type: EntryType, kind: string): string =>
  type === "plan" ? PLAN : kind === "decision" ? DECISION : DOC;
