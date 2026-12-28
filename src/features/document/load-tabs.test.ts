/**
 * @file Tests for what the tabs need to know about a document on the pages about its history. The
 * document is made up.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

import { entry } from "@/test/entries";

import { loadDocument } from "./load-document";
import { loadTabs } from "./load-tabs";

vi.mock("./load-document", () => ({ loadDocument: vi.fn() }));
vi.mock("@/lib/github/config", () => ({
  /**
   * The made-up repository.
   * @returns Its owner and name.
   */
  getRepoConfig: () => ({ owner: "example-owner", name: "example-plans" }),
}));

const PATH = "plans/alpha/2026-01-02-b.md";

/**
 * Makes the document that is loaded.
 * @param text - Its text.
 * @param isEntry - Whether it is a plan or a doc, and not the README.
 */
const documentIs = (text: string, isEntry = true): void => {
  vi.mocked(loadDocument).mockResolvedValue({
    status: "ok",
    path: PATH,
    entry: isEntry ? entry(PATH, "title: B", "status: active") : null,
    text,
    sha: "abc",
    titles: new Map(),
    files: new Set(),
  });
};

describe("loadTabs", () => {
  beforeEach(() => vi.mocked(loadDocument).mockReset());

  it("has a Log tab only for an entry with a dated log, and an Edit tab only for an entry", async () => {
    documentIs("# B\n\n## Log\n\n- 2026-01-02: created\n");
    expect(await loadTabs(PATH)).toEqual({
      path: PATH,
      githubUrl: `https://github.com/example-owner/example-plans/blob/abc/${PATH}`,
      log: true,
      editable: true,
    });

    documentIs("# B\n");
    expect(await loadTabs(PATH)).toMatchObject({ log: false, editable: true });

    documentIs("# B\n\n## Log\n\n- 2026-01-02: created\n", false);
    expect(await loadTabs(PATH)).toMatchObject({ log: false, editable: false });
  });

  it("gives nothing when the document cannot be read, so the page is shown without tabs", async () => {
    vi.mocked(loadDocument).mockResolvedValue({ status: "error", kind: "unavailable" });

    expect(await loadTabs(PATH)).toBeNull();
  });
});
