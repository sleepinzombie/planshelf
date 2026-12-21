/**
 * @file Tests for the live preview's server action: it needs a session, renders through the same
 * pipeline as the document page, and refuses text that is too long.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

import { html } from "@/test/render";

const mocks = vi.hoisted(() => ({ requireUser: vi.fn() }));

vi.mock("@/lib/auth/viewer", () => ({ requireUser: mocks.requireUser }));

import { MAX_BODY_CHARS } from "./edit-input";
import { previewMarkdown } from "./preview-action";

beforeEach(() => {
  mocks.requireUser.mockReset().mockResolvedValue({ id: 1, login: "example-user", avatarUrl: "" });
});

describe("previewMarkdown", () => {
  it("checks the session first", async () => {
    mocks.requireUser.mockRejectedValue(new Error("NEXT_REDIRECT"));
    await expect(previewMarkdown("# Hello")).rejects.toThrow("NEXT_REDIRECT");
  });

  it("renders the text as the document page does", async () => {
    const out = html(await previewMarkdown("\n# Hello\n\nSome **bold** text.\n"));
    expect(out).toContain("<h1");
    expect(out).toContain("Hello");
    expect(out).toContain("<strong>bold</strong>");
  });

  it("shows a code block and a diagram as plain text, because a client component cannot be sent from here", async () => {
    const out = html(
      await previewMarkdown(
        "```ts\nconst a = 1;\n```\n\n```mermaid\nflowchart LR\n  A --> B\n```\n",
      ),
    );
    expect(out).toContain("const");
    expect(out).toContain("flowchart LR");
    expect(out).not.toContain("Copy");
    expect(out.match(/<pre/g)).toHaveLength(2);
  });

  it("shows a body that starts with a line of dashes as a rule, not as front matter", async () => {
    const out = html(await previewMarkdown("---\n\nAfter the rule.\n"));
    expect(out).toContain("<hr");
    expect(out).toContain("After the rule.");
  });

  it("sanitises what the text holds", async () => {
    const out = html(
      await previewMarkdown(
        '<script>alert(1)</script><img src=x onerror="alert(2)">[a](javascript:alert(3))',
      ),
    );
    expect(out).not.toContain("<script");
    expect(out).not.toContain("onerror");
    expect(out).not.toMatch(/href="javascript:/);
  });

  it("refuses text that is too long, without rendering it", async () => {
    const out = html(await previewMarkdown("x".repeat(MAX_BODY_CHARS + 1)));
    expect(out).toContain("too long to preview");
  });
});
