# Planshelf

A private, sign-in only web viewer for a Markdown repository of engineering plans and docs.

Planshelf reads plans and docs from a private GitHub repository through the GitHub API and renders them as a
browsable, searchable site. It is read-only for now. Only allowlisted GitHub accounts can sign in, and content is
fetched with the signed-in user's own GitHub token, so GitHub itself confirms access to the private repository.

The repository it reads is configured through environment variables, never in the code.

## Status

Early development.

## Development

Planshelf uses [Bun](https://bun.com) to install packages and run scripts. Next.js itself runs on Node 24.

```sh
bun install
bun run dev        # http://localhost:3000
bun run format
bun run format:check
bun run lint
bun run typecheck
bun run test
bun run build
bun run smoke <origin>  # checks every route on a running server, such as http://localhost:3000
bun run bump            # sets the version for the next release
```

`bunfig.toml` pins the public npm registry, so `bun.lock` never points at a private mirror.

Copy `.env.example` to `.env.local` and fill in the values; [docs/baseline.md](docs/baseline.md) describes each one.

How versions and releases work is in [docs/releasing.md](docs/releasing.md).

Every route is rendered on request. Nothing is generated at build time or cached by a CDN.

## Conventions

The full rules for contributors and coding agents are in [AGENTS.md](AGENTS.md). What is set up around the code
(repository settings, CI and its secrets, hosting, rendering and caching, tracking) is described in
[docs/baseline.md](docs/baseline.md).


- Branches are `<type>/<slug>` and commit subjects are `<type>: <summary>`, following
  [Conventional Commits](https://www.conventionalcommits.org) (`feat`, `fix`, `chore`, `docs`, `refactor`,
  `test`, `ci`).
- Every file opens with a JSDoc block tagged `@file`, and every function has a JSDoc block. Exported helpers
  include an `@example` when their use is not obvious. TypeScript files leave types to TypeScript; JavaScript
  files declare them in JSDoc.
- Functions are arrow functions bound with `const`. Next.js pages and layouts are written as
  `const Page = () => ...` followed by `export default Page`.
- ESLint enforces the last two points, so `bun run lint` fails when they are not followed.
- Work is tracked as issues on the repository's GitHub project, moved through Todo, In Progress, In Review and Done
  with `bun run status <issue> <status>`. Each pull request finishes one issue and says so
  with a line such as `Closes #12`; CI fails without one. Merging into `main` closes the issue and moves it to Done
  on the board.
- Every pull request for an issue targets `main`. Work that builds on an open pull request waits until it is merged,
  so the closing reference always takes effect.
- `main` deploys to a preview address behind Vercel sign-in, and `release` to production. A release is a pull
  request from `main` to `release`, merged with a merge commit; [AGENTS.md](AGENTS.md) has the details.

## License

[MIT](LICENSE)
