/**
 * @file Tests for the page content shown when the repository could not be read: it says what went
 * wrong in words a person can act on, and shows nothing of what was read before.
 */

import { createElement } from "react";
import { describe, expect, it } from "vitest";

import type { GitHubErrorKind } from "@/lib/github/reader/errors";
import { html } from "@/test/render";

import { RepositoryError } from "./repository-error";

describe("RepositoryError", () => {
  it.each<[GitHubErrorKind, string]>([
    ["unauthorized", "GitHub no longer accepts your sign-in"],
    ["forbidden", "GitHub does not allow this request"],
    ["not-found", "The repository could not be found"],
    ["rate-limited", "GitHub&#x27;s rate limit is used up"],
    ["unavailable", "GitHub could not be reached"],
    ["invalid", "GitHub&#x27;s answer could not be used"],
  ])("explains %s, and shows nothing but the explanation", (kind, title) => {
    const out = html(createElement(RepositoryError, { kind }));

    expect(out).toContain(title);
    expect(out).toContain('role="alert"');
    expect(out).not.toMatch(/example-|ghu_|plans\//);
  });

  it("offers to sign in again only when that can help", () => {
    expect(html(createElement(RepositoryError, { kind: "unauthorized" }))).toContain(
      'href="/auth/login"',
    );
    for (const kind of [
      "forbidden",
      "not-found",
      "rate-limited",
      "unavailable",
      "invalid",
    ] as const) {
      expect(html(createElement(RepositoryError, { kind }))).not.toContain("/auth/login");
    }
  });
});
