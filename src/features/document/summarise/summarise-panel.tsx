/**
 * @file The control that summarises the document with the browser's built-in AI model. It is left
 * out unless the browser can do it, which today means a computer with Chrome or Edge, and not a
 * phone, so everyone else sees the same page as before. The text is read on the reader's own
 * device and nothing is sent anywhere. What the model writes is shown as text, never as markup.
 */

"use client";

import type { ReactElement } from "react";

import { ProgressBar } from "@/components/ui/progress-bar";
import { BUTTON } from "@/components/ui/styles";
import { useElapsed } from "@/hooks/use-elapsed";

import { useSummariser } from "./use-summariser";

/** How long a wait with no sign of progress goes on before the panel says it is taking long, in milliseconds. */
const SLOW_AFTER = 45_000;

/**
 * Says what pressing the button will do, which depends on whether the model is on the device yet.
 * @param availability - What the browser said.
 * @returns A sentence.
 */
const hintFor = (availability: "downloadable" | "downloading" | "available"): string =>
  availability === "available"
    ? "Write a short summary of this document with the AI model in your browser. Nothing leaves this device."
    : availability === "downloading"
      ? "The browser is still downloading its AI model, and a reload hides its progress. Press the button, and the summary starts when the download is ready."
      : "Write a short summary with an AI model in your browser. The first time, the browser downloads the model, which is a few gigabytes. Nothing leaves this device.";

/**
 * Renders the control and the summary.
 * @returns The panel, or nothing when the browser cannot summarise.
 * @example
 * <SummarisePanel />
 */
export const SummarisePanel = (): ReactElement | null => {
  const { availability, run, start, cancel, dismiss } = useSummariser();
  const slow = useElapsed(run.status === "running" && run.fraction === null, SLOW_AFTER);
  if (availability === null || availability === "unavailable") {
    return null;
  }
  return (
    <section
      aria-label="Summary on this device"
      className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 text-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        {run.status === "running" ? (
          <>
            <p role="status" className="flex flex-wrap items-center gap-3 text-muted">
              {run.message}
              <ProgressBar value={run.fraction} label={run.message} />
            </p>
            <button type="button" onClick={cancel} className={BUTTON}>
              {run.waitingForModel ? "Stop waiting" : "Cancel"}
            </button>
          </>
        ) : (
          <>
            <p className="max-w-prose text-muted">{hintFor(availability)}</p>
            <button type="button" onClick={() => void start()} className={BUTTON}>
              {run.status === "done" ? "Summarise again" : "Summarise this document"}
            </button>
          </>
        )}
      </div>
      {slow && (
        <p className="text-xs text-muted">
          This is taking a while. If the bar does not fill, the browser&apos;s download may be
          stuck. You can check it at chrome://on-device-internals. Stopping here only stops this
          page from waiting, and the browser&apos;s download carries on until Chrome is quit.
        </p>
      )}
      {run.status === "failed" && (
        <p role="alert" className="flex flex-wrap items-center justify-between gap-3">
          <span>{run.message}</span>
          <button type="button" onClick={dismiss} className={BUTTON}>
            Close
          </button>
        </p>
      )}
      {run.status === "done" && (
        <div className="flex flex-col gap-3 border-t border-line pt-3">
          <p className="break-words whitespace-pre-line">{run.summary}</p>
          <p className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
            <span>
              Written by an AI model on this device from the text on this page. It may be wrong.
            </span>
            <button type="button" onClick={dismiss} className={BUTTON}>
              Close
            </button>
          </p>
        </div>
      )}
    </section>
  );
};
