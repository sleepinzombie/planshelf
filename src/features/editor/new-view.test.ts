/**
 * @file Tests for the New page as the server renders it: the fields, what each is posted as, the
 * path the file will have, and the notice when saving is switched off. The page has no DOM
 * environment, so behaviour in a browser is checked by hand.
 */

import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";

import { html } from "@/test/render";

vi.mock("./create-action", () => ({
  /**
   * A made-up action.
   * @returns The idle state.
   */
  createEntry: async () => ({ status: "idle" }),
}));
vi.mock("./preview-action", () => ({
  /**
   * A made-up preview.
   * @returns Nothing.
   */
  previewMarkdown: async () => null,
}));

import { NewView } from "./new-view";

const CHOICES = [
  {
    path: "plans/alpha/2026-01-01-a.md",
    title: "Plan <b>A</b>",
    type: "plan" as const,
    status: "active",
  },
  { path: "docs/alpha/notes.md", title: "Notes", type: "doc" as const, status: "current" },
];

/**
 * Renders the page.
 * @param over - What differs.
 * @returns The HTML.
 */
const view = (over: Partial<Parameters<typeof NewView>[0]> = {}): string =>
  html(
    createElement(NewView, {
      sha: "a".repeat(40),
      projects: ["alpha", "beta"],
      choices: CHOICES,
      today: "2026-04-01",
      canSave: true,
      ...over,
    }),
  );

describe("NewView", () => {
  it("offers a plan first, in the first project, with the status of a draft", () => {
    const out = view();
    expect(out).toMatch(/<select[^>]*name="type"[^>]*><option value="plan" selected="">Plan/);
    expect(out).toContain('<input type="hidden" name="project" value="alpha"/>');
    expect(out).toContain('<input type="hidden" name="newProject" value="0"/>');
    expect(out).toContain('<option value="draft" selected="">draft</option>');
  });

  it("posts the fields under the names the server reads, and none it does not", () => {
    const out = view();
    for (const name of [
      "type",
      "title",
      "slug",
      "status",
      "supersedes",
      "repos",
      "source",
      "body",
      "base",
      "project",
    ]) {
      expect(out).toContain(`name="${name}"`);
    }
    for (const name of ["kind", "related"]) {
      expect(out).not.toContain(`name="${name}"`);
    }
  });

  it("starts the text from the plan sections, without a title heading", () => {
    const out = view();
    expect(out).toContain("## Summary");
    expect(out).not.toMatch(/<textarea[^>]*>\n?# /);
  });

  it("shows where the file will go, with placeholders until the title is typed", () => {
    expect(view()).toContain("plans/alpha/2026-04-01-&lt;title&gt;.md");
  });

  it("lists only the entries of the same type to replace, as text", () => {
    const out = view();
    expect(out).toContain("alpha: Plan &lt;b&gt;A&lt;/b&gt; (active)");
    expect(out).not.toContain("Plan <b>A</b>");
    expect(out).not.toContain("alpha: Notes");
  });

  it("asks for a new project's name when there is no project yet", () => {
    const out = view({ projects: [] });
    expect(out).toContain('name="newProject" value="1"');
    expect(out).toContain("Name of the new project");
    expect(out).toContain("This creates the folder plans/&lt;name&gt;/");
  });

  it("explains the fields that look like they do more than they do", () => {
    const out = view();
    expect(out).toContain("marked abandoned in the same commit");
    expect(out).toContain("used for nothing else");
  });

  it("says saving is off and disables the review when the settings are not in place", () => {
    const out = view({ canSave: false, today: "" });
    expect(out).toContain("Saving is switched off on this deployment");
    expect(out).toMatch(/<button(?=[^>]*disabled="")(?=[^>]*value="review")/);
    expect(out).toContain("plans/alpha/&lt;date&gt;-&lt;title&gt;.md");
  });

  it("has a Cancel link to the list and the bar that sticks to the bottom", () => {
    const out = view();
    expect(out).toMatch(/<a [^>]*href="\/entries"[^>]*>Cancel<\/a>/);
    expect(out).toMatch(/class="sticky bottom-0[^"]*"/);
    expect(out).toContain("No changes yet.");
  });
});
