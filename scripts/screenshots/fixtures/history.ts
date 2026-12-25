/**
 * @file The made-up commits that changed the sample document, and the rows of the comparison of two of them.
 */

import type { DiffRow } from "@/lib/diff/diff";
import type { HistoryCommit } from "@/lib/github/reader/types";

/** The commits that changed the sample document, newest first. */
export const commits: readonly HistoryCommit[] = [
  {
    sha: "e41b7d9a3c5f08126b7d9e0a1c2f3b4d5e6f7a8b",
    message: "Cap the retry delay at an hour",
    author: "Alex Rivera",
    date: "2026-02-12T09:30:00Z",
  },
  {
    sha: "9d2c6f81a4b73e5d0c1f2a3b4c5d6e7f8091a2b3",
    message: "Add the pause behaviour",
    author: "Sam Okafor",
    date: "2026-02-06T14:05:00Z",
  },
  {
    sha: "3f8a1c5e7b9d2046a8c0e1f3b5d7a9c1e3f5b7d9",
    message: "First draft of the retry policy",
    author: "Alex Rivera",
    date: "2026-02-03T11:20:00Z",
  },
];

/** The lines of the comparison between the first two commits. */
export const diffRows: readonly DiffRow[] = [
  { type: "same", text: "## Approach", oldNo: 14, newNo: 14 },
  { type: "same", text: "", oldNo: 15, newNo: 15 },
  {
    type: "remove",
    text: "Retry for up to a week, doubling the delay each time.",
    oldNo: 16,
    newNo: null,
  },
  {
    type: "add",
    text: "Each attempt stores its outcome, and the delay is capped at an hour.",
    oldNo: null,
    newNo: 16,
  },
  { type: "same", text: "", oldNo: 17, newNo: 17 },
  { type: "gap", skipped: 21 },
  { type: "same", text: "## Open questions", oldNo: 39, newNo: 39 },
  {
    type: "remove",
    text: "- Whether the retry budget should differ for the pro plan.",
    oldNo: 40,
    newNo: null,
  },
  {
    type: "add",
    text: "- Whether a customer can replay a failed event from the dashboard.",
    oldNo: null,
    newNo: 40,
  },
  {
    type: "add",
    text: "- Whether the retry budget should differ for the pro plan.",
    oldNo: null,
    newNo: 41,
  },
];
