# Planshelf: guide for agents

Planshelf is a private, sign-in only web viewer for a private GitHub repository of Markdown plans and docs. It reads
that repository through the GitHub API with the signed-in user's own token and renders it like GitHub does. It is
read-only for now. This file holds the rules every session follows; [docs/baseline.md](docs/baseline.md) describes
the setup in place around the code (repository settings, CI and its secrets, hosting, rendering and caching, tracking).
Planned work is on the project board.

## This repository is public

- Never name, link or describe the repository Planshelf reads, in code, tests, fixtures, comments, commit messages,
  issues or pull request text. Its owner and name exist only in the `PLANS_REPO_OWNER` and `PLANS_REPO_NAME`
  environment variables. CI's `leak-check` job fails on any mention, and it can only check the owner and name, so
  also keep its file names, folder layout and content out.
- Tests and fixtures use made-up content that copies the real files' quirks, never real plans or docs.
- Never commit secrets, tokens or `.env` values. `.env.example` lists variable names with no values.
- Keep any one machine's setup out of the repository: no local paths, proxy products or registry mirrors.

## Stack and commands

Next.js 16 (App Router) with strict TypeScript, Tailwind CSS 4, ESLint, Prettier and Vitest. Bun installs packages and
runs scripts; Next.js runs on Node 24 (`.nvmrc`). `bunfig.toml` pins the public npm registry, and `bun.lock` must never
contain another registry's URL.

```sh
bun install
bun run dev          # http://localhost:3000
bun run format       # Prettier, rewrites files
bun run format:check # Prettier, fails on unformatted files
bun run lint         # ESLint, including the documentation and function-style rules and deprecated APIs
bun run typecheck    # next typegen, then tsc
bun run test         # Vitest, in Node, and in happy-dom for the files that ask for it
bun run build
bun run smoke <origin>  # anonymous checks of every route on a running server; add --site when PUBLIC_SITE is on
bun run e2e          # browser tests of the built app against a fake GitHub; build first
bun run bump         # set the version for the next release; see docs/releasing.md
```

Run `bun run format` and then all five checks (`format:check`, `lint`, `typecheck`, `test` and `build`) before
saying a change is done. Prettier decides how code is laid out (`.prettierrc.json`), and ESLint leaves formatting
to it. Markdown is not formatted, so its hand-wrapped prose and wide tables stay as written.

Read the relevant guide in `node_modules/next/dist/docs/` before using a Next.js API, because this version
differs from older ones (see the block at the end of this file).

## Project layout

Code lives under `src/`, in layers that only reach down. Import across folders with the `@/` alias, never
`../`; ESLint enforces both.

```text
src/
├─ app/                 routes only: a page loads data and puts components together. Each part has its own
│                       root layout around `root-document.tsx`, and `(plain)` answers unknown addresses
├─ features/            one folder per area of the app, with its UI and its own logic
│  ├─ changelog/  dashboard/  entries/  document/  history/  search/  drift/  editor/  settings/
│  └─ site/             the public home page, which may not read anything private
├─ components/          UI shared by several features
│  ├─ shell/            the frame around every page: sidebar/, command-palette/, header, account menu
│  ├─ markdown/         the Markdown renderer, code blocks, diagrams, the editor's preview and their styles
│  ├─ panel/            the panel beside a document or the list: its width, the details, the latest log entries
│  ├─ diff/             the views of a comparison, shared by history and the editor
│  └─ ui/               small building blocks: icon, tooltip/, badge, chip, skeleton, styles
├─ lib/                 logic with no UI
│  ├─ auth/  security/  github/ (reading, and write/ for a commit)  markdown/ (the pipeline)
│  ├─ authoring/        what a save writes: front matter, index rows, the secret scan, the files for one commit
│  ├─ diff/             comparing two texts line by line
│  ├─ changelog/        the app's own version and CHANGELOG.md
│  ├─ catalog/          reading the repository into entries, statuses, summaries, search
│  ├─ navigation/       addresses, parsing paths from requests, breadcrumbs
│  ├─ preferences/      the cookies that remember a choice: theme, sidebar, panel, preview
│  ├─ format/           dates
│  ├─ site/             whether the public home page is on
│  └─ text/             where a line ends, for data and for Markdown
├─ test/                helpers and made-up fixtures that tests share
└─ proxy.ts             the request gate
```

`e2e/` holds the browser tests (`bun run e2e`, after `bun run build`). Playwright starts the built app with
`e2e/fake-github/preload.mjs`, which answers every call to GitHub from a made-up repository kept in a temporary file,
so no app code knows it is being tested and no account or secret is needed. They sign in through the real routes, with
only GitHub's approval page stood in for. Use them for what needs a real browser and a server: a flow across pages, a
server action, layout and scrolling. The first run needs `bunx playwright install chromium`.

The scripts outside `src/` are grouped by who runs them: `scripts/ci/` (the leak check, the linked issue check and
the smoke test), `scripts/release/` (choosing and checking a version), `scripts/maintainer/` (the board script),
`scripts/generate/` and `scripts/screenshots/`. They follow the same size limits as `src/`.

- `app` may import anything. A feature imports `components`, `hooks` and `lib`, never another feature. `components`
  import `hooks` and `lib`, and `components/ui` imports nothing else from `components`. `lib` imports only `lib` and
  no React, apart from the server-side `cache`. Hooks import `lib` and other hooks.
- When a second feature, or the shell, needs something, it moves down into `components` or `lib`. That is why
  search and the status counts are in `lib/catalog`: the command palette and the sidebar use them.
- A loader keeps `import "server-only"`, so importing one into a client component fails the build.
- A generic hook comes from `@altalyst/hookify`, so look there before writing one, and report a gap in it
  upstream. A hook it does not have, and that more than one component needs, goes in `hooks/`; a hook used by one
  component sits beside it. No `index.ts` that only re-exports: import the module itself, so it is clear what a
  client component pulls in.
- A test sits beside its module and is named after it (`entries.ts`, `entries.test.ts`). One file tests one
  module. Tests share helpers and made-up fixtures from `@/test/...`, and tests that render a component sit with it.
- Tests run in Node. A test of a client hook, which needs a browser's DOM, starts with the comment
  `// @vitest-environment happy-dom` and runs the hook with `renderHook` from `@/test/render-hook`, so only that file
  has a DOM. A DOM has no layout, so what depends on one (scroll positions, sizes, wrapping) is not tested there; it
  needs a real browser. Do not turn on JavaScript evaluation in happy-dom: it runs only the code the test gives it.

## Code conventions

- Every file opens with a JSDoc block tagged `@file` saying what the file is for. Every function, exported or not,
  has a JSDoc block with a description, `@param` and `@returns`; exported helpers get an `@example` when their use is
  not obvious. TypeScript files leave types to TypeScript; JavaScript files declare them in JSDoc.
- Functions are arrow functions bound with `const`. No `function` declarations or expressions. Pages and layouts
  are `const Page = () => ...` followed by `export default Page`.
- Prefer current language features: optional chaining, nullish coalescing, `flatMap`, `structuredClone`,
  top-level `await` where it fits.
- ESLint enforces the first two points (`eslint-plugin-jsdoc`, `func-style`, `prefer-arrow-callback`).
- A deprecated API is an error (`@typescript-eslint/no-deprecated`, which is why linting reads the type information of
  TypeScript files): the compiler and the editor only hint at them. Use what the deprecation message recommends. When
  there is nothing to switch to, silence the one line with `// eslint-disable-next-line @typescript-eslint/no-deprecated -- <why>`.
- Size is counted in lines of code, without blank lines and comments, because every function carries a JSDoc
  block. ESLint fails a source file over 300, a test file over 400 and a function over 80 (`max-lines`,
  `max-lines-per-function`). Aim lower: about 150 for a component file, 80 for a component, 200 for a module
  and 40 for a function. Split a file when it has more than one reason to change, when a component works things
  out as well as draws them (move that into a pure function), or when it has several effects (move them into
  hooks), not only when it is long. A file with long data tables, such as the SVG allowlist, may be longer.
  `eslint.config.mjs` lists the few functions exempted from the function limit, each with the reason.
- Comments explain why, in full sentences. No banner or separator lines, no em dashes, and no references to
  documents that live outside this repository.

## Security and rendering rules

- The app needs a script to show a page in a browser, because pages stream their content behind a loading state, and
  that is accepted. Still write links and forms as ordinary HTML that works without one (a link, a `GET` form, or a form
  posting to a server action), because it is simpler and it is how the forms are tested.
- Every route renders on request: each root layout sets `dynamic = "force-dynamic"`, and Cache Components, partial
  prefetching, ISR and static generation stay off for anything that shows content. Pages and API responses send
  `Cache-Control: private, no-store`.
- Content is fetched only with the signed-in user's token, never with an app installation token, so GitHub itself
  checks access. Tokens live only in the encrypted session cookie; never send them to the browser or log them.
- The request gate checks the session and the numeric user ID allowlist on every request, and pages and route
  handlers check again on the server.
- Treat all Markdown and HTML from the repository as untrusted: sanitise it, and keep the Content Security Policy
  nonce-based.

## Tracking work

Every session keeps the project board in step with what it is doing, without being asked. The board holds issues
only; a pull request shows on its issue through its `Closes` line. Move an issue with:

```sh
bun run status <issue-number> <todo|in-progress|in-review|done>
```

The script adds the issue to the project when it is missing, and refuses to run unless `gh` is signed in as the
project owner's account.

| Status | When | Who sets it |
| --- | --- | --- |
| Todo | The issue is filed, with a milestone and a label | The session that files it: `bun run status <n> todo` |
| In Progress | Work starts, before the first commit on the branch | The session starting the work |
| In Review | The pull request is open and waiting for the owner | The session, right after opening the pull request |
| Done | The merge closes the issue | The project's built-in workflow. Check it moved after a merge, and set it if not |

- Only one issue per session is In Progress at a time, the one the current branch closes.
- If the work stops before a pull request (abandoned, blocked or handed back), move the issue back to Todo and
  comment on it with where things stand.
- If review asks for changes, the issue stays In Review while they are made on the same branch.
- An issue closed as not planned goes to Done with a comment saying why.

## Workflow

- Work is tracked on the repository owner's GitHub project "Planshelf", grouped by milestone. Start from an issue;
  create one first if none fits. See "Tracking work" below for the statuses.
- Branches are `<type>/<slug>` and commit subjects `<type>: <summary>`, following Conventional Commits (`feat`,
  `fix`, `chore`, `docs`, `refactor`, `test`, `ci`). Commit messages have a subject and a body only, with no
  assistant attribution or co-author trailers. The author is the identity in the repository's git config
  (`user.email`), the owner's personal address. Never change it to a `noreply` address, and never copy the
  author from older commits.
- One pull request finishes one issue and says so with `Closes #N`; the `linked-issue` CI job fails without it.
  Fill in `.github/pull_request_template.md`.
- GitHub also closes an issue when a closing keyword (`close`, `fix`, `resolve` and their forms) followed by its
  number reaches `main` in a commit message. Only write one for the issue being closed. When describing the
  convention, use a placeholder such as `Closes #<number>`, never a real-looking number.
- Every pull request targets `main`, except release pull requests (see "Releasing" below). Work that depends on an
  open pull request waits until it is merged; do not stack pull requests.
- Pull requests into `main` merge only with green `checks`, `leak-check` and `linked-issue` jobs, and only by
  squashing, so the pull request title must be a Conventional Commits subject: it becomes the commit on `main`.
- Never commit without the repository owner's explicit go-ahead. Leave finished work uncommitted until it is given.
- When committing, split the work into several focused commits so the history stays clean, for example one for
  each step that can stand on its own. Each commit passes the five checks by itself. The squash merge into `main`
  lists the branch's commits in its body, so the split stays visible there.
- Tick each task in the issue's checklist as soon as it is finished, not when the pull request opens.
- A pull request that changes something a person using the app can notice adds a line under "Unreleased" in
  [CHANGELOG.md](CHANGELOG.md), in the group "Added", "Improved" or "Fixed", written for that person and ending with
  a link to the pull request or its issue.
- A pull request that changes anything a person can see shows it. Build, then run
  `bun run screenshots <view...> --out <folder outside the repository>` for each changed view, which saves light and
  dark PNGs. Add a view, or made-up fixtures for a new state, to `scripts/screenshots/` when none fits. Attach the
  images in the `## Screenshots` section with `gh pr create --attach` or `gh pr edit --attach` (needs `gh` 2.99 or
  later). Never commit them. Never take them from a running app with a session, because that shows the real
  repository and `leak-check` cannot read images. A change with nothing visible writes "N/A" there. Only the
  README's own images in `docs/images/screenshots/` and the public home page's picture for shared links are
  committed, and only by remaking them with `bun run screenshots`. For the picture, run
  `bun run screenshots home-share --out <folder outside the repository>` and copy `home-share-light.png` to
  `src/features/site/share.png`.
- Never push, open, merge or force-push without the repository owner's explicit go-ahead. A go-ahead covers one
  push only.
- Use the repository owner's personal GitHub account for every `gh` command and push. Confirm with
  `gh api user -q .login` before changing repository settings.
- When a pull request sets up or changes something outside the code (a repository setting, a CI secret, a hosting
  or GitHub App setting, an environment variable), it updates [docs/baseline.md](docs/baseline.md) in the same
  change. The file lists only what is in place, never plans.

## Releasing

`main` is what is being worked on and `release` is what is live. Vercel deploys `main` to the preview address
`planshelf-preview.vercel.app`, behind Vercel sign-in, and `release` to production at `planshelf.vercel.app`.
Production changes only when `release` moves, and `release` moves only through a release pull request from `main`.
[docs/releasing.md](docs/releasing.md) is the full guide, with examples; these are the rules.

- The version is in `package.json` and follows semantic versioning (`major.minor.patch`). A release is the tag
  `v<version>` and a GitHub Release with generated notes, both created by `.github/workflows/release.yml` when
  `release` moves. Never create tags or releases by hand.
- Nothing is pushed to `release`, so the version is raised on `main` first. On a branch named
  `chore/release-v<version>`, run `bun run bump` (it suggests the level from the Conventional Commits since the last
  release; `bun run bump minor` or `bun run bump 1.0.0` override it). It also gives the changelog's unreleased
  lines that version and today's date. Open a pull request into `main` titled
  `chore: release v<version>`. It finishes no issue, so it has no `Closes` line, and `linked-issue` is skipped for
  branches that start with `chore/release-v`.
- Then open the release pull request. Its title is `chore: release v<version>` and its description lists the pull
  requests going out, without closing keywords:

```sh
gh pr create --base release --head main --title "chore: release v<version>" --body "<the pull requests going out>"
```

- Release pull requests merge with a merge commit, never by squashing, so `release` keeps the commits of `main` and
  the next release carries only what is new. Rulesets allow only merge commits into `release` and only squash
  merges into `main`.
- They finish no issue, so `linked-issue` skips them and the board does not change. `checks`, `leak-check` and
  `release-version` must pass. `release-version` fails when the version is not a new, higher one, so a release that
  forgot its bump is stopped before production moves, and when the changelog has no section for it or still has
  unreleased lines.
- Never push to `release` or merge any other branch into it. A fix for production lands on `main` first and goes
  out in the next release.
- Opening and merging a bump or release pull request needs the owner's go-ahead, like any other. After a release,
  check that the workflow succeeded and the release is listed, then run
  `bun run smoke https://planshelf.vercel.app --site`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
