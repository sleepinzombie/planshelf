<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/banner-dark.svg">
  <img alt="Planshelf: your private plans and docs, read like GitHub does." src="docs/images/banner-light.svg" width="560">
</picture>

<br>

A private, sign-in only web viewer for a Markdown repository of engineering plans and docs.<br>
It reads the repository through the GitHub API with **your own token** and renders it like GitHub does.

<br>

[![CI](https://github.com/sleepinzombie/planshelf/actions/workflows/ci.yml/badge.svg)](https://github.com/sleepinzombie/planshelf/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/sleepinzombie/planshelf?sort=semver)](https://github.com/sleepinzombie/planshelf/releases)
[![License: MIT](https://img.shields.io/github/license/sleepinzombie/planshelf)](LICENSE)
[![Last commit](https://img.shields.io/github/last-commit/sleepinzombie/planshelf)](https://github.com/sleepinzombie/planshelf/commits/main)

[![Next.js](https://img.shields.io/github/package-json/dependency-version/sleepinzombie/planshelf/next?logo=nextdotjs&label=Next.js&color=000000)](https://nextjs.org)
[![React](https://img.shields.io/github/package-json/dependency-version/sleepinzombie/planshelf/react?logo=react&label=React&logoColor=white&color=20232a)](https://react.dev)
[![TypeScript](https://img.shields.io/github/package-json/dependency-version/sleepinzombie/planshelf/dev/typescript?logo=typescript&label=TypeScript&logoColor=white&color=3178c6)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/github/package-json/dependency-version/sleepinzombie/planshelf/dev/tailwindcss?logo=tailwindcss&label=Tailwind%20CSS&logoColor=white&color=06b6d4)](https://tailwindcss.com)
[![Bun](https://img.shields.io/badge/Bun-packages%20and%20scripts-fbf0df?logo=bun&logoColor=black)](https://bun.com)
[![Node.js](https://img.shields.io/badge/Node.js-24-5fa04e?logo=nodedotjs&logoColor=white)](https://nodejs.org)

[Live site](https://planshelf.vercel.app) · [Features](#features) · [How it works](#how-it-works) · [Getting started](#getting-started) · [Repository format](docs/repository-format.md) · [Releasing](docs/releasing.md) · [Contributing](#contributing)

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/screenshots/dashboard-dark.webp">
  <img alt="The Planshelf dashboard: a row for each project with its entries spread over their statuses, the recent activity, and a panel of what needs attention." src="docs/images/screenshots/dashboard-light.webp" width="900">
</picture>

<sub>Every screenshot here shows made-up sample content, never a real repository.</sub>

</div>

## Why Planshelf

Plans and docs belong next to the code, in Markdown, in a repository. A repository is a poor place to read them: there is no overview, no search that understands them, and no way to see at a glance which plans are active.

Planshelf puts a reading layer over that repository without copying it anywhere. It is **private** (only accounts you list can sign in), **safe** (content is fetched with the signed-in user's own GitHub token, so GitHub itself decides who may read it) and **careful with writes** (it can show, search and compare files, and an edit or a new plan or doc is saved as one commit made with your own token, only to the one repository you configure).

The repository it reads is configured through environment variables, never in the code.

## Features

| | |
| --- | --- |
| **Overview** | A dashboard with a row per project, a bar of how its entries are spread over their statuses, the recent activity, and a panel of what needs attention. Every number is a link to exactly those entries. |
| **Reading** | A document reader that starts with the text, with the details, a digest, a contents list that follows you down the page and the latest log entry in a panel beside it that you can make wider or narrower, copyable code blocks and a back to top button. GitHub flavoured Markdown, alerts, task lists, tables and footnotes are rendered like GitHub does. |
| **Code and diagrams** | Fenced code is coloured by [Shiki](https://shiki.style) in light and dark, and fenced `mermaid` blocks are drawn as diagrams in the browser. |
| **Finding** | A command palette (<kbd>⌘</kbd> <kbd>K</kbd> or <kbd>Ctrl</kbd> <kbd>K</kbd>) that jumps to any page, plan or doc, a full search where every word must match in the title, the path or the text, and a list grouped by project, with a tab for each status filters that apply as soon as they are chosen, and a preview of the chosen entry beside it. |
| **History** | A timeline of every version of a file, any earlier version read as it was, and comparisons of two versions as a unified or a side by side diff. |
| **Editing** | Edit a plan or doc, or make a new one, with a live preview, a review of exactly what will change, and a field guide. Each save is one commit that holds the file and its row in the index, with front matter, dates and a commit subject in one consistent form. A save is refused when the branch moved, or when the text holds something that looks like a secret. |
| **Housekeeping** | A drift page that lists where the index file and the files disagree, and files with a status nobody knows, with how to fix each. |
| **Comfortable** | Light, dark or the system's scheme, switched with no reload. A sidebar that collapses to a rail of icons, back and forward buttons, a button that shows the newest content without a reload (with an optional dot or automatic update when a new commit arrives), tooltips, readable dates (`10 December 2026`), a layout that works on a phone, and the version and a Changelog page that say what is new. |
| **Safe by default** | Sign-in with a GitHub App, an allowlist of numeric user IDs, an encrypted session cookie, sanitised Markdown, a nonce based Content Security Policy and nothing cached publicly. See [the security model](#security-model). |

### Screenshots

<table>
  <tr>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/screenshots/reader-dark.webp">
        <img alt="A document in the reader, with its text on the left and its status, details and contents in a panel on the right." src="docs/images/screenshots/reader-light.webp">
      </picture>
      <br><sub><b>The reader</b>: the text first, with details and contents beside it.</sub>
    </td>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/screenshots/palette-dark.webp">
        <img alt="The command palette over the dashboard, showing three results for the word retry with their status and a snippet." src="docs/images/screenshots/palette-light.webp">
      </picture>
      <br><sub><b>The command palette</b>: jump to any page, plan or doc.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/screenshots/compare-dark.webp">
        <img alt="A side by side comparison of two versions of a document, with removed lines in red and added lines in green." src="docs/images/screenshots/compare-light.webp">
      </picture>
      <br><sub><b>Comparisons</b>: unified or side by side.</sub>
    </td>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/screenshots/list-dark.webp">
        <img alt="The list page with the sidebar collapsed to a rail of icons, a tab for each status, the plans and docs of each project in rows, and the chosen plan's summary, details and latest log entries beside them." src="docs/images/screenshots/list-light.webp">
      </picture>
      <br><sub><b>The list</b>: a tab for each status, quick filters and a preview of the chosen row.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/screenshots/editing-dark.webp">
        <img alt="The editor for a plan: a guide to the fields, the fields, the text on the left and its live preview on the right." src="docs/images/screenshots/editing-light.webp">
      </picture>
      <br><sub><b>Editing</b>: fields, text, a live preview that scrolls with it, and a review before each commit.</sub>
    </td>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/screenshots/creating-dark.webp">
        <img alt="The page for a new plan or doc: the type, the project, the title, the file name made from it and the text to start from." src="docs/images/screenshots/creating-light.webp">
      </picture>
      <br><sub><b>Creating</b>: a plan or a doc in an existing or a new project, with its index row.</sub>
    </td>
  </tr>
</table>

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/screenshots/phone-dark.webp">
    <img alt="A document on a phone, with the menu button, back button and breadcrumbs in the header and the details and contents folded away." src="docs/images/screenshots/phone-light.webp" width="260">
  </picture>
  <br><sub><b>On a phone</b>: the sidebar becomes a drawer, and the details and contents fold away.</sub>
</div>

<br>

## How it works

Every page is rendered on the server, on request, for the signed-in user. A request gate checks the session first, then the page reads the repository through the GitHub API with that user's token and sends back sanitised HTML. Nothing is generated at build time and nothing is stored on disk.

```mermaid
flowchart LR
  B["Browser"] -->|"HTTPS request"| P["Request gate<br/>session, allowlist,<br/>Content Security Policy nonce"]
  P --> S["Server rendering<br/>Next.js App Router"]
  S -->|"your own token"| G[("GitHub API")]
  G --- R[("Your private<br/>Markdown repository")]
  S -->|"sanitised page<br/>Cache-Control: private, no-store"| B
```

Signing in uses a GitHub App's user authorisation flow with PKCE. The token never reaches the browser, and a user who cannot read the repository on GitHub cannot read it here either.

```mermaid
sequenceDiagram
  actor U as You
  participant A as Planshelf
  participant G as GitHub
  U->>A: Open a page
  A-->>U: No session, so redirect to sign in
  U->>G: Authorise the Planshelf GitHub App
  G-->>A: Send the browser back with a code
  A->>G: Exchange the code for your token
  A->>A: Check your user ID is on the allowlist
  A-->>U: Encrypted session cookie, back to the page
  U->>A: Request a page
  A->>G: Read the repository with your token
  G-->>A: The files, or a 404 if you have no access
  A-->>U: The rendered page
```

Reads are kept in the memory of one server instance only, keyed by file hash, and each request first asks GitHub whether the branch moved with a conditional request. The details, and every setting around the code, are in [docs/baseline.md](docs/baseline.md).

## Security model

Planshelf is built to be pointed at a private repository, so the rules are strict and tested.

| Concern | What it does |
| --- | --- |
| Who can sign in | Only GitHub accounts whose numeric ID is in `ALLOWED_GITHUB_USER_IDS`. The request gate checks on every request, and every page and route checks again. |
| Whose access is used | The signed-in user's own token, never an app installation token, so GitHub checks access on every read. |
| Tokens | They live only in an encrypted, `HttpOnly` session cookie with the `__Host-` prefix, expire, and are revoked on GitHub when you sign out. They are never sent to the browser or logged. |
| Repository content | Treated as untrusted. Markdown and HTML are parsed, sanitised against a GitHub-like allowlist and rendered as React elements, never inserted as an HTML string. An XSS test suite attacks the pipeline on every change. |
| Scripts and styles | A Content Security Policy with a fresh nonce on every response and `strict-dynamic`. Inline styles from a file are removed. Diagrams are checked against an allowlist and shown as images that can run nothing. |
| Saving | Saves are server actions, so Next.js accepts them only by POST and compares the request's origin with the host, and the session cookie is `SameSite=Lax`. Each action checks the session and the allowlist again. The code that writes takes the repository from the same configuration as the reader, never from a request, and writes only to the index and to plans and docs. A save refuses a stale branch head, never forces a push, and scans the text for secrets with no way past a finding. Failures are logged as fixed lines with no text, path or token. There is no rate limit on the editor: every action needs a signed-in, allowlisted user, and what a save can do is bounded by the checks above. |
| Caching | Every route renders on request and answers `Cache-Control: private, no-store`. Only the framework's static files may be cached. |
| Images and links | A relative link or image is resolved from the repository's own file list, never copied from the file, and other sites' images are never requested. |
| The public repository | A CI job fails on any mention of the private repository, so this code can stay public. |

## Getting started

### Prerequisites

- [Bun](https://bun.com) to install packages and run scripts, and Node 24 (see `.nvmrc`), which Next.js runs on.
- A private GitHub repository of Markdown plans and docs that you can read, laid out as [the repository format](docs/repository-format.md) describes. To start one, press "Use this template" on [planshelf-starter](https://github.com/sleepinzombie/planshelf-starter), which holds made-up plans and docs in that layout, with templates and a writing guide.
- A GitHub account, to create the GitHub App that handles sign-in, and to fork this repository if you deploy your own copy.
- Optionally a [Vercel](https://vercel.com) account, to deploy it. Any host that runs Next.js works, and these steps use Vercel because that is what the project itself runs on.

### 1. Create your own GitHub App

Planshelf uses a GitHub App to sign you in and to read and save files **with your own token**. It has no private key, so it never acts as the app itself. Each person who runs Planshelf creates their own app, which then trusts nobody but its owner.

In your account's **Settings, Developer settings, GitHub Apps**, choose **New GitHub App** and set:

| Setting | Value |
| --- | --- |
| GitHub App name | Any name that is free, such as `my-planshelf`. It cannot be changed to one that is taken |
| Homepage URL | Your deployed address, or `http://localhost:3000` for now |
| Callback URL | `http://localhost:3000/auth/callback`. Add one for each address you serve it from later, such as `https://your-project.vercel.app/auth/callback`. GitHub matches them exactly, with no wildcards |
| Expire user authorisation tokens | On |
| Request user authorisation (OAuth) during installation | Off |
| Webhook | Untick Active |
| Repository permissions | **Contents: read and write**, so that a save can be a commit. **Issues: read-only** and **Pull requests: read-only**, only for the optional lookup of pull request and issue details. **Metadata: read-only**, which GitHub adds itself |
| Account, organisation and enterprise permissions | None |
| Where can this GitHub App be installed? | Only on this account |

Then, on the app's page:

1. Copy the **Client ID**, and choose **Generate a new client secret** and copy it at once, because GitHub shows it only once. Do not generate a private key.
2. Choose **Install App**, pick your account, select **Only select repositories** and pick the one repository Planshelf will read. A GitHub App's permissions apply to every repository it is installed on, so keep the installation to that repository. Add another only if you want the lookup to show titles from a private repository, and know that the write permission then applies to it too. Planshelf itself writes only to the repository you name in its variables.

[docs/baseline.md](docs/baseline.md#github-app) lists every setting of the project's own app.

### 2. Get the code and configure it

Fork this repository if you will deploy it, so that your host can build your copy, then clone your fork. To only try it locally, clone this one.

```sh
git clone https://github.com/<you>/planshelf.git
cd planshelf
bun install
cp .env.example .env.local
```

Fill in `.env.local`. It is ignored by git, and no real value is ever committed. The commit name and email are one pair for the whole deployment, so use the identity you want in your plans repository's history.

| Variable | Holds |
| --- | --- |
| `GITHUB_APP_CLIENT_ID` | The GitHub App's client ID |
| `GITHUB_APP_CLIENT_SECRET` | The GitHub App's client secret |
| `SESSION_SECRET` | The key for the session cookie: at least 32 random characters, such as the output of `openssl rand -base64 48` |
| `ALLOWED_GITHUB_USER_IDS` | Numeric GitHub user IDs allowed to sign in, separated by commas. Yours is `gh api user -q .id` |
| `PLANS_REPO_OWNER` | The owner of the repository Planshelf reads |
| `PLANS_REPO_NAME` | The name of the repository Planshelf reads |
| `PLANS_COMMIT_NAME` | The name on every commit made from the app. Saving is refused when it is unset |
| `PLANS_COMMIT_EMAIL` | The email address on every commit made from the app |
| `PLANS_TIMEZONE` | An IANA time zone, such as `Europe/Paris`, that decides which day it is when a save stamps a date |
| `APP_ORIGIN` | The origin the app is served from, such as `http://localhost:3000`. It must be one of the callback URLs of your GitHub App, with `/auth/callback` added |

One more is optional. With `PUBLIC_SITE` set to `on`, someone who is not signed in sees a public home page about Planshelf at `/` instead of being sent to GitHub, and search engines may list that page. Leave it unset to keep your address for you alone, and pass `--site` to the smoke test when it is on.

### 3. Run it

```sh
bun run dev
```

Open <http://localhost:3000> and sign in with GitHub. Without the variables above the app shows nothing: every page answers `503` with "Sign-in is not set up", which is the safe default.

### 4. Deploy to Vercel

1. In Vercel, choose **Add New, Project**, import your fork and keep the detected **Next.js** framework. Vercel finds `bun.lock` and installs with Bun, and `package.json` pins Node 24.
2. Before the first deploy, add the ten variables from the table above in **Settings, Environment Variables**, for the **Production** environment. Mark them **Sensitive**. Set `APP_ORIGIN` to the address you will serve it from, such as `https://your-project.vercel.app`, and use a new `SESSION_SECRET` that differs from your local one.
3. Back in your GitHub App, add `https://your-project.vercel.app/auth/callback` as a callback URL, and set the homepage URL to the same origin.
4. Deploy, open the address and sign in. If it answers `503` with "Sign-in is not set up", a variable is missing or malformed. Redeploy after changing a variable.
5. Run `bun run smoke https://your-project.vercel.app` to check every route without a session. Every request should pass.

Notes:

- Vercel's **Preview** deployments get random addresses that your GitHub App's callback URLs do not list, so sign-in works only on addresses you add. A preview that should work needs its own stable address, its own callback URL and its own variables, as the project's own `main` preview has. Most self-hosters skip previews and deploy `main`.
- Sign-in stays behind the allowlist whatever the address is: only the user IDs in `ALLOWED_GITHUB_USER_IDS` get in.
- The project's own deployment limits the number of sign-in attempts with a Vercel firewall rule on `/auth/`. You may do the same: **Firewall, Custom Rules, Rate Limit**, for requests whose path starts with `/auth/`, about 20 a minute per IP address. The free plan allows one such rule. There is no limit on the editor, because every request there needs a signed-in, allowlisted user.
- The project's own production builds from a branch named `release` and moves it only through reviewed pull requests ([docs/releasing.md](docs/releasing.md)). You do not need that: point your production at `main`, or at any branch you like.

### The free tier's limits

Vercel's free Hobby plan is for personal, non-commercial use, and it has monthly limits. At the time of writing they are 4 hours of active CPU, 1,000,000 function invocations and 360 GB-hours of memory, and going over one can **pause the whole account**, and a paused account does not resume on its own. Check Vercel's current limits, because they change. One person reading and editing uses a tiny part of them: the editor's live preview sends a request after each pause in typing, about 30 to 50 in an editing session. A search engine or a crawler is not a risk, because every page asks for sign-in first and `robots.txt` disallows everything. With `PUBLIC_SITE=on` it allows the public home page, so visits to that one page count towards the limits too. Do not give the address to many people, and do not point load tests at it.

## Forking

A fork is a normal repository with the project's CI and scripts in it. What to know:

- **`leak-check` needs two secrets, or it fails.** It guards a public repository against mentioning the private one it reads, and it fails closed when its secrets are missing, so a fork's CI is red until you act. Either add `PLANS_REPO_OWNER` and `PLANS_REPO_NAME` as Actions secrets (and as Dependabot secrets, which Dependabot's pull requests read) naming your own plans repository, or, if your fork is private and never mentions it, delete the `leak-check` job from `.github/workflows/ci.yml` and from any required checks. Run the same check locally with `bun run check:leaks`.
- **GitHub turns Actions off in a new fork** until you enable it in the fork's Actions tab.
- **The release workflow does nothing unless a branch named `release` moves.** `.github/workflows/release.yml` tags a version and publishes a GitHub Release when `release` is pushed to. If you do not use that branch, ignore it or delete the file. [docs/releasing.md](docs/releasing.md) explains the process the project itself follows.
- **`bun run status` is the maintainer's.** `scripts/maintainer/set-status.mjs` moves issues on the maintainer's own project board and is hard-coded to it, so it will refuse to run for you. The workflow rules in `AGENTS.md` that mention the board are the maintainer's too. Change or remove them if you contribute through your own board.
- **Keep your plans repository's name out of the fork's code and commits**, as `AGENTS.md` asks, if your fork is public. The variables are the only place it should appear.
- **Pull upstream changes** by adding this repository as a remote named `upstream`, then fetching it and merging or rebasing when you want them. Planshelf has no database, so there is nothing to migrate.

## Scripts

| Command | What it does |
| --- | --- |
| `bun run dev` | Starts the development server on port 3000 |
| `bun run build` | Builds the app |
| `bun run start` | Serves the built app |
| `bun run format` / `bun run format:check` | Formats the code with Prettier, or only checks it |
| `bun run lint` | ESLint, including the documentation and function style rules, and an error for any deprecated API |
| `bun run typecheck` | Generates the route types and runs TypeScript in strict mode |
| `bun run test` | Runs the Vitest suite |
| `bun run e2e` | Drives the built app in Chromium against a fake GitHub, so it needs no account. Run `bun run build` first, and `bunx playwright install chromium` once |
| `bun run smoke <origin>` | Requests every route without a session and checks status, body and headers, such as `bun run smoke http://localhost:3000` |
| `bun run check:leaks` | Fails if a tracked file mentions the repository Planshelf reads. Needs `PLANS_REPO_OWNER` and `PLANS_REPO_NAME` in the environment |
| `bun run highlight:css` | Regenerates the code colour classes from the two Shiki themes |
| `bun run screenshots [view...] [--out <folder>]` | Renders made-up content in headless Chrome and saves screenshots in light and dark. With no arguments it remakes the README's images in `docs/images/screenshots/`. Naming views (the README's are `dashboard`, `reader`, `palette`, `compare`, `list`, `history`, `editing`, `creating` and `phone`; `scripts/screenshots/run.mjs` lists them all) with `--out` saves just those as PNG in that folder, for a pull request. Needs a build first, Chrome and, for the README's WebP, `cwebp`; the phone crop uses macOS's `sips` |
| `bun run bump` | Sets the version for the next release and dates the changelog's unreleased lines |
| `bun run status <issue> <status>` | Moves an issue on the maintainer's project board |

Run `bun run format` and then all five checks (`format:check`, `lint`, `typecheck`, `test` and `build`) before a change is done.

## Project layout

```text
src/
  app/            Routes: the pages behind sign-in, auth, the JSON routes under /api and /theme
  features/       One folder per area: changelog, dashboard, entries, document, history, search, drift, editor, settings and site, the public home page
  components/
    shell/        The frame around every page: sidebar, header, command palette, account menu
    markdown/     The Markdown renderer, code blocks, diagrams, the editor's preview and their styles
    panel/        The panel beside a document or the list: its width, the details and the latest log entries
    diff/         The unified and side by side views of a comparison, shared by history and the editor
    ui/           Small building blocks: icon, tooltip, badge, chip, skeleton
  lib/
    auth/         Sign-in, PKCE, the encrypted session and the allowlist check
    github/       The GitHub client: snapshots, history and failures, and the write layer that makes a commit
    authoring/    What a save writes: front matter, index rows, the secret scan, the files for one commit
    diff/         Comparing two texts line by line
    changelog/    The app's own version and CHANGELOG.md
    markdown/     The sanitising pipeline, code colouring, diagrams and link rewriting
    catalog/      Reading the repository into entries, statuses, summaries and search
    navigation/   Addresses, reading paths from requests, breadcrumbs
    preferences/  The cookies that remember a choice: the theme, the sidebar, the panel, the preview
    format/       Dates
    text/         Where a line ends, for data files and for Markdown
    security/     The Content Security Policy and the response headers
  test/           Helpers and made-up fixtures that tests share
  proxy.ts        The request gate that runs before every request
scripts/
  ci/             The checks CI runs: the leak check, the linked issue check and the smoke test
  release/        Choosing and checking a version
  maintainer/     The maintainer's board script
  generate/       Regenerates the code colour classes
  screenshots/    Renders made-up content into screenshots
e2e/              Browser tests of the built app against a fake GitHub
docs/             The baseline, the release guide and the README's images
.github/          CI, the release workflow, Dependabot and the pull request template
```

## Quality and CI

Every pull request runs these jobs, and `main` only accepts a pull request when `checks`, `leak-check` and `linked-issue` pass.

| Job | What it checks |
| --- | --- |
| `checks` | Formatting, lint, types, tests and the build, then a smoke test of every route on the built app |
| `e2e` | That the built app, driven in a browser against a fake GitHub, still signs in, reads, edits, creates and scrolls its panes together. Not required to merge |
| `leak-check` | That no file, commit message or pull request text mentions the repository Planshelf reads |
| `linked-issue` | That the pull request closes an issue, such as `Closes #12` |
| `release-version` | On a release, that the version is new and higher than the last, and that the changelog says what is in it |

CodeQL, secret scanning with push protection and Dependabot are on as well. [docs/baseline.md](docs/baseline.md#ci) describes them.

## Releasing

`main` is what is being worked on and `release` is what is live. A release is a pull request from `main` into `release`, merged with a merge commit. A workflow then tags the version and publishes the release notes, and Vercel deploys production.

```mermaid
flowchart LR
  A["Work merges to main"] --> B["bun run bump"]
  B --> C["Bump PR into main"]
  C --> D["Release PR, main into release"]
  D --> E["Vercel deploys production"]
  D --> F["Workflow tags and publishes the release"]
  E --> G["bun run smoke against production"]
```

[docs/releasing.md](docs/releasing.md) is the full guide, with the version rules and what to do when something goes wrong.

## Contributing

Work is planned as [issues](https://github.com/sleepinzombie/planshelf/issues), grouped by milestone. The full rules for contributors and coding agents are in [AGENTS.md](AGENTS.md). In short:

- Branches are `<type>/<slug>` and commit subjects are `<type>: <summary>`, following [Conventional Commits](https://www.conventionalcommits.org) (`feat`, `fix`, `chore`, `docs`, `refactor`, `test`, `ci`).
- One pull request finishes one issue and says so with `Closes #<number>`, and it targets `main`. Pull requests are squash merged, so the title is the commit.
- Every file opens with a JSDoc block tagged `@file`, every function has a JSDoc block, and functions are arrow functions bound with `const`. ESLint enforces both.
- Tests and fixtures use made-up content. Never commit a real plan or doc, a secret or an `.env` value.
- Treat everything from the repository as untrusted, and keep every route rendered on request.

## Documentation

| Document | What it covers |
| --- | --- |
| [docs/baseline.md](docs/baseline.md) | The setup around the code: repository settings, CI and its secrets, hosting, the GitHub App, environment variables, and how rendering and caching work |
| [docs/releasing.md](docs/releasing.md) | How versions are chosen and how a release goes from `main` to production |
| [AGENTS.md](AGENTS.md) | The rules every contributor and coding agent follows |

## License

[MIT](LICENSE)
