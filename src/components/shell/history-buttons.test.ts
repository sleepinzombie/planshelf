/**
 * @file Tests for the Back and Forward buttons in the header, with the page the reader is on set
 * by the test.
 */

import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { current } from "@/test/next-navigation";
import { html } from "@/test/render";

import { HistoryButtons, subscribe } from "./history-buttons";

vi.mock("next/navigation", async (importOriginal) =>
  (await import("@/test/next-navigation")).navigationMock(
    await importOriginal<typeof import("next/navigation")>(),
  ),
);

describe("HistoryButtons", () => {
  /**
   * Renders the buttons on a page.
   * @param path - The page's path.
   * @returns The HTML.
   */
  const on = (path: string): string => {
    current.path = path;
    try {
      return html(createElement(HistoryButtons));
    } finally {
      current.path = null;
    }
  };

  it("is a link to the page one step up that says where it goes, so it works without a script", () => {
    const doc = on("/view/plans/example-project/a.md");
    const history = on("/history/plans/example-project/a.md");

    /**
     * Checks that the page has a link to an address with a label, whatever order its attributes are in.
     * @param markup - The HTML.
     * @param href - Where the link goes.
     * @param label - What the link is called.
     * @returns Whether it is there.
     */
    const goesTo = (markup: string, href: string, label: string): boolean =>
      markup
        .split("<a ")
        .some((tag) => tag.includes(`href="${href}"`) && tag.includes(`aria-label="${label}"`));

    expect(goesTo(doc, "/entries?project=example-project", "Back to example-project")).toBe(true);
    expect(goesTo(history, "/view/plans/example-project/a.md", "Back to a.md")).toBe(true);
    expect(goesTo(on("/entries"), "/", "Back to Dashboard")).toBe(true);
  });

  it("has nothing to go back to on the dashboard before the browser says there is history", () => {
    const out = on("/");

    expect(out).not.toContain("<a ");
    expect(out).toMatch(/<button [^>]*aria-label="Back"[^>]*aria-disabled="true"/);
  });

  it("has a Forward button that is disabled until there is somewhere to go forward to, and is left out on a phone", () => {
    const out = on("/entries");

    expect(out).toMatch(/<button [^>]*aria-label="Forward"[^>]*aria-disabled="true"/);
    expect(out).toContain('class="hidden sm:contents"');
  });
});

describe("subscribe", () => {
  /**
   * Puts a stand-in for the Navigation API on the window, which tests run without.
   * @returns A function that fires the event, as the browser does when the history changes.
   */
  const withNavigation = (): (() => void) => {
    const listeners = new Set<() => void>();
    vi.stubGlobal("window", {
      navigation: {
        /**
         * Records a listener.
         * @param _type - The event name, which is not needed here.
         * @param listener - The listener.
         * @returns Nothing that matters to the caller.
         */
        addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
        /**
         * Forgets a listener.
         * @param _type - The event name, which is not needed here.
         * @param listener - The listener.
         * @returns Nothing that matters to the caller.
         */
        removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
      },
    });
    return () => listeners.forEach((listener) => listener());
  };

  afterEach(() => vi.unstubAllGlobals());

  it("does not tell React about a change until the code that caused it has finished", async () => {
    const fire = withNavigation();
    const notify = vi.fn();
    subscribe(notify);

    fire();

    expect(notify).not.toHaveBeenCalled();
    await Promise.resolve();
    expect(notify).toHaveBeenCalledTimes(1);
  });

  it("says nothing about a change that was reported before it stopped listening", async () => {
    const fire = withNavigation();
    const notify = vi.fn();
    const stop = subscribe(notify);

    fire();
    stop();
    await Promise.resolve();
    fire();
    await Promise.resolve();

    expect(notify).not.toHaveBeenCalled();
  });

  it("does nothing in a browser without the Navigation API", () => {
    vi.stubGlobal("window", {});

    expect(() => subscribe(vi.fn())()).not.toThrow();
  });
});
