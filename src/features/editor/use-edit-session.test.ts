// @vitest-environment happy-dom
/**
 * @file Tests for the session of the editor's forms: sending the form from a submit handler with the
 * button that was pressed, what the bar says in each state, a review that is hidden by an edit made
 * after it, and bringing a review or a notice into view when it arrives.
 */

import { act, type SubmitEvent } from "react";
import { describe, expect, it, vi } from "vitest";

import { renderHook } from "@/test/render-hook";

import { IDLE, type EditState } from "./edit-state";
import { useEditSession } from "./use-edit-session";

const REVIEW: EditState = { status: "review", diffs: [], warnings: [], defaultMessage: "Update" };
const FAILED: EditState = { status: "failed", reason: "conflict", problems: [], findings: [] };

type Action = (previous: EditState, form: FormData) => Promise<EditState>;

/**
 * Makes an action that answers with a state.
 * @param state - What it answers.
 * @returns The action, as a mock.
 */
const answering = (state: EditState) => vi.fn<Action>(async () => state);

/**
 * Makes the submit event a form sends when a button is pressed.
 * @param field - The one field the form holds.
 * @param submitter - The button that was pressed.
 * @param submitter.name - Its name.
 * @param submitter.value - Its value.
 * @returns The event, and the way to see whether its default was prevented.
 */
const submitEvent = (field: string, submitter: { name: string; value: string }) => {
  const form = document.createElement("form");
  const input = document.createElement("input");
  input.name = "body";
  input.value = field;
  const button = document.createElement("button");
  button.type = "submit";
  button.name = submitter.name;
  button.value = submitter.value;
  form.append(input, button);
  const preventDefault = vi.fn();
  const event = {
    preventDefault,
    currentTarget: form,
    nativeEvent: { submitter: button },
  } as unknown as SubmitEvent<HTMLFormElement>;
  return { event, preventDefault };
};

describe("useEditSession", () => {
  it("starts idle with nothing changed, and says there are changes when the draft differs", async () => {
    const action = answering(IDLE);
    const { result, rerender } = await renderHook(
      (draft: string) => useEditSession(action, draft),
      "a",
    );
    expect(result.current.state).toEqual(IDLE);
    expect(result.current.barState).toBe("unchanged");
    await rerender("b");
    expect(result.current.barState).toBe("changed");
    await rerender("a");
    expect(result.current.barState).toBe("unchanged");
  });

  it("sends the form from the submit handler with the pressed button, and keeps what comes back", async () => {
    const action = answering(REVIEW);
    const { result } = await renderHook((draft: string) => useEditSession(action, draft), "a");
    const { event, preventDefault } = submitEvent("text", { name: "intent", value: "review" });
    await act(async () => result.current.onSubmit(event));
    expect(preventDefault).toHaveBeenCalled();
    expect(action).toHaveBeenCalledTimes(1);
    const [previous, form] = action.mock.calls[0]!;
    expect(previous).toEqual(IDLE);
    expect(Object.fromEntries(form)).toEqual({ body: "text", intent: "review" });
    expect(result.current.state).toEqual(REVIEW);
  });

  it("says it is working while the action runs", async () => {
    let finish!: (state: EditState) => void;
    const action = vi.fn<Action>(() => new Promise<EditState>((resolve) => (finish = resolve)));
    const { result } = await renderHook((draft: string) => useEditSession(action, draft), "a");
    await act(async () =>
      result.current.onSubmit(submitEvent("x", { name: "intent", value: "save" }).event),
    );
    expect(result.current.pending).toBe(true);
    expect(result.current.barState).toBe("pending");
    await act(async () => finish(FAILED));
    expect(result.current.pending).toBe(false);
    expect(result.current.barState).toBe("failed");
  });

  it("shows a review only for the draft it was made of, and hides it once the draft changes", async () => {
    const action = answering(REVIEW);
    const { result, rerender } = await renderHook(
      (draft: string) => useEditSession(action, draft),
      "a",
    );
    await rerender("b");
    await act(async () =>
      result.current.onSubmit(submitEvent("b", { name: "intent", value: "review" }).event),
    );
    expect(result.current.reviewing).toBe(false);
    await act(async () => result.current.noteReview());
    expect(result.current.reviewing).toBe(true);
    expect(result.current.barState).toBe("reviewing");
    await rerender("bc");
    expect(result.current.reviewing).toBe(false);
    expect(result.current.barState).toBe("changed");
    await rerender("b");
    expect(result.current.reviewing).toBe(true);
  });

  it("brings a review or a notice into view when it arrives, and not the idle state", async () => {
    const action = answering(FAILED);
    const { result } = await renderHook((draft: string) => useEditSession(action, draft), "a");
    const scrollIntoView = vi.fn();
    result.current.results.current = { scrollIntoView } as unknown as HTMLDivElement;
    expect(scrollIntoView).not.toHaveBeenCalled();
    await act(async () =>
      result.current.onSubmit(submitEvent("a", { name: "intent", value: "save" }).event),
    );
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "start", behavior: "smooth" });
  });
});
