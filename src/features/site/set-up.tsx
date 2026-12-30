/**
 * @file The end of the public home page: that the files stay on GitHub, the three steps to run a
 * copy of your own, and the footer.
 */

import type { ReactElement } from "react";

import { CHANGELOG_URL, FORMAT_URL, REPOSITORY_URL, SETUP_GUIDE_URL } from "./links";
import { BUTTON_FILLED, CARD_DARK, DISPLAY, QUIET } from "./styles";

/** A folder's path within a sentence. */
const PATH = "font-mono text-[13px] whitespace-nowrap text-white";

const STEPS = [
  {
    title: "Copy the starter repository",
    text: "Example plans, docs and an index, ready to replace.",
  },
  { title: "Create your own GitHub App", text: "Installed on that one repository only." },
  { title: "Deploy to Vercel", text: "Then list the accounts that may sign in." },
] as const;

/**
 * Renders the steps to running your own copy.
 * @returns The section, which the header's "Set up" link leads to.
 */
export const SetUp = (): ReactElement => (
  <section id="set-up" className="mx-auto w-full max-w-[80rem] px-4 py-20 text-center lg:py-30">
    <h2 className={`${DISPLAY} text-[clamp(2.25rem,4.4vw,3.25rem)] leading-[1.05] text-white`}>
      Your files stay on GitHub.
    </h2>
    <p className={`${QUIET} mx-auto mt-5 max-w-[36rem] text-lg lg:text-xl`}>
      Planshelf reads with your own token and saves no copy. If you can&apos;t open a file on
      GitHub, you can&apos;t open it here.
    </p>
    <ol className="mt-11 grid grid-cols-1 gap-3 text-left lg:grid-cols-3 lg:gap-4">
      {STEPS.map((step, index) => (
        <li key={step.title} className={`${CARD_DARK} p-6`}>
          <span aria-hidden="true" className="font-mono text-xs text-[#8b8fff]">
            0{index + 1}
          </span>
          <p className="mt-3 text-lg font-semibold text-white">{step.title}</p>
          <p className={`${QUIET} mt-1 text-[15px]`}>{step.text}</p>
        </li>
      ))}
    </ol>
    <p className={`${QUIET} mx-auto mt-8 max-w-[44rem] text-[15px]`}>
      Have Markdown already? Plans go in <code className={PATH}>plans/&lt;project&gt;/</code>, docs
      in <code className={PATH}>docs/&lt;project&gt;/</code>, and each file starts with its status.
      See the{" "}
      <a href={FORMAT_URL} className="text-white underline underline-offset-4">
        repository format
      </a>
      .
    </p>
    <a href={SETUP_GUIDE_URL} className={`${BUTTON_FILLED} mt-9 h-12 px-6 max-sm:w-full`}>
      Set up your own <span aria-hidden="true">→</span>
    </a>
  </section>
);

/**
 * Renders the footer.
 * @returns The links out and the licence.
 */
export const SiteFooter = (): ReactElement => (
  <footer
    className={`${QUIET} mx-auto flex w-full max-w-[80rem] flex-col gap-3 border-t border-white/8 px-4 py-8 text-sm lg:flex-row lg:items-center lg:justify-between`}
  >
    <p className="flex gap-6 text-white">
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
