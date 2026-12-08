/**
 * @file What shows while a page reads the repository: grey shapes about the size of a page's
 * header, its cards and its text, so the page does not jump when the content arrives. The first
 * read after a change fetches every file that changed, which can take a moment. A screen reader
 * hears a short message instead of the shapes.
 */

/**
 * Renders the waiting state.
 * @returns The shapes and a message for a screen reader.
 */
const Loading = () => (
  <div role="status" className="flex flex-col gap-8">
    <span className="sr-only">Reading the repository...</span>
    <div aria-hidden="true" className="flex flex-col gap-3">
      <div className="h-8 w-64 max-w-full animate-pulse rounded-lg bg-raised" />
      <div className="h-4 w-80 max-w-full animate-pulse rounded-md bg-raised" />
    </div>
    <div aria-hidden="true" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {[0, 1, 2, 3].map((card) => (
        <div key={card} className="h-24 animate-pulse rounded-2xl border border-line bg-surface" />
      ))}
    </div>
    <div aria-hidden="true" className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-3">
        {[0, 1].map((card) => (
          <div
            key={card}
            className="h-36 animate-pulse rounded-2xl border border-line bg-surface"
          />
        ))}
      </div>
      <div className="h-48 animate-pulse rounded-2xl border border-line bg-surface" />
    </div>
  </div>
);

export default Loading;
