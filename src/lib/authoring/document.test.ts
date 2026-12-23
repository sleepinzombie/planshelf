/**
 * @file Tests for splitting a file at its front matter and for the text comparisons a save uses.
 */

import { describe, expect, it } from "vitest";

import {
  joinDocument,
  normaliseNewlines,
  sameContent,
  splitDocument,
  withFinalNewline,
} from "./document";

describe("splitDocument and joinDocument", () => {
  it("splits at the front matter and puts the file back exactly", () => {
    const text = "---\ntitle: A\nstatus: draft\n---\n\n# A\n\nBody.\n";
    const parts = splitDocument(text);
    expect(parts).toEqual({ lines: ["title: A", "status: draft"], body: "\n# A\n\nBody.\n" });
    expect(joinDocument(parts!)).toBe(text);
  });

  it("keeps a body that has no final newline, and an empty one", () => {
    expect(splitDocument("---\na: b\n---\ntext")?.body).toBe("text");
    expect(splitDocument("---\na: b\n---")?.body).toBe("");
    expect(splitDocument("---\na: b\n---\n")?.body).toBe("");
  });

  it("does not split a file that has no front matter or never closes it", () => {
    expect(splitDocument("# Title\n")).toBeNull();
    expect(splitDocument("---\ntitle: A\n")).toBeNull();
  });

  it("is not fooled by a rule in the body", () => {
    const parts = splitDocument("---\na: b\n---\ntext\n\n---\n\nmore\n");
    expect(parts?.lines).toEqual(["a: b"]);
    expect(parts?.body).toBe("text\n\n---\n\nmore\n");
  });
});

describe("text normalising", () => {
  it("turns every line break into a newline", () => {
    expect(normaliseNewlines("a\r\nb\rc\nd")).toBe("a\nb\nc\nd");
  });

  it("adds a final newline only when it is missing", () => {
    expect(withFinalNewline("a")).toBe("a\n");
    expect(withFinalNewline("a\n")).toBe("a\n");
    expect(withFinalNewline("a\n\n")).toBe("a\n\n");
  });

  it("ignores line endings and one final newline, and nothing else", () => {
    expect(sameContent("a\r\nb\r\n", "a\nb")).toBe(true);
    expect(sameContent("a\n", "a\n\n")).toBe(false);
    expect(sameContent("a b", "a  b")).toBe(false);
    expect(sameContent("a ", "a")).toBe(false);
  });
});
