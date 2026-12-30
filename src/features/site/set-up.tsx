/**
 * @file The end of the public home page: that the files stay on GitHub, the three steps to run a
 * copy of your own, and the footer.
 */

import type { ReactElement } from "react";

import { CHANGELOG_URL, REPOSITORY_URL, SETUP_GUIDE_URL } from "./links";
import { BUTTON_FILLED_ON_DARK, DISPLAY } from "./styles";

const STEPS = [
  {
    title: "Copy the starter repository",
    text: "Example plans, docs and an index, ready to replace.",
  },
  { title: "Create your own GitHub App", text: "Installed on that one repository only." },
  { title: "Deploy to Vercel", text: "Then list the accounts that may sign in." },
] as const;

/**
 * Renders the dark band about running your own copy.
 * @returns The section, which the header's "Set up" link leads to.
 */
export const SetUp = (): ReactElement => (
  <section
    id="set-up"
    className="grid grid-cols-1 gap-10 bg-foreground px-6 py-16 text-surface lg:grid-cols-[minmax(0,1fr)_minmax(0,32rem)] lg:gap-20 lg:px-14 lg:py-28"
  >
    <div>
      <h2 className={`${DISPLAY} text-[clamp(2.5rem,4.8vw,4.25rem)] leading-none text-balance`}>
        Your files stay on GitHub.
      </h2>
      <p className="mt-5 max-w-[34rem] opacity-75 lg:text-xl">
        Planshelf reads with your own token and saves no copy. If you can&apos;t open a file on
        GitHub, you can&apos;t open it here.
      </p>
      <a
        href={SETUP_GUIDE_URL}
        className={`${BUTTON_FILLED_ON_DARK} mt-8 px-6 py-4 text-lg leading-tight max-lg:hidden`}
      >
        Set up your own
      </a>
    </div>
    <div>
      <ol>
        {STEPS.map((step) => (
          <li key={step.title} className="border-t border-surface/20 py-5">
            <p className="text-lg font-semibold">{step.title}</p>
            <p className="opacity-75">{step.text}</p>
          </li>
        ))}
      </ol>
      <a
        href={SETUP_GUIDE_URL}
        className={`${BUTTON_FILLED_ON_DARK} mt-3 w-full px-6 py-4 text-center text-lg leading-tight lg:hidden`}
      >
        Set up your own
      </a>
    </div>
  </section>
);

/**
 * Renders the footer.
 * @returns The links out and the licence.
 */
export const SiteFooter = (): ReactElement => (
  <footer className="flex flex-col gap-3 bg-surface px-6 py-8 text-sm text-muted lg:flex-row lg:items-center lg:justify-between lg:px-14">
    <p className="flex gap-6 font-medium text-foreground">
      <a href={REPOSITORY_URL} className="hover:underline">
        GitHub
      </a>
      <a href={SETUP_GUIDE_URL} className="hover:underline">
        Setup guide
      </a>
      <a href={CHANGELOG_URL} className="hover:underline">
        Changelog
      </a>
    </p>
    <p>Open source under the MIT licence.</p>
  </footer>
);
