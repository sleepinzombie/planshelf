/**
 * @file Tests for the list of mentioned pull requests and issues with what GitHub said about them:
 * titles and states as plain text, GitHub's state over the log's marker, today's row for what GitHub
 * did not answer for, and a streamed answer that never changes what is shown first.
 */

import { createElement } from "react";
import { renderToReadableStream } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { ReferenceDetail } from "@/lib/github/reference-details";
import type { ReferenceRow } from "@/lib/markdown/reference-rows";
import { html } from "@/test/render";

import { ReferencedLinks } from "./referenced-links";

const REPO = "example-owner/example-repo";

/**
 * Builds a row.
 * @param number - The reference's number.
 * @param merged - Whether the log says it merged.
 * @returns The row.
 */
const row = (number: number, merged = false): ReferenceRow => ({
  reference: { repo: REPO, number },
  count: 2,
  first: "2026-01-02",
  last: "2026-01-09",
  merged,
});

/**
 * Builds what GitHub said.
 * @param entries - The details, by reference number.
 * @returns The map the card takes.
 */
const said = (entries: Record<number, ReferenceDetail>): Map<string, ReferenceDetail> =>
  new Map(Object.entries(entries).map(([number, detail]) => [`${REPO}#${number}`, detail]));

/**
 * Removes the comments the streaming renderer puts between neighbouring pieces of text, so a
 * test can read the text as a person would.
 * @param markup - The HTML.
 * @returns The HTML without those comments.
 */
const text = (markup: string): string => markup.replaceAll("<!-- -->", "");

/**
 * Renders a card all the way, waiting for anything it streams.
 * @param element - The element to render.
 * @returns The HTML of the whole response.
 */
const streamed = async (element: ReturnType<typeof createElement>): Promise<string> => {
  const stream = await renderToReadableStream(element);
  await stream.allReady;
  return text(await new Response(stream).text());
};

/**
 * Renders a card and reads only what is sent first, as a browser would see it before the answer.
 * @param element - The element to render.
 * @returns The first chunk of the response.
 */
const firstChunk = async (element: ReturnType<typeof createElement>): Promise<string> => {
  const reader = (await renderToReadableStream(element)).getReader();
  const { value } = await reader.read();
  await reader.cancel();
  return text(new TextDecoder().decode(value));
};

describe("ReferencedLinks with details", () => {
  it("shows a title and a state for what GitHub answered for", () => {
    const out = html(
      createElement(ReferencedLinks, {
        rows: [row(1), row(2), row(3), row(4), row(5)],
        details: said({
          1: { title: "Add retries", state: "open" },
          2: { title: "Rework the queue", state: "draft" },
          3: { title: "Fix the leak", state: "merged" },
          4: { title: "Drop the cache", state: "closed" },
          5: { title: "Old idea", state: "not-planned" },
        }),
      }),
    );

    for (const text of [
      "Add retries",
      "Rework the queue",
      "Fix the leak",
      "Drop the cache",
      "Old idea",
    ]) {
      expect(out).toContain(text);
    }
    for (const label of ["Open", "Draft", "Merged", "Closed", "Closed as not planned"]) {
      expect(out).toContain(`>${label}</span>`);
    }
  });

  it("keeps today's row for a reference GitHub did not answer for, with the log's marker", () => {
    const out = html(
      createElement(ReferencedLinks, {
        rows: [row(1), row(2, true)],
        details: said({ 1: { title: "Add retries", state: "open" } }),
      }),
    );

    expect(out).toContain("Add retries");
    expect(out).toMatch(new RegExp(`${REPO}#2</a>(?:(?!<li).)*Merged`));
    expect(out).toContain("2 mentions");
  });

  it("puts GitHub's state in place of the marker read from the log", () => {
    const out = html(
      createElement(ReferencedLinks, {
        rows: [row(1, true)],
        details: said({ 1: { title: "Still open", state: "open" } }),
      }),
    );

    expect(out).toContain(">Open</span>");
    expect(out).not.toContain("Merged");
  });

  it("shows a title as plain text, never as markup or Markdown", () => {
    const out = html(
      createElement(ReferencedLinks, {
        rows: [row(1)],
        details: said({
          1: { title: "<img src=x onerror=alert(1)> [click](https://evil.example)", state: "open" },
        }),
      }),
    );

    expect(out).toContain("&lt;img src=x onerror=alert(1)&gt;");
    expect(out).toContain("[click](https://evil.example)");
    expect(out).not.toContain("<img");
    expect(out).not.toContain('href="https://evil.example"');
  });

  it("starts open when it is short, and closed when it would push the rest of the panel away", () => {
    const short = html(
      createElement(ReferencedLinks, { rows: [1, 2, 3, 4, 5].map((n) => row(n)) }),
    );
    const long = html(
      createElement(ReferencedLinks, { rows: [1, 2, 3, 4, 5, 6].map((n) => row(n)) }),
    );

    expect(short).toMatch(/<details [^>]*open=""/);
    expect(long).not.toMatch(/<details [^>]*open=""/);
  });

  it("draws nothing for a document with no reference", () => {
    expect(html(createElement(ReferencedLinks, { rows: [], details: said({}) }))).toBe("");
  });
});

describe("ReferencedLinks while the answer is on its way", () => {
  it("sends today's rows first, without waiting", async () => {
    const pending = new Promise<Map<string, ReferenceDetail>>(() => undefined);

    const out = await firstChunk(
      createElement(ReferencedLinks, { rows: [row(1, true)], details: pending }),
    );

    expect(out).toContain(`${REPO}#1`);
    expect(out).toContain("Merged");
    expect(out).toContain("2 mentions");
    expect(out).not.toContain("Add retries");
  });

  it("streams in the titles and states when the answer arrives, inside the same card", async () => {
    const answer = Promise.resolve(said({ 1: { title: "Add retries", state: "merged" } }));

    const out = await streamed(createElement(ReferencedLinks, { rows: [row(1)], details: answer }));

    expect(out).toContain("Add retries");
    expect(out.match(/<details /g)).toHaveLength(1);
  });

  it("leaves the rows as they were when the lookup found nothing", async () => {
    const plain = html(createElement(ReferencedLinks, { rows: [row(1, true)] }));
    const failed = await streamed(
      createElement(ReferencedLinks, { rows: [row(1, true)], details: Promise.resolve(new Map()) }),
    );

    expect(failed).toContain(`${REPO}#1`);
    expect(failed).toContain("Merged");
    expect(failed).not.toContain("<!--$!-->");
    expect(plain).toContain(`${REPO}#1`);
  });
});
