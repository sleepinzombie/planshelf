/**
 * @file The home page. For now it shows only the app's name and who is signed in, with a way to
 * sign in or out. Nothing from the repository Planshelf reads appears here yet.
 */

import { getViewer } from "@/lib/auth/viewer";

/**
 * Renders the home page.
 * @returns The page's main content.
 */
const Home = async () => {
  const viewer = await getViewer();
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 font-sans">
      <h1 className="text-3xl font-semibold tracking-tight">Planshelf</h1>
      {viewer.status === "signed-in" && (
        <>
          <p className="text-zinc-600 dark:text-zinc-400">Signed in as {viewer.login}.</p>
          <form method="post" action="/auth/logout">
            <button type="submit" className="rounded-md border px-4 py-2 text-sm">
              Sign out
            </button>
          </form>
        </>
      )}
      {viewer.status === "signed-out" && (
        // A plain link rather than next/link, so nothing prefetches the sign-in route.
        <a href="/auth/login" className="rounded-md border px-4 py-2 text-sm">
          Sign in with GitHub
        </a>
      )}
      {viewer.status === "not-configured" && (
        <p className="text-zinc-600 dark:text-zinc-400">Sign-in is not set up on this deployment.</p>
      )}
    </main>
  );
};

export default Home;
