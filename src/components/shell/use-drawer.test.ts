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
let wide: EventTarget & { matches: boolean };

beforeEach(() => {
  wide = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal("matchMedia", () => wide);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/**
 * Says the window has become wide or narrow.
 * @param matches - Whether it is wide now.
 * @returns Resolves once React has finished.
 */
const resize = (matches: boolean) =>
  act(async () => {
    wide.matches = matches;
    wide.dispatchEvent(new Event("change"));
  });

/**
 * Presses a key, which travels up to the window as a real one does.
 * @param key - The key.
 * @param target - Where it is pressed.
 * @returns The event, to see whether the browser was stopped from acting on it.
 */
const press = async (key: string, target: EventTarget = document.body): Promise<KeyboardEvent> => {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
  await act(async () => void target.dispatchEvent(event));
  return event;
};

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
    await press("Enter");
    expect(result.current.open).toBe(true);
    await press("Escape");
    expect(result.current.open).toBe(false);
  });

  it("closes on Escape from a field, and leaves the key to the browser", async () => {
    const { result } = await renderHook(useDrawer, "/a");
    const field = document.createElement("input");
    document.body.append(field);
    await act(async () => result.current.show());
    const event = await press("Escape", field);
    expect(result.current.open).toBe(false);
    expect(event.defaultPrevented).toBe(false);
    field.remove();
  });

  it("closes when the window becomes wide enough to show the sidebar for good, and not when it narrows", async () => {
    const { result } = await renderHook(useDrawer, "/a");
    await act(async () => result.current.show());
    await resize(false);
    expect(result.current.open).toBe(true);
    await resize(true);
    expect(result.current.open).toBe(false);
  });

  it("stops listening for Escape once it is closed", async () => {
    const add = vi.spyOn(window, "addEventListener");
    const remove = vi.spyOn(window, "removeEventListener");
    const { result } = await renderHook(useDrawer, "/a");
    await act(async () => result.current.show());
    expect(add).toHaveBeenCalledWith("keydown", expect.any(Function), expect.anything());
    await act(async () => result.current.hide());
    expect(remove).toHaveBeenCalledWith("keydown", expect.any(Function), expect.anything());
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
