// @vitest-environment happy-dom
/**
 * @file Tests for the editor's live preview: the first text is sent at once, typing is sent after a
 * pause and only the last text, a text that is back to what is shown is not sent again, an answer that
 * has been overtaken is ignored, and a failure keeps what is on the screen.
 */

import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderHook } from "@/test/render-hook";

import { previewMarkdown } from "./preview-action";
import { usePreview } from "./use-preview";

vi.mock("./preview-action", () => ({ previewMarkdown: vi.fn() }));

const preview = vi.mocked(previewMarkdown);

/**
 * Lets time pass and everything that was waiting for it run.
 * @param ms - How long.
 */
const pass = (ms: number): Promise<void> =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });

/**
 * Makes an answer that arrives when the test says so.
 * @returns The promise, and the way to settle it.
 */
const slow = () => {
  let resolve!: (content: string) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<string>((ok, no) => {
    resolve = ok;
    reject = no;
  });
  return { promise, resolve, reject };
};

beforeEach(() => {
  vi.useFakeTimers();
  preview.mockReset();
  preview.mockImplementation(async (body) => `rendered: ${body}` as never);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("usePreview", () => {
  it("has nothing before the first answer, and asks for the first text at once", async () => {
    const { result } = await renderHook(usePreview, "first");
    expect(result.current).toEqual({ content: null, failed: false });
    await pass(0);
    expect(preview).toHaveBeenCalledTimes(1);
    expect(preview).toHaveBeenCalledWith("first");
    expect(result.current).toEqual({ content: "rendered: first", failed: false });
  });

  it("waits for a pause in typing, and asks once for the last text", async () => {
    const { rerender } = await renderHook(usePreview, "a");
    await pass(0);
    preview.mockClear();
    await rerender("ab");
    await pass(300);
    await rerender("abc");
    await pass(300);
    await rerender("abcd");
    await pass(799);
    expect(preview).not.toHaveBeenCalled();
    await pass(1);
    expect(preview).toHaveBeenCalledTimes(1);
    expect(preview).toHaveBeenCalledWith("abcd");
  });

  it("does not ask again for the text that is already shown, such as after an undo", async () => {
    const { rerender, result } = await renderHook(usePreview, "a");
    await pass(0);
    preview.mockClear();
    await rerender("ab");
    await pass(300);
    await rerender("a");
    await pass(2000);
    expect(preview).not.toHaveBeenCalled();
    expect(result.current.content).toBe("rendered: a");
  });

  it("ignores an answer that a newer text has overtaken", async () => {
    const first = slow();
    preview.mockReturnValueOnce(first.promise as never);
    const { rerender, result } = await renderHook(usePreview, "old");
    await pass(0);
    await rerender("new");
    await pass(800);
    expect(result.current.content).toBe("rendered: new");
    await act(async () => first.resolve("rendered: old"));
    expect(result.current.content).toBe("rendered: new");
  });

  it("keeps what is on the screen and says so when the preview cannot be made, then recovers", async () => {
    const { rerender, result } = await renderHook(usePreview, "a");
    await pass(0);
    preview.mockRejectedValueOnce(new Error("down"));
    await rerender("ab");
    await pass(800);
    expect(result.current).toEqual({ content: "rendered: a", failed: true });
    await rerender("abc");
    await pass(800);
    expect(result.current).toEqual({ content: "rendered: abc", failed: false });
  });

  it("does not answer for a text after the hook is gone", async () => {
    const late = slow();
    preview.mockReturnValueOnce(late.promise as never);
    const { result, unmount } = await renderHook(usePreview, "a");
    await unmount();
    await act(async () => late.resolve("rendered: a"));
    expect(result.current.content).toBeNull();
  });
});
