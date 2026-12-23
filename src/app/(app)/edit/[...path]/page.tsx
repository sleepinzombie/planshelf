/**
 * @file The page that edits one plan or doc, at an address that mirrors its path in the
 * repository. The path from the address is only checked for its shape and compared with the files the
 * repository lists. It is never sent to GitHub, so it cannot be used to reach anything else.
 */

import { notFound } from "next/navigation";

import "@/components/markdown/highlight.css";
import "@/components/markdown/markdown.css";
import { RepositoryError } from "@/components/ui/repository-error";
import { EditorView } from "@/features/editor/editor-view";
import { loadEditor } from "@/features/editor/load-editor";
import { parseViewPath } from "@/lib/navigation/paths";

/**
 * Renders the editor, or a 404 when the repository has no such plan or doc.
 * @param props - Page props from Next.js.
 * @param props.params - The parts of the path after `/edit/`.
 * @returns The page's content.
 */
const Edit = async ({ params }: PageProps<"/edit/[...path]">) => {
  const path = parseViewPath((await params).path);
  if (path === null) {
    notFound();
  }
  const result = await loadEditor(path);
  if (result.status === "not-found") {
    notFound();
  }
  if (result.status === "error") {
    return <RepositoryError kind={result.kind} />;
  }
  if (result.status === "no-front-matter") {
    return (
      <p role="status" className="text-sm">
        This file has no front matter, so it cannot be edited here.
      </p>
    );
  }
  return (
    <EditorView
      entry={result.entry}
      fields={result.fields}
      body={result.body}
      sha={result.sha}
      canSave={result.canSave}
    />
  );
};

export default Edit;
