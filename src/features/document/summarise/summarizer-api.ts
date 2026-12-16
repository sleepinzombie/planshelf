/**
 * @file The part of the browser's built-in Summarizer API that the app uses, with its own types so
 * no package is needed for them, and what to tell the reader when it fails. The model runs on the
 * reader's own device: nothing is sent to a server or to another service. Only some browsers have
 * it, so everything here has to cope with its absence.
 */

/** Whether the browser can summarise now, after a download, or not at all. */
export type Availability = "unavailable" | "downloadable" | "downloading" | "available";

/** What a summarizer is created with. The same options must be used to ask about availability. */
export type SummarizerOptions = {
  type: "key-points" | "tldr" | "teaser" | "headline";
  format: "plain-text" | "markdown";
  length: "short" | "medium" | "long";
  outputLanguage: string;
  expectedInputLanguages: string[];
  expectedContextLanguages: string[];
  sharedContext: string;
};

/** A summarizer that has been created, which holds the model in memory until it is destroyed. */
export type SummarizerInstance = {
  /** How many tokens one request may hold, or infinity when the browser sets no limit. */
  readonly inputQuota: number;
  /** Counts the tokens a text would use. */
  measureInputUsage: (text: string, options?: { signal?: AbortSignal }) => Promise<number>;
  /** Summarises a text. Rejects with a `QuotaExceededError` when the text is too large. */
  summarize: (text: string, options?: { signal?: AbortSignal }) => Promise<string>;
  /** Frees the model. */
  destroy: () => void;
};

/** The `Summarizer` object the browser puts on the page. */
export type SummarizerApi = {
  availability: (options?: Partial<SummarizerOptions>) => Promise<Availability>;
  create: (
    options?: Partial<SummarizerOptions> & {
      signal?: AbortSignal;
      /** Called with the object that reports the download. */
      monitor?: (monitor: EventTarget) => void;
    },
  ) => Promise<SummarizerInstance>;
};

/**
 * What the summaries are asked to be: a few plain lines for each part, in English. The language is
 * named because the browser asks for it, and because a model that is not told one may refuse
 * mixed input. A plan is written in English, and a browser that cannot do that says so through
 * `availability`, which is when the button is left out.
 */
export const SUMMARIZER_OPTIONS: SummarizerOptions = {
  type: "key-points",
  format: "plain-text",
  length: "medium",
  outputLanguage: "en",
  expectedInputLanguages: ["en"],
  expectedContextLanguages: ["en"],
  sharedContext: "This is a plan or a technical document. Keep names, numbers and decisions.",
};

/**
 * Finds the browser's Summarizer API.
 * @returns The API, or undefined when the browser has none, as on a server and in most browsers.
 * @example
 * if (summarizerApi()) { showTheButton(); }
 */
export const summarizerApi = (): SummarizerApi | undefined =>
  (globalThis as { Summarizer?: SummarizerApi }).Summarizer;

/**
 * Reads the name of a failure, which is how the API tells its kinds apart.
 * @param error - Whatever was thrown.
 * @returns The name, or an empty text when it has none.
 * @example
 * errorName(new DOMException("x", "NetworkError")); // "NetworkError"
 */
export const errorName = (error: unknown): string =>
  typeof error === "object" && error !== null && "name" in error ? String(error.name) : "";

/**
 * Says what went wrong in words for the reader. It never repeats the failure's own message, which
 * the browser writes and the app has not checked.
 * @param error - Whatever was thrown.
 * @returns A sentence.
 * @example
 * describeFailure(new DOMException("x", "NetworkError")); // "The model could not be downloaded..."
 */
export const describeFailure = (error: unknown): string => {
  switch (errorName(error)) {
    case "NotSupportedError":
      return "This browser cannot summarise this document on the device.";
    case "NetworkError":
      return "The model could not be downloaded. Check the connection and try again.";
    case "NotAllowedError":
      return "The browser needs a click to start the download. Press the button again.";
    case "QuotaExceededError":
      return "This document is too large for the model on this device.";
    default:
      return "Summarising failed on this device. Try again.";
  }
};
