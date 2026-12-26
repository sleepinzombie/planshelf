// @vitest-environment happy-dom
/**
 * @file Tests for opening the command palette: with Cmd+K or Ctrl+K, which also close it, and with
 * the event the sidebar sends.
 */

import { act } from "react";
import { describe, expect, it, vi } from "vitest";

import { renderHook } from "@/test/render-hook";

import { OPEN_PALETTE, usePaletteDialog } from "./use-palette-dialog";

vi.mock("next/navigation", () => ({
  /**
   * Stands in for the router, which only exists inside a running app.
   * @returns A router that goes nowhere.
   */
  useRouter: () => ({ push: vi.fn() }),
}));

/**
 * Runs the hook with a dialog in the page.
 * @returns The dialog and the way to take the hook and the dialog away.
 */
const renderPalette = async () => {
  const { result, unmount } = await renderHook(usePaletteDialog, undefined);
  const dialog = document.createElement("dialog");
  document.body.append(dialog);
  result.current.dialog.current = dialog;
  return {
    dialog,
    /**
     * Takes both away.
     * @returns Resolves once React has finished.
     */
    remove: async () => {
      await unmount();
      dialog.remove();
    },
  };
};

/**
 * Presses a key in the page.
 * @param init - The key and the modifiers held with it.
 * @returns The event, to see whether the browser was stopped from acting on it.
 */
const press = async (init: KeyboardEventInit): Promise<KeyboardEvent> => {
  const event = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init });
  await act(async () => void document.body.dispatchEvent(event));
  return event;
};

describe("usePaletteDialog", () => {
  it.each([
    ["Cmd", { metaKey: true }],
    ["Ctrl", { ctrlKey: true }],
  ])("opens and closes with %s+K, and keeps the browser out of it", async (_name, modifier) => {
    const { dialog, remove } = await renderPalette();
    const opening = await press({ key: "k", ...modifier });
    expect(dialog.open).toBe(true);
    expect(opening.defaultPrevented).toBe(true);
    await press({ key: "K", ...modifier });
    expect(dialog.open).toBe(false);
    await remove();
  });

  it("leaves a plain K alone", async () => {
    const { dialog, remove } = await renderPalette();
    const event = await press({ key: "k" });
    expect(dialog.open).toBe(false);
    expect(event.defaultPrevented).toBe(false);
    await remove();
  });

  it("opens when the sidebar asks, and stops listening when it is gone", async () => {
    const { dialog, remove } = await renderPalette();
    await act(async () => void window.dispatchEvent(new Event(OPEN_PALETTE)));
    expect(dialog.open).toBe(true);
    await remove();
    dialog.close();
    window.dispatchEvent(new Event(OPEN_PALETTE));
    expect(dialog.open).toBe(false);
  });
});
