/**
 * @file The home page. For now it shows only the app's name and who is signed in, with a way to
 * sign out. Nothing from the repository Planshelf reads appears here yet.
 */

import { requireUser } from "@/lib/auth/viewer";

/**
 * Renders the home page for the signed-in user.
 * @returns The page's main content.
 */
const Home = async () => {
  const user = await requireUser();
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 font-sans">
      <h1 className="text-3xl font-semibold tracking-tight">Planshelf</h1>
      <p className="text-zinc-600 dark:text-zinc-400">Signed in as {user.login}.</p>
      <form method="post" action="/auth/logout">
        <button type="submit" className="rounded-md border px-4 py-2 text-sm">
          Sign out
        </button>
      </form>
    </main>
  );
};

export default Home;
