/**
 * @file What shows while a page reads the repository. The first read after a change fetches every
 * file that changed, which can take a moment.
 */

/**
 * Renders the waiting state.
 * @returns A short message.
 */
const Loading = () => (
  <p role="status" className="text-zinc-600 dark:text-zinc-400">
    Reading the repository...
  </p>
);

export default Loading;
