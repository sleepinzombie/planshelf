# Foundation and security baseline

The setup around the Planshelf code that cannot be seen by reading it: repository settings, CI and its secrets,
hosting, rendering and caching choices, and tracking. It lists only what is in place now; planned work lives on the
project board. A pull request that sets up or changes something outside the code (a repository setting, a secret, a
hosting or GitHub App setting, an environment variable) updates this file in the same change.

## Repository settings

| Setting | State |
| --- | --- |
| Visibility | Public |
| Branch protection on `main` | Pull request required with 0 approvals; `checks`, `leak-check` and `linked-issue` (from GitHub Actions) required and up to date with `main`; conversations resolved; no force push or deletion; enforced for admins |
| Ruleset `main: squash only` | Pull requests into `main` merge only by squashing; conversations resolved |
| Ruleset `release` | Pull request required with 0 approvals, merged only with a merge commit; `checks`, `leak-check`, `linked-issue` and `release-version` (from GitHub Actions) required, but not up to date with `release`, because each release adds a merge commit that `main` does not have; conversations resolved; no force push or deletion; no bypass, admins included |
| Merging | Squash and merge commits are allowed, and the rulesets decide which applies where; rebase merging is off. A squash commit's subject is the pull request title, so it follows Conventional Commits, and its body lists the branch's commit messages. A merge commit's title is the pull request title and its body the pull request description. Branches are deleted after merge |
| CodeQL | Run from `.github/workflows/codeql.yml` for JavaScript/TypeScript and GitHub Actions, on pushes to `main`, pull requests and a weekly schedule. GitHub's default setup is off, because it stopped scanning some pull requests and its triggers cannot be seen |
| Secret scanning and push protection | On |
| Dependabot alerts and security updates | On |
| Dependabot version updates | On, weekly, for Bun packages and GitHub Actions (`.github/dependabot.yml`). Major updates of `typescript` (until typescript-eslint supports TypeScript 7) and `@types/node` (follows the Node major in `.nvmrc`) are ignored |
| Secret scanning for non-provider patterns and validity checks | Not available: they need the paid GitHub Secret Protection |

## CI

`.github/workflows/ci.yml` runs on every pull request and on pushes to `main` and `release`, with read-only permissions and
actions pinned to full commit SHAs.

| Job | What it does |
| --- | --- |
| `checks` | `bun install --frozen-lockfile`, then format check, lint, typecheck, test and build, and finally a smoke test, twice, with the public home page off and on: it starts the built app with made-up settings and runs `scripts/ci/smoke/smoke.mjs` against it |
| `e2e` | `bun run build`, then Playwright (`bun run e2e`) drives the built app in Chromium against a fake GitHub loaded into the server: sign-in, reading, the command palette, editing, creating, the preview and the synced scrolling. It uses no secrets, uploads its report only when it fails, and is not required by any ruleset |
| `leak-check` | `scripts/ci/check-leaks.mjs`: fails if tracked files, the commit messages being added, or the pull request title or body mention the repository Planshelf reads. Fails closed when its secrets are missing |
| `linked-issue` | `scripts/ci/check-linked-issue.mjs`: fails if the pull request description has no closing reference such as `Closes #12`. Skipped for Dependabot, for release pull requests into `release`, and for the version bump pull requests from branches that start with `chore/release-v` |
| `release-version` | `scripts/release/check-version.mjs`, on pull requests into `release` only: fails unless `package.json` holds a plain `major.minor.patch` version whose tag does not exist yet and which is not lower than the latest release, and `CHANGELOG.md` has a section for it with nothing left under "Unreleased" |

`.github/workflows/release.yml` runs when `release` moves. It has no permissions except `contents: write` for its
one job, uses no third-party actions and reads only GitHub's own context values and `package.json` at the release
commit. It tags the commit `v<version>` and publishes a GitHub Release with generated notes. It stops without doing
anything if a release already covers the commit, and fails if the version is not `major.minor.patch` or its tag
already exists. The repository's default workflow token stays read-only, and the rulesets have no tag rules.
[releasing.md](releasing.md) explains the whole process.

### CI secrets

| Secret | Stores | Used by |
| --- | --- | --- |
| `PLANS_REPO_OWNER` | Actions and Dependabot | `leak-check` |
| `PLANS_REPO_NAME` | Actions and Dependabot | `leak-check` |

Dependabot's pull requests can only read the Dependabot store, so both secrets live in both stores. If the
repository Planshelf reads is renamed or moved, update all four values.

## Hosting

| Setting | State |
| --- | --- |
| Host | Vercel Hobby, project `planshelf`, deployed through the Vercel GitHub app, which has access to this repository only |
| Production | Builds from `release` and is served at `planshelf.vercel.app`. No custom domain |
| Preview | `main` is also served at `planshelf-preview.vercel.app`, a Preview domain tied to the `main` branch. Other branches get only Vercel's generated preview URLs |
| Build | Vercel detects `bun.lock`, runs `bun install` and then `bun run build`. Node.js 24.x, set in the project and pinned by `engines` in `package.json`, which Vercel follows over the project setting |
| Deployment Protection | Vercel Authentication with Standard Protection: every deployment except the production domain asks for Vercel sign-in. Password protection and protection bypass are off |
| Firewall | One custom rule, `Rate-limit auth routes`: request path starts with `/auth/`, fixed window of 60 seconds, 20 requests per IP address, then 429. The 21st request in a minute to `/auth/login` on the production domain gets a 429. The preview address is not rate limited in practice, because Vercel's sign-in answers its requests first. The editor has no rate limit: the free plan allows one rate-limit rule and sign-in uses it, and every editor request needs a signed-in, allowlisted user. The preview sends about 30 to 50 requests in an editing session, far below the plan's monthly invocations |
| Environment variables | The ones listed under "Environment variables" below, all marked Sensitive: one set scoped to Production only, and one scoped to Preview for the `main` branch only. None for Development. Other branches' preview deployments have no variables, so sign-in does not work there |

## GitHub App

| Setting | State |
| --- | --- |
| App | `Planshelf` (slug `planshelf`), owned by the repository owner's personal account |
| Purpose | User sign-in, and reading and saving content with the signed-in user's own token, never an installation token |
| Homepage URL | `https://planshelf.vercel.app` |
| Callback URLs | `https://planshelf.vercel.app/auth/callback`, `https://planshelf-preview.vercel.app/auth/callback` and `http://localhost:3000/auth/callback`, without wildcard matching |
| User tokens | Expire, with a refresh token |
| Request user authorisation during installation | Off |
| Device flow | Off |
| Setup URL | None |
| Webhook | Inactive, with no events subscribed |
| Permissions | Repository: Contents read and write, Issues read-only, Pull requests read-only and Metadata read-only. Contents is read and write so that the app can save an edit as a commit; Issues and Pull requests are for the optional lookup of pull request and issue details. All of it is used only with the signed-in user's own token. A GitHub App's permissions apply to every repository it is installed on, so the write code only ever writes to the repository named by `PLANS_REPO_OWNER` and `PLANS_REPO_NAME`, and the installation is kept to that repository alone. No organisation, account or enterprise permissions |
| Where it can be installed | Only on the owner's account. Being private, the app can also be authorised only by the owner: GitHub answers any other account's authorisation request with a 404 before Planshelf is reached, so the allowlist is a second check |
| Installation | On the owner's account, with "Only select repositories" set to the repository Planshelf reads and nothing else. The Contents write permission is accepted on it, and applies to that repository only. A user token reads a public repository that is not installed too, which is how the lookup of pull request and issue details answers for public repositories, but only what any signed-in user can read there. A private repository that is not installed gets no titles in that lookup |
| Credentials | One client secret, kept in the Vercel variables and local `.env.local` files. No private key |
| Owner account | Two-factor authentication on |

## Environment variables

`.env.example` lists the names with no values. Locally they live in `.env.local`, which git ignores.

| Variable | Holds |
| --- | --- |
| `GITHUB_APP_CLIENT_ID` | The GitHub App's client ID |
| `GITHUB_APP_CLIENT_SECRET` | The GitHub App's client secret |
| `SESSION_SECRET` | Key for the encrypted session cookie, at least 32 random characters. Production, Preview and each local copy have their own value |
| `ALLOWED_GITHUB_USER_IDS` | Numeric GitHub user IDs allowed to sign in, separated by commas. Set to the owner's ID alone |
| `PLANS_REPO_OWNER` | Owner of the repository Planshelf reads |
| `PLANS_REPO_NAME` | Name of the repository Planshelf reads |
| `PLANS_COMMIT_NAME` | Name on every commit made from the app, as author and as committer. Saving is refused when it is unset |
| `PLANS_COMMIT_EMAIL` | Email address on every commit made from the app. The app never uses the signed-in account's own identity, so GitHub cannot fill in a `noreply` address. Saving is refused when it is unset |
| `PLANS_TIMEZONE` | IANA time zone, such as `Europe/Paris`, that decides which day it is when a save stamps a date. Saving is refused when it is unset or not a known zone |
| `APP_ORIGIN` | Origin the app is served from: `https://planshelf.vercel.app` in Production, `https://planshelf-preview.vercel.app` in Preview and `http://localhost:3000` locally |
| `PUBLIC_SITE` | Optional. `on` shows the public home page at `/` to people who are not signed in. Not set in any environment, so no deployment shows it |

## The starter repository

A second public repository, `planshelf-starter` on the owner's account, is what a person copies with "Use this template"
to begin their own plans repository. It is outside this repository's code and is kept in step with it by hand.

| Setting | State |
| --- | --- |
| Visibility and kind | Public, and marked as a template repository. Licence MIT, with the same holder as this repository |
| Content | Made-up plans and docs in two projects that follow [the repository format](repository-format.md), an `INDEX.md`, a README that explains the layout and is shown as the Conventions page, templates for a plan, a doc and a decision, and a short writing guide. No scripts, no agent skills, and nothing copied from a real plans repository |
| Protection | None beyond GitHub's defaults for a new repository: no rulesets, no branch protection, no workflows and no secrets. Secret scanning and push protection are on. Changes are pushed to `main` by the owner |
| Keeping it true | A change to what Planshelf reads (see [repository-format.md](repository-format.md)) is checked against the starter by reading its files with the catalog code, which showed no drift, no unknown status and a summary for every entry when it was made. Nothing repeats that check automatically |

## Rendering and caching

- There is no single root layout. The app's pages (`(app)`), the sign-in pages (`auth`) and unknown addresses
  (`(plain)`) each have a root layout of their own around the shared document in `src/app/root-document.tsx`, so a part
  of the app can decide its own colour scheme. Moving between them is a full page load. Each exports
  `dynamic = "force-dynamic"`, so every route renders on request. The build output marks
  every route `ƒ (Dynamic)`, apart from Next.js's own `/_not-found`. That one is built ahead of time, so its scripts
  would have no nonce, and a catch-all route (`src/app/(plain)/[...missing]`) answers every unknown address instead.
- The app needs a script to show a page in a browser. Each page streams its main content behind a loading state (the
  `loading.tsx` files under `src/app/(app)/`) so a click shows a skeleton at once while the server reads the repository,
  and a small script moves the content into place when it arrives. With scripts off a browser shows the sidebar and no
  page content, on every page. There is no `<noscript>` fallback, because the only way to make every page visible
  without a script is to remove those loading states, which would leave a slow read looking like nothing happened. The
  markup the server sends is still ordinary HTML: links are links and forms post to their server actions or are plain
  `GET` forms, so a plain request gets the complete page and the forms are tested that way. Where this file says
  something works without a script, it means that server-rendered markup, not what a script-less browser displays.
- `cacheComponents` and `partialPrefetching` are off in `next.config.ts`. They prerender static shells, which
  cannot carry a per-request Content Security Policy nonce.
- The button at the right of the header calls `router.refresh()`, which renders the page and the sidebar again and drops
  the pages the browser keeps for Back and Forward, with no reload. The Edit and New pages have no button, and their
  forms keep the commit they were loaded at, so a save is still refused when the repository has moved since. An image
  replaced under the same name needs a reload, because its address does not change.
- `/robots.txt` disallows everything, and the root metadata sets `noindex, nofollow`. With `PUBLIC_SITE=on` it also
  allows `/` itself and `/_next/static/`.
- `poweredByHeader` is off.
- The colour scheme follows the system unless the viewer chooses. The choice is a plain `planshelf-theme` cookie
  (`light` or `dark`, one year, no secret), and the root layouts turn it into `data-theme` on the `html` element. With
  a script the account menu changes the scheme in the browser, at once and with no reload: it sets `data-theme` and the
  same cookie, and diagrams redraw when `data-theme` changes. Without a script the menu's forms post to a server action,
  which sets the cookie and the page is rendered again with it. The action checks the session again, and Next.js compares the
  request's `Origin` with the host before it runs. The design tokens in `src/app/globals.css`, Tailwind's `dark:` variant, the Markdown and
  highlight stylesheets and Mermaid all follow `data-theme`, and fall back to `prefers-color-scheme` without it.
- `/settings`, linked from the account menu, is the home for the viewer's preferences. It renders on request like every
  page, checks the session itself and reads only the viewer's cookies. For now it holds the colour scheme choice, which
  the account menu keeps too. Both use one form that applies the choice in the browser when a script runs and posts to that
  server action when it does not.
  It also holds a switch for the title and state of the pull requests and issues a document mentions, shown on every
  deployment. The choice is a plain `planshelf-lookup` cookie (`on`, one year, no secret), set by a server action that the
  switch's form posts to. The action checks the session again, and Next.js compares the request's `Origin` with the host
  before it runs. Without a script the form is an ordinary post and the page is rendered again. With one, a press is handled in
  the browser: the switch flips on the same frame with `useOptimistic`, and the action runs in a transition behind it, so
  there is no reload and no wait for the server. The optimistic state lasts only while the action is pending, and the state
  the server has replaces it when the page is rendered again. No cookie means off. No setting names the repositories to look up:
  the lookup asks about the ones a document itself names, and GitHub answers only for what the viewer's token may see.
- On a wide screen the sidebar can be collapsed to a rail of icons. The choice is a plain `planshelf-sidebar` cookie
  (`collapsed`, one year, no secret) that the browser sets when the toggle is pressed and the app layout reads, so the
  first response already has the right width. No cookie means open. A phone always gets the full sidebar as a drawer.
- The panel beside a document, or beside the list, can be made wider or narrower where it is a column. The choice is a plain
  `planshelf-panel` cookie (a whole number of pixels, one year, no secret) that the browser sets when the line is moved
  and the app layout reads, kept between 224 and 768 pixels. The width reaches the page as the `width` attribute of an
  empty SVG, because the Content Security Policy does not allow a style attribute, and the stylesheet limits it to 40% of
  the window. No cookie means 288 pixels.
- On a wide screen choosing a row of the list shows a preview beside it. Turning that off is a plain `planshelf-preview`
  cookie (`off`, one year, no secret) that the browser sets when the button is pressed and the app layout reads. No cookie
  means on. Which entry is shown is in the address (`entry`), and only a path the repository's own listing has is read.
- Markdown from the repository is untrusted. It goes through a fixed pipeline (`src/lib/markdown/`): parsed with
  GitHub's extensions, raw HTML parsed like a browser would, then sanitised against a GitHub-like allowlist before
  anything the app adds itself, and rendered to React elements, never inserted as an HTML string. Ids carry a
  `user-content-` prefix, classes and inline styles from a file are removed, and the styles for rendered Markdown
  are a stylesheet served from the app's own origin, so the Content Security Policy needs no `unsafe-inline`. An XSS
  suite (`src/components/markdown/xss.test.ts`) attacks the pipeline on every change.
- The app's version and its Changelog page come from `package.json` and `CHANGELOG.md`, read from disk as the page
  renders, so they describe the running build and ask GitHub for nothing. `outputFileTracingIncludes` in
  `next.config.ts` ships both files with every route.
- The command palette (Cmd+K or Ctrl+K, or the sidebar's search field) is a script on the page. It asks
  `GET /api/search?q=<words>`, which needs a session like every route under `/api`, reads with the user's token,
  runs the same search as the search page (every word, plain text, query cut to 100 characters) and answers at most
  eight entries with a short snippet, `Cache-Control: private, no-store`. Without a script the sidebar's search is a
  form that goes to the search page.
- The Settings choice of what happens on a new commit is a plain `planshelf-watch` cookie (`dot` or `auto`, one year,
  no secret). No cookie means nothing is checked. Otherwise the header asks `GET /api/head` while the tab is visible,
  and when it is returned to, never on the Edit and New pages. How often is a second cookie, `planshelf-watch-every`,
  which holds 15, 60 or 300 seconds, with 30 when there is none. The route needs a session, asks GitHub
  for the head commit with the user's token and a conditional request, and answers `Cache-Control: private, no-store`.
  A commit other than the one the page was rendered at marks the refresh button or refreshes the page. The layout is
  not rendered again on moving between pages, so the first check after a move can report a commit the page already
  shows, because the sidebar does not.
- Links and images in a document are pointed at the right place after sanitising, from the repository's own file
  list and never copied from the file. A relative link to a plan or doc becomes a page of the app, one to the
  README becomes the Conventions page, one to any other file of the repository goes to GitHub at the commit that
  was read, and one to anything else goes nowhere. A relative image is served through `/api/files/<path>`, which
  needs a session, reads with the user's token and serves only pictures (png, jpg, gif, webp, avif, svg), typed by
  extension and checked against the repository's listing, never fetched by the path in the request. Those images
  carry their own policy, `default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; sandbox`, so a
  script in an SVG that is opened on its own does not run. Static shields.io badges are drawn by the app from the
  text and colour in their addresses, with the colour taken from a fixed palette because an inline style would be
  blocked, and every other remote image is replaced by its alt text, so nothing is requested from another site.
- Pull request and issue numbers in a document are linked to GitHub after sanitising, from the text alone, with no
  request to GitHub. `owner/name#12` always links. A bare `#12` links only when the document's front matter lists
  exactly one repository, and means that one. A number is one to seven digits and does not start with zero, and
  `C#1`, `page#2` and `/#3` are not references. Text in code, code blocks, diagrams and existing links is left alone.
  The address is `https://github.com/<owner>/<name>/issues/<number>`, built from digits and a repository that matches
  `owner/name`, with each part encoded, and GitHub sends a pull request opened this way to its own page. Each link
  carries a `data-reference` attribute with the reference it stands for.
- The Read page of a document has a side panel (`src/features/document/side-panel.tsx`) with its details, digest, contents,
  mentioned pull requests and issues, and newest log entry. It is one `details` element: folded above the text on a
  narrower screen, and shown as a column from the `xl` width by the stylesheet, which overrides `::details-content`. A
  browser without that selector keeps the folded form. The tabs that lead to a document's other pages are links the page
  renders, placed in the header by the stylesheet from the `lg` width.
- That panel lists the pull requests and issues the document mentions, open when there are at most five.
  It is read from the links described above, the log's included, so what is listed is exactly what is linked. Each row
  shows the link, how many places mention it, the first and last date of the log entries that name it, and a Merged
  marker when a log entry tagged Merged names that reference and no other. A document with no reference has no list.
  By default that is all it shows and it makes no request to GitHub.
- When the viewer turns on "Show titles and status of pull requests and issues" in Settings, the same list also shows
  each reference's title and state (Open, Draft, Merged, Closed, or Closed as not planned), and GitHub's state replaces
  the Merged marker read from the log. The page asks GitHub with the viewer's own token, so GitHub decides what is
  answered: one GraphQL request for the page (`src/lib/github/reference-details.ts`), with an aliased lookup for each
  reference, passing owners, names and numbers as variables, at most 50 references in the order the list shows them, a
  3 second timeout and no cache, so each view asks again. The page does not wait for it. The list is sent at once with
  the rows it always has, inside a Suspense boundary, and the answer is streamed in behind it and swaps only the rows,
  so a list the reader has opened stays open. The streamed script carries the page's nonce, and the response is still
  `private, no-store`. A title is untrusted: it is cut to 300 characters and shown as plain text, never as Markdown or
  markup. A reference GitHub does not answer for (a number that does not exist, a repository the token cannot see, one
  past the cap) keeps its row, and a failed lookup (an HTTP error, a timeout, an answer that cannot be read) keeps the
  whole list as it was and logs one line with no token and no repository name. Only the Read page of a current version
  does this. A lookup of 50 references took about 1 second in one repository and 1.5 to 1.9 seconds across 10, and costs
  one GraphQL point, against 5,000 per hour per user.
- Fenced code blocks with a language the app knows are coloured by Shiki (the One Light and One Dark Pro themes, a fixed
  list of languages, the JavaScript regex engine) after sanitising. Tokens get classes, never inline styles, and the
  text of the block is unchanged. The classes are defined in `src/components/markdown/highlight.css`, generated from the
  two themes with `bun run highlight:css`, served from the app's own origin, and checked by a test so it cannot go
  out of date. The page's colour scheme picks light or dark. An unknown language, a block over 50,000 characters or
  a grammar that runs over its time limit is shown plain.
- Fenced `mermaid` blocks become diagrams. The server renders the source as a code block, which is what shows
  without a script and what stays when a diagram cannot be drawn (a source that is not a diagram, a type Mermaid
  fails on, a result that does not pass the check below, or a drawing over 15 seconds). A block over 20,000
  characters is left as code. In the browser the page loads Mermaid only when a diagram is in it, runs it with
  `securityLevel: "stricter"`, a 20,000 character source limit and 300 edges, checks its SVG against an allowlist of
  elements, attributes and values (`src/lib/markdown/svg-allowlist.ts`, applied by `diagram-svg.ts`) and shows it in an
  `img` through a `data:` address, so the browser draws it but runs nothing from it and loads nothing for it. The
  Content Security Policy is unchanged, and Mermaid 13 builds nothing in the page while it draws, so the browser
  reports no violations. Labels are always SVG text: Mermaid 13 has no HTML labels without an extension, which the app
  does not register, and a diagram's own configuration cannot change the security settings. A link to another site is
  drawn as plain text. A relative link is still written as a link, so the allowlist refuses that diagram and its source
  is shown. Colours are written as plain values (`output.cssVariables: false`), because an older browser ignores the
  relative colours Mermaid would use. Mermaid 13.0.0 draws flowcharts, sequence, class, state, ER, pie, gantt, journey,
  mindmap, git, timeline, quadrant, requirement, sankey, XY, packet, C4, radar, kanban, block, treemap and architecture
  diagrams in this setup. It draws without a browser too, so `src/lib/markdown/draw-diagram.test.ts` runs each of them
  through the allowlist, and an upgrade that changes the SVG fails there.
- A document can be summarised with the browser's built-in AI model, in a browser that has the Summarizer API (desktop
  Chrome and Edge for now, and not a phone). After the page loads, the browser is asked `Summarizer.availability()`,
  so the server renders nothing for it and the page is the same for everyone until the answer arrives; where there is
  no model, or it is unavailable, nothing is shown. A click starts it, because the browser asks for one before it
  downloads its model, which is a few gigabytes and happens once. A reload does not stop that download but loses its
  progress bar, so when the browser says it is still downloading, the page joins the download to show that it is under way
  and frees the model as soon as it is there. A joined download reports no progress in Chrome, so the bar is animated
  and not filled in, and if the browser wants a click first the page says nothing and waits. After 45 seconds with no known progress the panel
  says the download may be stuck and names `chrome://on-device-internals`, where the browser shows its own state. A page
  has no way to stop the browser's download, so while it only waits for the model the button says "Stop waiting" and
  ends the wait alone, and it says "Cancel" once a summary is being made, which it does stop. The text is read from the rendered page, so the page
  carries nothing extra, and a code block's header and copy button are left out and long code is cut. It is split at
  the headings, each piece is summarised within the model's input limit, and the summaries are summarised again until
  they fit in one request, with a request the model finds too large halved and tried again. The model runs on the
  reader's own device and nothing is requested, so the Content Security Policy and the `Permissions-Policy` header are
  unchanged and no key or setting is needed. The result is shown as text, kept in memory for the visit and not stored,
  and labelled as written by a model.
- Search (`/search?q=`) runs on the server over the files the reader already holds in memory, so it asks GitHub
  for nothing once the catalog is built. A result has every word of the query, in any order and ignoring case, in
  the title, the path, the summary or the text (not the rest of the front matter). Words are matched as plain text, never as an expression,
  and a query is cut to 100 characters, 8 words and 50 results. Marked words are built as elements from the split
  text, never as HTML.
- File history (`/history/<path>`), earlier versions (`/version/<path>?at=<sha>`), comparisons
  (`/compare/<path>?from=<sha>&to=<sha>`) and the list of what changed since an earlier version
  (`/changes/<path>`, with `?since=<sha>` or `?date=YYYY-MM-DD`) are read with the signed-in user's token through the
  commits and contents endpoints. Only a file the repository's own listing holds (a plan, a doc or the README) is
  asked about, and a commit is read only when it is one of the commits that changed that file, from the latest 100 the
  history lists; a request can never make the app read anything else. Histories and old versions are cached in memory
  only, like the rest, and never go stale because a commit does not change. The comparison is made on the server,
  line by line, and is refused past 5,000 lines on a side or when the two differ too much to compare cheaply. History
  follows a path, so it does not continue across a rename.
- What changed (`/changes/<path>`) compares the latest version with an earlier one section by section, on the server.
  Without a query it uses the version before the latest, `since` names one of the file's own commits, and `date` picks
  the newest commit made on or before that day in UTC, or the first version when the day is before it. A `since` that is
  not one of the file's commits is a 404, and a `date` that is not a real day is ignored. Sections start at Markdown
  headings outside code fences, and the front matter and the intro form the first one. Two versions are matched by
  heading text, a section whose body is the same under a new heading is called renamed, and each changed section is
  compared line by line with the same limits as above, so one that is too large is listed without its lines. Titles and
  lines are shown as text, never as markup.
- The log page (`/log/<path>`) shows the entries of a plan's or doc's `Log` section, the top-level bullets under a
  heading called Log that end at the next heading of the same or a higher level, ignoring headings inside code
  fences. It loads the document like the Read page does and reads nothing else. A bullet that starts with a real
  `YYYY-MM-DD:` date is dated and any other is an undated entry. The Log tab and the page exist only when at least
  one entry is dated, and the page is a 404 otherwise. The README and earlier versions have no Log tab. Each entry's
  text goes through the same sanitising Markdown pipeline as the document.
- Repository content is read through the GitHub API with the signed-in user's own token, and cached only in the
  memory of one server instance, keyed by blob SHA and bounded in size (text and image bytes each have a limit). Nothing is written to disk, to a data
  store or to Vercel's data cache, so a new server instance starts empty. Each request first asks GitHub whether
  the branch head changed, with a conditional request that uses no rate limit when nothing has, and that request
  also makes GitHub check the user's access.
- `next.config.ts` sends the same headers on every route, static files included: HSTS for two years with
  subdomains and no preload, `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`,
  `X-Frame-Options: DENY`, a `Permissions-Policy` that switches off every feature the app does not use,
  `Cross-Origin-Opener-Policy` and `Cross-Origin-Resource-Policy` set to `same-origin`, and
  `X-Robots-Tag: noindex, nofollow`. `Cache-Control: private, no-store` goes on everything except
  `/_next/static` and `/_next/image`, which stay cacheable.
- With `PUBLIC_SITE=on`, the gate answers a `GET` or `HEAD` of `/` without a session by rewriting it to `/welcome`, the
  public home page, after the same session check, so an unusable cookie is still cleared. Every other request without a
  session is answered as before. A request for `/welcome` is redirected to `/`, on or off. Signing out lands on `/` when
  the page is on. The page is in `src/features/site/`, has a root layout of its own that always uses the light scheme: the page draws its own dark ground, and the app's components on its light panels stay light. A handle
  in its opening window moves the split between raw Markdown and the rendered page, set from a script as a custom property, and ESLint
  stops it importing anything that reads GitHub, the session or the repository's files. It is the only page search engines
  may list: the gate answers it with `X-Robots-Tag: index, follow` in place of the usual `noindex, nofollow`, and it has
  its own title, description, canonical address (from `APP_ORIGIN`) and picture for shared links, which is a committed
  file served with the build's static files. Below 1024
  pixels wide its header links are in a menu, the browser's own popover, so it works without a script.
- `src/proxy.ts` runs on every request except those two, `favicon.ico` and `robots.txt`, and sets a
  nonce-based Content Security Policy with `strict-dynamic` on each response it handles. The dev server also
  allows `unsafe-eval` and inline styles, which its overlay needs, and production never does. Images may load
  from the app itself and from `avatars.githubusercontent.com`, which serves the profile picture in the sidebar.
  Requests under `/api/files/` get the image policy above instead, with no nonce.
- `scripts/ci/smoke/smoke.mjs` requests every route without a session and checks status, body and headers, including the two
  editor pages and a signed-out post to each save action, which must answer a redirect to sign-in with
  `Cache-Control: private, no-store`. It runs in CI and, after a release, against production:
  `bun run smoke https://planshelf.vercel.app`.
- Saving (`src/lib/github/write/`) makes one commit on the repository's default branch with the signed-in user's
  token, holding every file of the save at once. It reads the branch head, refuses when the head is not the one the
  editor started from, builds the tree and the commit with the author and committer set to `PLANS_COMMIT_NAME` and
  `PLANS_COMMIT_EMAIL`, and moves the branch without force, so a push made in the meantime is never overwritten. It
  writes only to the repository named by `PLANS_REPO_OWNER` and `PLANS_REPO_NAME`, fixed when the writer is created
  and never taken from a request, and only to `INDEX.md` and Markdown files one level below a project folder under
  `plans/` or `docs/`. It does not refresh tokens: the request gate does that, and an expired token is reported so
  the user signs in again. Its failures are logged as one fixed line with an HTTP status, with no token, repository
  name, path or text.
- The editor (`/edit/<path>`, reached from the Edit tab of a plan or doc) is the one caller. It has no route handlers:
  its two buttons, Review and Save, post to one server action, and its live preview posts to another, so Next.js
  accepts them only by POST and compares the request's origin with the host. Each action checks the session and the
  allowlist again. Both run in the page's own request, so the request gate has already refreshed a token that was
  about to expire. Save works everything out on the server from what GitHub holds: it opens the repository as the
  signed-in user, refuses when the head is not the one the editor loaded, reads the file and the index at that head,
  prepares the files with the authoring rules and makes one commit holding the entry and its index row. Nothing
  taken from the form names a file other than the entry's own path, which has to be a plan or a doc the repository
  lists. The text is scanned for secrets with no way to save past a finding. The scan looks for credential patterns, with one exception: a value after a `--flag=` that is only lower-case or only upper-case words joined by hyphens or underscores is read as a resource name, such as a secret's name in a command, and not as a credential. A failure leaves the page as it was, so
  the text the user typed is kept, and says why in fixed words. The preview renders with the same sanitising pipeline
  as the document page and is limited to 900,000 characters. A save redirects to the document.
- The New page (`/new`, linked from the sidebar and the command palette) makes a plan or a doc the same way, through
  one server action for Review and Save, and the same preview action. It reads the repository only to list the
  projects and the entries a new one could replace, and sends the page nothing of any file's content. Save works the
  new file, its row in the index and the change to an entry it replaces (abandoned for a plan, archived for a doc)
  out on the server and commits them together. The project has to exist, unless the user chose a new one on purpose,
  and a new project's name has to be kebab-case and unused. The file's date and the dates in it come from
  `PLANS_TIMEZONE`, and the commit subject is `Add <project> plan: <title>`, cut at 72 characters. The text it starts from is
  built into the app.

- What the write path is held to, by tests that fail the build: `write-callers.test.ts` reads the source and allows only
  the two `perform` modules to ask for the writer, only from files that start with `"use server"`, and only the three
  action files to exist, each calling `requireUser()` before it reads anything from the form, with no route handler
  touching the writer. Values that go into front matter may not hold a line break of any kind the reader splits on
  (including `\r`, `\x85` and the Unicode line and paragraph separators) or a control character, a title may not hold
  `](` or end in a backslash, and `supersedes` and `related` must be writable entry paths. The live preview is attacked
  with the same vectors as the document page. The session cookie is `SameSite=Lax`, which lets the cookie through on
  GitHub's redirect back and is not sent on a cross-site `POST`, which Next.js refuses by origin as well.

## Tracking

- The GitHub project "Planshelf" on the owner's account, linked to this repository. It holds issues only.
- Its Status field has four options: Todo, In Progress, In Review and Done. Sessions set them with
  `bun run status` (`scripts/maintainer/set-status.mjs`), and the project's built-in workflows move an item to Done when its
  issue is closed.
- Milestones group the issues: "Scaffold, sign-in and security baseline", "Read path", "Finding and history", "Modern UI",
  "Modern UI refinements", "Documentation", "Summaries" and "Codebase structure".
- Labels: the GitHub defaults plus `security`, `accessibility` and `refactor`.
- Each pull request closes one issue with `Closes #N` and targets `main`. Release pull requests, from `main` into
  `release`, are the exception.
