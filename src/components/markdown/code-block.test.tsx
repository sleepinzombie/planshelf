// @vitest-environment happy-dom
/**
 * @file Tests for a code block's copy button: it copies exactly what is shown, says so for a moment,
 * and says nothing when the browser refuses.
 */

import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderElement } from "@/test/render-element";

import { CodeBlock } from "./code-block";

const writeText = vi.fn<(text: string) => Promise<void>>();

/**
 * Draws a block and finds its button.
 * @returns The button and the way to take the block away.
 */
const renderBlock = async () => {
  const { container, unmount } = await renderElement(
    <CodeBlock>
      <code>const a = 1;</code>
    </CodeBlock>,
  );
  return { button: container.querySelector("button")!, unmount };
};

beforeEach(() => {
  vi.useFakeTimers();
  writeText.mockReset().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { clipboard: { writeText } });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("CodeBlock's copy button", () => {
  it("copies the block's text and says so for a moment", async () => {
    const { button, unmount } = await renderBlock();
    await act(async () => button.click());
    expect(writeText).toHaveBeenCalledWith("const a = 1;");
    expect(button.textContent).toBe("Copied");
    await act(async () => void (await vi.advanceTimersByTimeAsync(1499)));
    expect(button.textContent).toBe("Copied");
    await act(async () => void (await vi.advanceTimersByTimeAsync(1)));
    expect(button.textContent).toBe("Copy");
    await unmount();
  });

  it("does not say it copied when the browser refuses", async () => {
    writeText.mockRejectedValue(new Error("denied"));
    const { button, unmount } = await renderBlock();
    await act(async () => button.click());
    expect(button.textContent).toBe("Copy");
    await unmount();
  });
});
