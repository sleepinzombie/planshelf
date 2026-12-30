/**
 * @file The section about editing: an editor in a terminal, and a plan's text beside the preview
 * the app's own Markdown component renders from it.
 */

import type { ReactElement, ReactNode } from "react";

import { Markdown } from "@/components/markdown/markdown";

import { EDITOR_TEXT } from "./samples";
import { SplitSection, type RawLine } from "./split-section";
import { CARD_LIGHT } from "./styles";

const EDITOR: readonly RawLine[] = [
  { text: "$ vim .", tone: "command" },
  ...Array.from({ length: 11 }, (): RawLine => ({ text: "~", tone: "dim" })),
  { text: ":wq", tone: "command" },
];

/**
 * One of the editor's two panes.
 * @param props - The component's props.
 * @param props.label - What the pane is.
 * @param props.children - What it holds.
 * @returns The pane.
 */
const Pane = ({ label, children }: { label: string; children: ReactNode }): ReactElement => (
  <div className={`${CARD_LIGHT} overflow-hidden`}>
    <p className="border-b border-line px-5 py-2.5 text-xs text-muted">{label}</p>
    <div className="p-5">{children}</div>
  </div>
);

/**
 * Renders the section.
 * @returns The section.
 */
export const EditingDemo = (): ReactElement => (
  <SplitSection
    split={13}
    lines={EDITOR}
    label="Editing"
    title="Write it here too, and it still lands as a commit."
    summary="Edit with a live preview, review the change, then save. One save is one commit, made with your own token, with the index updated to match."
  >
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <Pane label="Text">
        <pre className="font-mono text-xs leading-6 whitespace-pre-wrap">{EDITOR_TEXT}</pre>
      </Pane>
      <Pane label="Preview">
        <Markdown source={EDITOR_TEXT} />
      </Pane>
    </div>
  </SplitSection>
);
