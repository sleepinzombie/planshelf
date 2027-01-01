/**
 * @file Tests for the grey shapes a loading state is built from.
 */

import { createElement, Fragment } from "react";
import { describe, expect, it } from "vitest";

import { html } from "@/test/render";

import { Skeleton, SkeletonStatus } from "./skeleton";

describe("Skeleton", () => {
  it("hides its shapes from a screen reader, which hears the wrapper's message", () => {
    const shapes = createElement(
      Fragment,
      null,
      createElement(Skeleton, { className: "h-4 w-full" }),
      createElement(Skeleton, { className: "h-24", variant: "card" }),
    );
    const props = { label: "Reading the document...", children: shapes };
    const out = html(createElement(SkeletonStatus, props));

    expect(out).toContain('role="status"');
    expect(out).toContain('<span class="sr-only">Reading the document...</span>');
    expect(out.match(/aria-hidden="true"/g)).toHaveLength(2);
    expect(out).toContain("rounded-2xl border border-line bg-card shadow-card h-24");
  });
});
