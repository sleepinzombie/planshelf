/**
 * @file The section about editing: an editor in a terminal, and a plan's text beside the preview
 * the app's own Markdown component renders from it.
 */

import type { ReactElement, ReactNode } from "react";

import { Markdown } from "@/components/markdown/markdown";

import { EDITOR_TEXT } from "./samples";
import { SectionIntro, SplitSection, type RawLine } from "./split-section";

const EDITOR: readonly RawLine[] = [
  { text: "$ vim .", tone: "command" },
  { text: "~", tone: "dim" },
  { text: "~", tone: "dim" },
];

/**
 * One of the editor's two panes.
 * @param props - The component's props.
 * @param props.label - What the pane is.
 * @param props.children - What it holds.
 * @returns The pane.
 */
const Pane = ({ label, children }: { label: string; children: ReactNode }): ReactElement => (
  <div className="overflow-hidden rounded-xl border border-line">
    <p className="border-b border-line px-4 py-2 text-sm text-muted">{label}</p>
    <div className="p-4">{children}</div>
  </div>
);

/**
 * Renders the section.
 * @returns The section.
 */
export const EditingDemo = (): ReactElement => (
  <SplitSection split={12} lines={EDITOR}>
    <SectionIntro title="Write it here too, and it still lands as a commit.">
      Edit with a live preview, review the change, then save. One save is one commit, made with your
      own token, with the index updated to match.
    </SectionIntro>
    <div className="mt-7 grid grid-cols-1 gap-3 xl:grid-cols-2">
      <Pane label="Text">
        <pre className="font-mono text-xs leading-6 whitespace-pre-wrap">{EDITOR_TEXT}</pre>
      </Pane>
      <Pane label="Preview">
        <Markdown source={EDITOR_TEXT} />
      </Pane>
    </div>
  </SplitSection>
);
