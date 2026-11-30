/**
 * @file The home page. For now a placeholder that shows the app's name and nothing private.
 */

/**
 * Renders the placeholder home page.
 * @returns The page's main content.
 */
const Home = () => (
  <main className="flex flex-1 flex-col items-center justify-center gap-2 px-6 font-sans">
    <h1 className="text-3xl font-semibold tracking-tight">Planshelf</h1>
    <p className="text-zinc-600 dark:text-zinc-400">Private. Sign-in is coming soon.</p>
  </main>
);

export default Home;
