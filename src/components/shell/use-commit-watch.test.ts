// @vitest-environment happy-dom

/**
 * @file Tests for the watch for a newer commit: when it asks, and which answers count.
 */

import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_WATCH_EVERY } from "@/lib/preferences/watch";
import { renderHook } from "@/test/render-hook";

import { useCommitWatch } from "./use-commit-watch";

const CHECK_EVERY = DEFAULT_WATCH_EVERY * 1000;

const request = vi.fn();
let head = "one";
let visibility: DocumentVisibilityState = "visible";
let unmount: (() => Promise<void>) | undefined;

/**
 * Runs the hook, and remembers to take it away, so its listeners do not outlive the test.
 * @param sha - The commit on screen.
 * @returns The rendered hook.
 */
const watch = async (sha: string | null) => {
  const rendered = await renderHook(useCommitWatch, sha);
  unmount = rendered.unmount;
  return rendered;
};

/**
 * Lets the time between two checks pass.
 * @returns Resolves once the answer has been taken in.
 */
const tick = (): Promise<void> =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(CHECK_EVERY);
  });

beforeEach(() => {
  vi.useFakeTimers();
  head = "one";
  visibility = "visible";
  request.mockReset().mockImplementation(async () => Response.json({ sha: head }));
  vi.stubGlobal("fetch", request);
  vi.spyOn(document, "visibilityState", "get").mockImplementation(() => visibility);
});

afterEach(async () => {
  await unmount?.();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("useCommitWatch", () => {
  it("reports a commit newer than the one on screen, until the page is rendered at it", async () => {
    const { result, rerender } = await watch("one");
    await tick();
    expect(result.current).toBeNull();

    head = "two";
    await tick();
    expect(result.current).toBe("two");

    await rerender("two");
    expect(result.current).toBeNull();
  });

  it("does not report an answer from before the page was rendered again", async () => {
    const { result, rerender } = await watch("one");
    await tick();
    await rerender("two");

    expect(result.current).toBeNull();
  });

  it("asks nothing from a hidden tab, and asks as soon as it is returned to", async () => {
    visibility = "hidden";
    const { result } = await watch("one");
    await tick();
    expect(request).not.toHaveBeenCalled();

    head = "two";
    visibility = "visible";
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(result.current).toBe("two");
  });

  it("waits as long as the viewer chose between checks", async () => {
    const rendered = await renderHook((sha: string) => useCommitWatch(sha, 300), "one");
    unmount = rendered.unmount;
    await tick();
    expect(request).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300_000 - CHECK_EVERY);
    });
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("asks nothing when there is nothing to watch", async () => {
    await watch(null);
    await tick();
    await act(async () => {
      window.dispatchEvent(new Event("focus"));
    });

    expect(request).not.toHaveBeenCalled();
  });
});
