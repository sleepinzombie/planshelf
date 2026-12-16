/**
 * @file Summarises a document that is longer than the on-device model can read at once. The text is
 * cut into pieces that fit, each piece is summarised, and the summaries are summarised again until
 * they fit in one request. It works against a small engine instead of the browser's API, so it can
 * be tested with a stand-in. The model's room is counted in tokens, which only the browser can
 * measure, so the size of a piece is worked out from how many characters a token is worth in this
 * very text, kept well below the limit, and a request that is still too large is halved and tried
 * again.
 */

import { errorName } from "./summarizer-api";

/** One part of a document. */
export type SourceSection = {
  /** The heading, or an empty text for what comes before the first heading. */
  title: string;
  /** The section's text. */
  text: string;
};

/** What the summaries are made with. */
export type Engine = {
  /** How many tokens one request may hold. Infinity when the model has no limit. */
  quota: number;
  /** Counts the tokens a text would use. */
  measure: (text: string) => Promise<number>;
  /** Summarises a text, and rejects with a `QuotaExceededError` when it is too large. */
  summarize: (text: string, signal?: AbortSignal) => Promise<string>;
};

/** How far along the work is. The total can grow when the summaries are still too long. */
export type Progress = {
  /** How many requests are finished. */
  done: number;
  /** How many are expected in all. */
  total: number;
};

// A piece is kept to this share of the limit, because the instructions and the shared context use
// some of it, and the count of characters per token is only an estimate.
const SAFETY = 0.6;
const MIN_CHARS = 400;
// The summaries of the summaries are made at most this many times before the rest is handed back as
// it is, so a model that does not shorten its input cannot keep the work going.
const MAX_ROUNDS = 4;
const MAX_HALVINGS = 4;
// Sections are separated by a blank line and the lines inside one by a single break, so cutting at
// the first kind of break first keeps sections together, and the others only split what is left.
const SEPARATORS = ["\n\n", "\n", ". ", " "];

/**
 * Takes a section's text with its heading.
 * @param section - A section.
 * @returns The heading on its own line above the text.
 */
const sectionText = (section: SourceSection): string =>
  section.title === "" ? section.text : `${section.title}\n${section.text}`;

/**
 * Cuts a text into pieces no longer than a limit, at the largest kind of break that works, and
 * packs the parts of each break into as few pieces as fit.
 * @param text - The text.
 * @param max - The most characters in a piece.
 * @param separators - The breaks to try, from the largest to the smallest.
 * @returns The pieces, which put back together with their breaks are the text.
 * @example
 * splitToFit("one\n\ntwo\n\nthree", 9); // ["one\n\ntwo", "three"]
 */
export const splitToFit = (text: string, max: number, separators = SEPARATORS): string[] => {
  if (text.length <= max) {
    return [text];
  }
  const [separator, ...rest] = separators;
  if (separator === undefined) {
    return Array.from({ length: Math.ceil(text.length / max) }, (_, index) =>
      text.slice(index * max, (index + 1) * max),
    );
  }
  const pieces: string[] = [];
  let current = "";
  for (const part of text.split(separator)) {
    const joined = current === "" ? part : `${current}${separator}${part}`;
    if (joined.length <= max) {
      current = joined;
      continue;
    }
    if (current !== "") {
      pieces.push(current);
    }
    current = "";
    if (part.length > max) {
      pieces.push(...splitToFit(part, max, rest));
    } else {
      current = part;
    }
  }
  return current === "" ? pieces : [...pieces, current];
};

/**
 * Works out how many characters one request may hold, from how many a token is worth in this text.
 * @param text - The whole document.
 * @param engine - The engine to measure with.
 * @returns The characters, or infinity when the model has no limit.
 */
const budgetFor = async (text: string, engine: Engine): Promise<number> => {
  if (!Number.isFinite(engine.quota)) {
    return Infinity;
  }
  const tokens = await engine.measure(text).catch(() => 0);
  const perToken = tokens > 0 ? Math.min(8, Math.max(1.5, text.length / tokens)) : 3;
  return Math.max(MIN_CHARS, Math.floor(engine.quota * perToken * SAFETY));
};

/**
 * Summarises a document that may be longer than one request can hold.
 * @param sections - The document's sections, in order.
 * @param engine - What the summaries are made with.
 * @param options - How to run.
 * @param options.signal - Stops the work, which then rejects with the signal's reason.
 * @param options.onProgress - Called after each request.
 * @returns The summary, or an empty text when there is nothing to summarise.
 * @throws {Error} What the engine throws, apart from a request that is too large and can be halved.
 * @example
 * const summary = await summariseSections(sections, engine, { onProgress: show });
 */
export const summariseSections = async (
  sections: readonly SourceSection[],
  engine: Engine,
  options: { signal?: AbortSignal; onProgress?: (progress: Progress) => void } = {},
): Promise<string> => {
  const document = sections
    .filter((section) => section.text.trim() !== "")
    .map(sectionText)
    .join("\n\n");
  if (document.trim() === "") {
    return "";
  }
  let done = 0;
  let total = 1;

  /**
   * Summarises one piece. A piece the model finds too large is halved, each half is summarised and
   * the two summaries are summarised together.
   * @param text - The piece.
   * @param halvings - How many times it has been halved to get here.
   * @returns The summary.
   */
  const summarise = async (text: string, halvings = 0): Promise<string> => {
    options.signal?.throwIfAborted();
    try {
      return await engine.summarize(text, options.signal);
    } catch (error) {
      if (
        errorName(error) !== "QuotaExceededError" ||
        halvings >= MAX_HALVINGS ||
        text.length < MIN_CHARS * 2
      ) {
        throw error;
      }
      const halves: string[] = [];
      for (const half of splitToFit(text, Math.ceil(text.length / 2))) {
        halves.push(await summarise(half, halvings + 1));
      }
      return summarise(halves.join("\n\n"), halvings + 1);
    }
  };

  /**
   * Summarises each piece in turn, one at a time because the model handles one request at once.
   * @param pieces - The pieces.
   * @returns Their summaries, in order.
   */
  const summariseAll = async (pieces: readonly string[]): Promise<string[]> => {
    const summaries: string[] = [];
    for (const piece of pieces) {
      summaries.push(await summarise(piece));
      done += 1;
      options.onProgress?.({ done, total });
    }
    return summaries;
  };

  const budget = await budgetFor(document, engine);
  const pieces = splitToFit(document, budget);
  total = pieces.length > 1 ? pieces.length + 1 : 1;
  if (pieces.length === 1) {
    return (await summariseAll(pieces))[0] ?? "";
  }
  let summaries = await summariseAll(pieces);
  for (let round = 0; round < MAX_ROUNDS; round += 1) {
    const joined = summaries.join("\n\n");
    const groups = splitToFit(joined, budget);
    if (groups.length === 1) {
      return (await summariseAll(groups))[0] ?? "";
    }
    total += groups.length;
    summaries = await summariseAll(groups);
  }
  return summaries.join("\n\n");
};
