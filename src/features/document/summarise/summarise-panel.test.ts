/**
 * @file Tests for the on-device summary control as the server renders it. The browser's answer is
 * only known in the browser, so on the server the control must add nothing to the page, however the
 * browser is set up. What it does in the browser is covered by the tests of the passes it runs.
 */

import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { html } from "@/test/render";

import { BODY_SELECTOR } from "./body-sections";
import { SummarisePanel } from "./summarise-panel";

afterEach(() => vi.unstubAllGlobals());

describe("SummarisePanel", () => {
  it("adds nothing to the page the server renders", () => {
    expect(html(createElement(SummarisePanel))).toBe("");
  });

  it("adds nothing even when a Summarizer exists, because only the browser decides", () => {
    vi.stubGlobal("Summarizer", {
      availability: vi.fn().mockResolvedValue("available"),
      create: vi.fn().mockResolvedValue({}),
    });

    expect(html(createElement(SummarisePanel))).toBe("");
  });
});

describe("BODY_SELECTOR", () => {
  it("finds the rendered document by the marker the document page puts on its wrapper", () => {
    expect(BODY_SELECTOR).toBe("[data-document-body] .markdown-body");
  });
});
