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
bun run lint
bun run typecheck
bun run test
bun run build
```

`bunfig.toml` pins the public npm registry, so `bun.lock` never points at a private mirror.

Every route is rendered on request. Nothing is generated at build time or cached by a CDN.

## Conventions

- Branches are `<type>/<slug>` and commit subjects are `<type>: <summary>`, following
  [Conventional Commits](https://www.conventionalcommits.org) (`feat`, `fix`, `chore`, `docs`, `refactor`,
  `test`, `ci`).
- Every file opens with a JSDoc block tagged `@file`, and every function has a JSDoc block. Exported helpers
  include an `@example` when their use is not obvious. TypeScript files leave types to TypeScript; JavaScript
  files declare them in JSDoc.
- Functions are arrow functions bound with `const`. Next.js pages and layouts are written as
  `const Page = () => ...` followed by `export default Page`.
- ESLint enforces the last two points, so `bun run lint` fails when they are not followed.
- Work is tracked as issues on the repository's GitHub project, and each pull request links the issue it closes.

## License

[MIT](LICENSE)
