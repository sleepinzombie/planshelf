// @vitest-environment happy-dom
/**
 * @file Tests for the hook behind the on-device summary: what it makes of a browser with no
 * Summarizer, one that has the model, one that is downloading it and one that is not allowed to
 * yet, and the run it follows from a click to a summary, a failure or a cancel, with the model freed
 * however the run ends. The browser's Summarizer is a made-up object.
 */

import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderHook } from "@/test/render-hook";

import type { Availability, SummarizerApi, SummarizerInstance } from "./summarizer-api";
import { useSummariser } from "./use-summariser";

/**
 * Makes a summarizer whose requests answer at once, unless the test says otherwise.
 * @param overrides - What differs from a summarizer that answers "A summary." to everything.
 * @returns The summarizer, and the mock that records it being freed.
 */
const instance = (overrides: Partial<SummarizerInstance> = {}) => {
  const destroy = vi.fn();
  const made: SummarizerInstance = {
    inputQuota: 100_000,
    measureInputUsage: vi.fn().mockResolvedValue(100),
    summarize: vi.fn().mockResolvedValue("A summary."),
    destroy,
    ...overrides,
  };
  return { made, destroy };
};

/**
 * Makes an answer that arrives when the test says so.
 * @returns The promise, and the way to settle it.
 */
const deferred = <T>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((ok) => {
    resolve = ok;
  });
  return { promise, resolve };
};

/**
 * Makes a request that waits until it is cancelled, and then fails the way the browser does.
 * @param _text - The text, which is not read.
 * @param options - The request's options.
 * @param options.signal - What cancels it.
 * @returns A promise that never resolves.
 */
const untilAborted = (_text: string, options?: { signal?: AbortSignal }): Promise<string> =>
  new Promise((_resolve, reject) => {
    options?.signal?.addEventListener("abort", () => reject(new DOMException("x", "AbortError")));
  });

/**
 * Puts a made-up Summarizer on the page.
 * @param api - What it does.
 * @returns The page's global, for the test to read calls from.
 */
const install = (api: SummarizerApi): SummarizerApi => {
  (globalThis as { Summarizer?: SummarizerApi }).Summarizer = api;
  return api;
};

/**
 * Puts a rendered document on the page for the summary to read.
 * @param html - The document's markup.
 */
const showDocument = (html: string): void => {
  document.body.innerHTML = `<div data-document-body><div class="markdown-body">${html}</div></div>`;
};

beforeEach(() => {
  showDocument("<h2>Plan</h2><p>Retries back off exponentially and stop after a day.</p>");
});

afterEach(() => {
  delete (globalThis as { Summarizer?: SummarizerApi }).Summarizer;
  document.body.innerHTML = "";
});

describe("a browser with no summarizer", () => {
  it("says nothing is known and does nothing when asked to start", async () => {
    const { result } = await renderHook(useSummariser, undefined);
    expect(result.current.availability).toBeNull();
    await act(async () => result.current.start());
    expect(result.current.run).toEqual({ status: "idle" });
  });
});

describe("what the browser says about the model", () => {
  it.each<Availability>(["available", "downloadable", "unavailable"])(
    "reports %s and stays idle",
    async (value) => {
      install({ availability: vi.fn().mockResolvedValue(value), create: vi.fn() });
      const { result } = await renderHook(useSummariser, undefined);
      expect(result.current.availability).toBe(value);
      expect(result.current.run).toEqual({ status: "idle" });
    },
  );

  it("does not report an answer that arrives after the page has gone", async () => {
    const answer = deferred<Availability>();
    install({ availability: vi.fn().mockReturnValue(answer.promise), create: vi.fn() });
    const { result, unmount } = await renderHook(useSummariser, undefined);
    await unmount();
    await act(async () => answer.resolve("available"));
    expect(result.current.availability).toBeNull();
  });

  it("follows a download that is already running, shows its progress and frees what it made", async () => {
    const { made, destroy } = instance();
    const monitor = new EventTarget();
    const creation = deferred<SummarizerInstance>();
    const create = vi.fn().mockReturnValue(creation.promise);
    install({ availability: vi.fn().mockResolvedValue("downloading"), create });
    const { result } = await renderHook(useSummariser, undefined);
    expect(result.current.availability).toBe("downloading");
    expect(result.current.run).toMatchObject({
      status: "running",
      waitingForModel: true,
      fraction: null,
    });
    await act(async () => {
      create.mock.calls[0]![0].monitor(monitor);
      monitor.dispatchEvent(Object.assign(new Event("downloadprogress"), { loaded: 0.5 }));
    });
    expect(result.current.run).toMatchObject({ status: "running", fraction: 0.5 });
    await act(async () => creation.resolve(made));
    expect(result.current.availability).toBe("available");
    expect(result.current.run).toEqual({ status: "idle" });
    expect(destroy).toHaveBeenCalledTimes(1);
  });

  it("stays quiet and keeps the button when the download cannot be joined", async () => {
    install({
      availability: vi.fn().mockResolvedValue("downloading"),
      create: vi.fn().mockRejectedValue(new DOMException("x", "NotAllowedError")),
    });
    const { result } = await renderHook(useSummariser, undefined);
    expect(result.current.availability).toBe("downloading");
    expect(result.current.run).toEqual({ status: "idle" });
  });
});

describe("a run", () => {
  it("goes from getting ready to a summary, marks the model as on the device and frees it", async () => {
    const { made, destroy } = instance();
    const creation = deferred<SummarizerInstance>();
    install({
      availability: vi.fn().mockResolvedValue("downloadable"),
      create: vi.fn().mockReturnValue(creation.promise),
    });
    const { result } = await renderHook(useSummariser, undefined);
    let started!: Promise<void>;
    await act(async () => {
      started = result.current.start();
    });
    expect(result.current.run).toMatchObject({ status: "running", message: "Getting ready" });
    await act(async () => {
      creation.resolve(made);
      await started;
    });
    expect(result.current.run).toEqual({ status: "done", summary: "A summary." });
    expect(result.current.availability).toBe("available");
    expect(destroy).toHaveBeenCalledTimes(1);
  });

  it("does not start when there is no document on the page", async () => {
    document.body.innerHTML = "";
    const create = vi.fn();
    install({ availability: vi.fn().mockResolvedValue("available"), create });
    const { result } = await renderHook(useSummariser, undefined);
    await act(async () => result.current.start());
    expect(create).not.toHaveBeenCalled();
    expect(result.current.run).toEqual({ status: "idle" });
  });

  it("says so when the page has no text, and still frees the model", async () => {
    showDocument("<p>   </p>");
    const { made, destroy } = instance();
    install({
      availability: vi.fn().mockResolvedValue("available"),
      create: vi.fn().mockResolvedValue(made),
    });
    const { result } = await renderHook(useSummariser, undefined);
    await act(async () => result.current.start());
    expect(result.current.run).toEqual({
      status: "failed",
      message: "There is no text on this page to summarise.",
    });
    expect(destroy).toHaveBeenCalledTimes(1);
  });

  it("says what went wrong in its own words, never the browser's, and frees the model", async () => {
    const { made, destroy } = instance({
      summarize: vi
        .fn()
        .mockRejectedValue(new DOMException("secret detail from the browser", "NotSupportedError")),
    });
    install({
      availability: vi.fn().mockResolvedValue("available"),
      create: vi.fn().mockResolvedValue(made),
    });
    const { result } = await renderHook(useSummariser, undefined);
    await act(async () => result.current.start());
    expect(result.current.run).toEqual({
      status: "failed",
      message: "This browser cannot summarise this document on the device.",
    });
    expect(JSON.stringify(result.current.run)).not.toContain("secret detail");
    expect(destroy).toHaveBeenCalledTimes(1);
  });

  it("says so when the model cannot be created, with nothing to free", async () => {
    install({
      availability: vi.fn().mockResolvedValue("downloadable"),
      create: vi.fn().mockRejectedValue(new DOMException("x", "NetworkError")),
    });
    const { result } = await renderHook(useSummariser, undefined);
    await act(async () => result.current.start());
    expect(result.current.run).toEqual({
      status: "failed",
      message: "The model could not be downloaded. Check the connection and try again.",
    });
  });

  it("goes back to idle, and frees the model, when the run is cancelled", async () => {
    const { made, destroy } = instance({ summarize: untilAborted });
    install({
      availability: vi.fn().mockResolvedValue("available"),
      create: vi.fn().mockResolvedValue(made),
    });
    const { result } = await renderHook(useSummariser, undefined);
    let started!: Promise<void>;
    await act(async () => {
      started = result.current.start();
    });
    await act(async () => result.current.cancel());
    await act(async () => started);
    expect(result.current.run).toEqual({ status: "idle" });
    expect(destroy).toHaveBeenCalledTimes(1);
  });

  it("closes a summary or a message when it is dismissed", async () => {
    const { made } = instance();
    install({
      availability: vi.fn().mockResolvedValue("available"),
      create: vi.fn().mockResolvedValue(made),
    });
    const { result } = await renderHook(useSummariser, undefined);
    await act(async () => result.current.start());
    expect(result.current.run.status).toBe("done");
    await act(async () => result.current.dismiss());
    expect(result.current.run).toEqual({ status: "idle" });
  });
});
