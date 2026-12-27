## Summary

<!-- What this pull request changes and why, in a sentence or two. -->

## Changes

<!-- The main changes, one per line. -->

-

## How to test

<!-- Steps a reviewer can follow, with the commands or URLs to use. -->

1.

## Screenshots

<!-- For a change anyone can see, attach light and dark screenshots of each changed view. Make them with `bun run screenshots <view> --out <folder outside the repository>` and attach them with `gh pr edit --attach`. They come from made-up fixtures, never from a signed-in session. Write "N/A, nothing visible changes" otherwise. -->

## Linked issues

<!-- The issue this pull request finishes, as "Closes #<number>". CI fails without one. Mention any other related issue with "Relates to #<number>". -->

Closes #

## Checklist

- [ ] The branch is named `<type>/<slug>` and every commit subject is `<type>: <summary>` (Conventional Commits).
- [ ] `bun run format:check`, `bun run lint`, `bun run typecheck`, `bun run test` and `bun run build` pass locally.
- [ ] Every new or changed file opens with a `@file` block, and every function has a JSDoc block, with an `@example` where usage is not obvious.
- [ ] Functions are arrow functions bound with `const`.
- [ ] Nothing here (code, tests, fixtures, commit messages or this description) names or links the repository Planshelf reads, or includes its content.
- [ ] No secrets, tokens or `.env` values are committed.
- [ ] Any screenshots show made-up fixture content only, not a signed-in session, and are attached, not committed.
- [ ] New routes render on request and are not cached publicly.
- [ ] Documentation is updated where behaviour changed.
- [ ] A change people using the app can notice has a line under "Unreleased" in `CHANGELOG.md`.
