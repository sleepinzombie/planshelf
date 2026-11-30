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

## License

[MIT](LICENSE)
