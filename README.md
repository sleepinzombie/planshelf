# Planshelf

A private, sign-in only web viewer for a Markdown repository of engineering plans and docs.

Planshelf reads plans and docs from a private GitHub repository through the GitHub API and renders them as a
browsable, searchable site. It is read-only for now. Only allowlisted GitHub accounts can sign in, and content is
fetched with the signed-in user's own GitHub token, so GitHub itself confirms access to the private repository.

The repository it reads is configured through environment variables, never in the code.

## Status

Early development.

## License

[MIT](LICENSE)
