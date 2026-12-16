/**
 * @file The state of the on-device summary: whether the browser can make one, and the run that is
 * under way or finished. The browser's answer is only known in the browser, so nothing is decided
 * on the server and the page is the same for everyone until the answer arrives. Nothing is stored:
 * the summary lives in memory for the visit, and the model is freed as soon as a run ends.
 */

"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { BODY_SELECTOR, blocksOf, sectionsFromBlocks } from "./body-sections";
import { summariseSections, type Engine } from "./summarise";
import {
  SUMMARIZER_OPTIONS,
  describeFailure,
  summarizerApi,
  type Availability,
  type SummarizerApi,
  type SummarizerInstance,
} from "./summarizer-api";

/** What the current run is doing. */
export type Run =
  | { status: "idle" }
  | {
      status: "running";
      /** What is happening, in words the app wrote. */
      message: string;
      /** How far along it is, from 0 to 1, or null when that is not known. */
      fraction: number | null;
      /**
       * Whether the page is only waiting for the browser's model. Stopping then ends the wait and
       * not the browser's download, which the page has no way to stop.
       */
      waitingForModel: boolean;
    }
  | { status: "done"; summary: string }
  | { status: "failed"; message: string };

const DOWNLOADING = "Downloading the model, which is only needed once";

/**
 * Shows a download's progress as the browser reports it.
 * @param setRun - Sets what the panel shows.
 * @param monitor - What the browser reports the download through.
 */
const showDownload = (setRun: (run: Run) => void, monitor: EventTarget): void => {
  monitor.addEventListener("downloadprogress", (event) =>
    setRun({
      status: "running",
      message: DOWNLOADING,
      fraction: (event as ProgressEvent).loaded,
      waitingForModel: true,
    }),
  );
};

/**
 * Joins a download that is already running, to show its progress. A reload does not stop the
 * browser's download, but it does lose the progress bar. The summarizer that comes out of it is
 * freed at once, because nobody has asked for a summary. If the browser wants a click first, or
 * the download fails, nothing is said, and the button is still there to try again.
 * @param api - The browser's Summarizer.
 * @param signal - Stops the wait.
 * @param setRun - Sets what the panel shows.
 * @returns Whether the download finished.
 */
const joinDownload = async (
  api: SummarizerApi,
  signal: AbortSignal,
  setRun: (run: Run) => void,
): Promise<boolean> => {
  setRun({ status: "running", message: DOWNLOADING, fraction: null, waitingForModel: true });
  try {
    const joined = await api.create({
      ...SUMMARIZER_OPTIONS,
      signal,
      /**
       * Shows the download as it goes.
       * @param monitor - What the browser reports the download through.
       */
      monitor: (monitor) => {
        showDownload(setRun, monitor);
      },
    });
    joined.destroy();
    return true;
  } catch {
    return false;
  }
};

/**
 * Puts a summarizer behind the interface the passes use.
 * @param summarizer - A created summarizer.
 * @returns The engine.
 */
const engineFor = (summarizer: SummarizerInstance): Engine => ({
  quota: summarizer.inputQuota,
  /**
   * Counts the tokens a text would use.
   * @param text - The text.
   * @returns The count.
   */
  measure: (text) => summarizer.measureInputUsage(text),
  /**
   * Summarises a text.
   * @param text - The text.
   * @param signal - Stops the request.
   * @returns The summary.
   */
  summarize: (text, signal) => summarizer.summarize(text, { signal }),
});

/**
 * Creates a summarizer, summarises the document on the page and reports what happens. The model
 * is freed when the run ends, however it ends.
 * @param api - The browser's Summarizer.
 * @param body - The element that holds the rendered document.
 * @param abort - Stops the run.
 * @param setRun - Sets what the panel shows.
 * @param setAvailability - Records that the model is on the device once it has been created.
 * @returns Nothing, when the run has ended one way or another.
 */
const summariseDocument = async (
  api: SummarizerApi,
  body: Element,
  abort: AbortController,
  setRun: (run: Run) => void,
  setAvailability: (availability: Availability) => void,
): Promise<void> => {
  setRun({ status: "running", message: "Getting ready", fraction: null, waitingForModel: true });
  let summarizer: SummarizerInstance | undefined;
  try {
    summarizer = await api.create({
      ...SUMMARIZER_OPTIONS,
      signal: abort.signal,
      /**
       * Shows the download as it goes.
       * @param monitor - What the browser reports the download through.
       */
      monitor: (monitor) => {
        showDownload(setRun, monitor);
      },
    });
    setAvailability("available");
    const summary = await summariseSections(
      sectionsFromBlocks(blocksOf(body)),
      engineFor(summarizer),
      {
        signal: abort.signal,
        /**
         * Shows how many parts are done.
         * @param progress - How far along the work is.
         * @param progress.done - The requests that are finished.
         * @param progress.total - The requests expected in all.
         */
        onProgress: ({ done, total }) => {
          setRun({
            status: "running",
            message: `Summarised ${done} of ${total} parts`,
            fraction: done / total,
            waitingForModel: false,
          });
        },
      },
    );
    setRun(
      summary === ""
        ? { status: "failed", message: "There is no text on this page to summarise." }
        : { status: "done", summary },
    );
  } catch (error) {
    setRun(
      abort.signal.aborted
        ? { status: "idle" }
        : { status: "failed", message: describeFailure(error) },
    );
  } finally {
    summarizer?.destroy();
  }
};

/**
 * Follows the browser's summarizer for the document on the page.
 * @returns What the browser can do, the run, and what to do about it. The availability is null
 * until the browser has answered, and also when it has no summarizer at all.
 * @example
 * const { availability, run, start } = useSummariser();
 */
export const useSummariser = () => {
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [run, setRun] = useState<Run>({ status: "idle" });
  const controller = useRef<AbortController | null>(null);

  useEffect(() => {
    const api = summarizerApi();
    if (!api) {
      return undefined;
    }
    let current = true;
    const abort = new AbortController();
    controller.current = abort;
    api.availability(SUMMARIZER_OPTIONS).then(
      async (value) => {
        if (!current) {
          return;
        }
        setAvailability(value);
        if (value !== "downloading") {
          return;
        }
        const finished = await joinDownload(api, abort.signal, setRun);
        if (current) {
          setAvailability(finished ? "available" : value);
          setRun({ status: "idle" });
        }
      },
      () => undefined,
    );
    return () => {
      current = false;
      abort.abort();
      controller.current?.abort();
    };
  }, []);

  /**
   * Summarises the document on the page. It has to start from a click, because the browser asks for
   * one before it downloads its model.
   * @returns Nothing, when the run has ended one way or another.
   */
  const start = useCallback(async (): Promise<void> => {
    const api = summarizerApi();
    const body = document.querySelector(BODY_SELECTOR);
    if (!api || !body) {
      return;
    }
    controller.current?.abort();
    const abort = new AbortController();
    controller.current = abort;
    await summariseDocument(api, body, abort, setRun, setAvailability);
  }, []);

  /** Stops the run that is under way. */
  const cancel = useCallback((): void => controller.current?.abort(), []);
  /** Closes the summary or the message. */
  const dismiss = useCallback((): void => setRun({ status: "idle" }), []);

  return { availability, run, start, cancel, dismiss };
};
