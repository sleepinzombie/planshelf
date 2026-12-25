// @vitest-environment happy-dom
/**
 * @file Tests for whether the sidebar is a rail of icons: it starts as the server says, changes when
 * toggled, and keeps the choice in a cookie that the server reads on the next page.
 */

import { act } from "react";
import { afterEach, describe, expect, it } from "vitest";

import { renderHook } from "@/test/render-hook";

import { useSidebarCollapse } from "./use-sidebar-collapse";

afterEach(() => {
  document.cookie = "planshelf-sidebar=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
});

describe("useSidebarCollapse", () => {
  it("starts as the server says, and keeps no cookie of its own until it is toggled", async () => {
    const open = await renderHook(useSidebarCollapse, false);
    expect(open.result.current.collapsed).toBe(false);
    const rail = await renderHook(useSidebarCollapse, true);
    expect(rail.result.current.collapsed).toBe(true);
    expect(document.cookie).toBe("");
  });

  it("collapses and expands, and writes the choice for the server to read", async () => {
    const { result } = await renderHook(useSidebarCollapse, false);
    await act(async () => result.current.toggle());
    expect(result.current.collapsed).toBe(true);
    expect(document.cookie).toContain("planshelf-sidebar=collapsed");
    await act(async () => result.current.toggle());
    expect(result.current.collapsed).toBe(false);
    expect(document.cookie).not.toContain("collapsed");
  });

  it("returns the same object until the choice changes", async () => {
    const { result, rerender } = await renderHook(useSidebarCollapse, false);
    const before = result.current;
    await rerender(false);
    expect(result.current).toBe(before);
  });
});
