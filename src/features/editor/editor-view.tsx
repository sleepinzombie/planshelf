/**
 * @file The editor page's content: a header, a notice when saving is switched off, and the form.
 * Everything that comes from the file is shown as text or goes through the Markdown pipeline.
 */

import type { ReactElement } from "react";

import { DocumentHeader } from "@/components/document/document-header";
import { CARD } from "@/components/ui/styles";
import type { Entry } from "@/lib/catalog/entries";
import { EDITABLE_KEYS } from "@/lib/authoring/fields";

import { EditorForm } from "./editor-form";
import { FieldGuide } from "./field-guide";

/**
 * Renders the editor.
 * @param props - The component's props.
 * @param props.entry - The entry being edited.
 * @param props.fields - The front matter values as written.
 * @param props.body - The text below the front matter.
 * @param props.sha - The commit the entry was read at.
 * @param props.canSave - Whether saving is set up on this deployment.
 * @returns The page's content.
 * @example
 * <EditorView entry={entry} fields={fields} body={body} sha={sha} canSave />
 */
export const EditorView = ({
  entry,
  fields,
  body,
  sha,
  canSave,
}: {
  entry: Entry;
  fields: Readonly<Record<string, string>>;
  body: string;
  sha: string;
  canSave: boolean;
}): ReactElement => (
  <div className="flex flex-col gap-3.5">
    <DocumentHeader title={entry.title} entry={entry}>
      <code className="text-xs break-all text-muted">{entry.path}</code>
      <p className="max-w-prose text-sm text-muted">
        The path, the project and the created date stay as they are, and the updated date is set
        when you save. Saving makes one commit on the repository&apos;s main branch.
      </p>
    </DocumentHeader>
    {!canSave && (
      <p role="status" className={`${CARD} text-sm`}>
        Saving is switched off on this deployment, because the commit author or the time zone is not
        set. You can look around, but nothing can be saved.
      </p>
    )}
    <FieldGuide type={entry.type} />
    <EditorForm
      type={entry.type}
      path={entry.path}
      base={sha}
      keys={EDITABLE_KEYS[entry.type]}
      fields={fields}
      body={body}
      canSave={canSave}
    />
  </div>
);
