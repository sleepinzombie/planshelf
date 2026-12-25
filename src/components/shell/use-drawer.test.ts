// @vitest-environment happy-dom
/**
 * @file Tests for the sidebar as a drawer on a narrow screen: opening and closing it, closing it when
 * the page changes, on Escape and when the window becomes wide, and where focus goes.
 */

import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderHook } from "@/test/render-hook";

import { useDrawer } from "./use-drawer";

/** The made-up media query list the hook listens to, so the test can make the window wide. */
let wide: EventTarget;

beforeEach(() => {
  wide = new EventTarget();
  vi.stubGlobal("matchMedia", () => wide);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useDrawer", () => {
  it("is closed until it is opened, and closes again", async () => {
    const { result } = await renderHook(useDrawer, "/a");
    expect(result.current.open).toBe(false);
    await act(async () => result.current.show());
    expect(result.current.open).toBe(true);
    await act(async () => result.current.hide());
    expect(result.current.open).toBe(false);
  });

  it("closes when the page changes", async () => {
    const { result, rerender } = await renderHook(useDrawer, "/a");
    await act(async () => result.current.show());
    await rerender("/b");
    expect(result.current.open).toBe(false);
  });

  it("does not open again when the user comes back to the page it was opened on", async () => {
    const { result, rerender } = await renderHook(useDrawer, "/a");
    await act(async () => result.current.show());
    await rerender("/b");
    await rerender("/a");
    expect(result.current.open).toBe(false);
  });

  it("closes on Escape, and on no other key", async () => {
    const { result } = await renderHook(useDrawer, "/a");
    await act(async () => result.current.show());
    await act(
      async () => void document.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" })),
    );
    expect(result.current.open).toBe(true);
    await act(
      async () => void document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })),
    );
    expect(result.current.open).toBe(false);
  });

  it("closes when the window becomes wide enough to show the sidebar for good, and not when it narrows", async () => {
    const { result } = await renderHook(useDrawer, "/a");
    await act(async () => result.current.show());
    await act(
      async () => void wide.dispatchEvent(Object.assign(new Event("change"), { matches: false })),
    );
    expect(result.current.open).toBe(true);
    await act(
      async () => void wide.dispatchEvent(Object.assign(new Event("change"), { matches: true })),
    );
    expect(result.current.open).toBe(false);
  });

  it("stops listening for Escape once it is closed", async () => {
    const add = vi.spyOn(document, "addEventListener");
    const remove = vi.spyOn(document, "removeEventListener");
    const { result } = await renderHook(useDrawer, "/a");
    await act(async () => result.current.show());
    expect(add).toHaveBeenCalledWith("keydown", expect.any(Function));
    await act(async () => result.current.hide());
    expect(remove).toHaveBeenCalledWith("keydown", expect.any(Function));
  });

  it("moves focus into the drawer when it opens and back to the button when it closes", async () => {
    const { result } = await renderHook(useDrawer, "/a");
    const button = document.createElement("button");
    const panel = document.createElement("aside");
    panel.tabIndex = -1;
    document.body.append(button, panel);
    result.current.button.current = button;
    result.current.panel.current = panel;
    await act(async () => result.current.show());
    expect(document.activeElement).toBe(panel);
    await act(async () => result.current.hide());
    expect(document.activeElement).toBe(button);
    button.remove();
    panel.remove();
  });
});
