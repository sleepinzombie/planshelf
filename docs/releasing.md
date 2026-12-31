# Releasing

How a change gets from `main` to production, how versions are chosen, and what to do when something goes wrong.
[AGENTS.md](../AGENTS.md) holds the short rules every session follows; this guide explains them with examples.
[baseline.md](baseline.md) lists the repository settings and workflows involved.

## The model in one minute

- `main` is what is being worked on. Pull requests are squash-merged into it, and Vercel deploys it to the preview
  address.
- `release` is what is live. Vercel deploys it to production. It moves only through a release pull request from
  `main`, merged with a merge commit.
- The version lives in `package.json` and follows [semantic versioning](https://semver.org): `major.minor.patch`,
  with no pre-release part.
- A release is the tag `v<version>`, and a GitHub Release with the same name and generated notes. A workflow creates
  both when `release` moves. Nobody creates tags or releases by hand.
- Because nothing is pushed to `release` directly, the version is raised on `main` first, in a small pull request of
  its own, and only then does the release pull request go out.

```mermaid
flowchart LR
  A["Work merges to main"] --> B["bun run bump on chore/release-vX.Y.Z"]
  B --> C["Bump PR into main: chore: release vX.Y.Z"]
  C --> D["Release PR, main into release: chore: release vX.Y.Z"]
  D --> E["Vercel deploys production"]
  D --> F["Workflow tags vX.Y.Z and publishes the release"]
  E --> G["bun run smoke against production"]
```

## Choosing the version

Versions follow the Conventional Commit types of the pull requests merged since the last release. Squash merges
make each pull request one commit on `main`, with the pull request title as its subject, so the titles decide.

| What is in the release | Bump | Example |
| --- | --- | --- |
| A breaking change: a `!` after the type, or a `BREAKING CHANGE:` line in the commit body | major | `1.4.2` to `2.0.0` |
| At least one `feat` | minor | `1.4.2` to `1.5.0` |
| Anything else (`fix`, `docs`, `chore`, `ci`, `refactor`, `test`, `style`) | patch | `1.4.2` to `1.4.3` |

`bun run bump` suggests the level from the commits and writes it into `package.json`. It also gives the lines under
"Unreleased" in [CHANGELOG.md](../CHANGELOG.md) that version and today's date. You can override the level:

```sh
bun run bump           # the level the commits suggest
bun run bump minor     # a level: major, minor or patch
bun run bump 1.0.0     # an exact version, which is how the first release is set
```

It refuses a version that is not higher than the latest release tag, and it bumps from the latest tag, or from
`package.json` when nothing has been released yet. The first release is `v1.0.0`, so the first bump is
`bun run bump 1.0.0`. The suggestion only reads commit messages and cannot know what is breaking for users, so
look at what it suggests and override it when it is wrong.

## Releasing, step by step

1. **Check `main` is ready.** The pull requests you want to ship are merged, `main` is green, and the preview
   address works.
2. **Raise the version.** Start from an up-to-date `main`, on a branch named `chore/release-v<version>`, and run
   the bump:

   ```sh
   git switch main && git pull
   git switch -c chore/release-v1.1.0
   bun run bump
   # package.json is now 1.1.0 (suggested by the commits since the last release: minor).
   ```

   The branch name has to start with `chore/release-v`. That is how CI knows this pull request finishes no issue.
3. **Open the bump pull request into `main`.** One commit, changing the version and the changelog's heading. Read
   the new section first: it is what people using the app will see. If nothing they can notice changed, say so in a
   line such as "Behind-the-scenes updates." under "Unreleased" before running the bump, which refuses an empty one.

   ```
   Title: chore: release v1.1.0
   Body:  Raises the version to 1.1.0 for the next release.
   ```

   There is no `Closes #<number>`: `linked-issue` is skipped for branches that start with `chore/release-v`.
   `checks` and `leak-check` run as usual. Squash-merge it once they pass.
4. **Open the release pull request from `main` into `release`.**

   ```sh
   gh pr create --base release --head main --title "chore: release v1.1.0" --body "$(cat <<'EOF'
   Going out:

   - #<number> feat: render Markdown like GitHub
   - #<number> fix: wrong status for unknown API paths
   - #<number> docs: tidy the baseline
   EOF
   )"
   ```

   The description lists the pull requests going out, without closing keywords. `checks`, `leak-check` and
   `release-version` must pass; `linked-issue` is skipped. Merge it with a **merge commit**, never by squashing.
5. **Let the workflow run.** On the push to `release`, `.github/workflows/release.yml` reads the version, creates
   the tag `v1.1.0` and publishes the release. Vercel deploys production at the same time. Check that the workflow
   succeeded and that the release is listed.
6. **Check production.** Run the smoke test against it and fix anything that fails on `main` first:

   ```sh
   bun run smoke https://planshelf.vercel.app --site
   ```

   `--site` expects the public home page, which is on in production. Leave it out if the page is turned off.

Opening and merging the bump pull request and the release pull request each need the owner's go-ahead.

## Example: the first release

The package starts at `0.1.0` with no tags.

```sh
git switch -c chore/release-v1.0.0
bun run bump 1.0.0
# package.json is now 1.0.0 (given on the command line).
```

The bump pull request is `chore: release v1.0.0`, and the release pull request has the same title, with a
description listing everything that has ever been merged to `main`. After the merge, the workflow creates `v1.0.0`.
Because no earlier release exists, its generated notes list every pull request since the start.

## What CI checks

| Where | Check | What it does |
| --- | --- | --- |
| Bump pull request into `main` | `checks`, `leak-check` | The usual checks. `linked-issue` is skipped for `chore/release-v*` branches |
| Release pull request into `release` | `checks`, `leak-check` | The usual checks |
| Release pull request into `release` | `release-version` | `scripts/release/check-version.mjs`: fails unless `package.json` holds a plain `major.minor.patch` version, `v<version>` is not already a tag, the version is not lower than the latest release, and `CHANGELOG.md` has a section for it with nothing left under "Unreleased" |
| Push to `release` | `publish` (release workflow) | Tags and publishes. Fails with a clear message when the version is invalid or its tag exists |

`release-version` is what stops a release that forgot its bump before production moves, not after.

## What the release workflow does

`.github/workflows/release.yml` runs on every push to `release`, one at a time:

1. It stops, successfully, if a release already targets this commit, so a re-run does nothing.
2. It reads `version` from `package.json` at the release commit, through the GitHub API, and refuses anything that is
   not `major.minor.patch`.
3. It refuses to go on if the tag `v<version>` already exists.
4. It creates the tag on the release commit and publishes a GitHub Release named after it, marked as the latest,
   with notes generated by GitHub: "What's Changed" with a line for each pull request since the previous release,
   and a link to the full comparison.

It has no permission except `contents: write` for its one job, uses no third-party actions, and reads only GitHub's
own context and `package.json`, so nothing a contributor writes in a pull request can reach its shell.

## Troubleshooting

| Problem | Cause and fix |
| --- | --- |
| `release-version` fails with "already released" | The version was not raised. Do steps 2 and 3, merge the bump into `main`, and the release pull request picks it up |
| `release-version` fails with "no entries for" or "still has entries under Unreleased" | The version was changed without the bump, or a change merged after it. Fix `CHANGELOG.md` on `main`, and the release pull request picks it up |
| `release-version` fails with "lower than the latest release" | The version was set by hand to something older. Run `bun run bump` again on a fresh branch |
| `bun run bump` says the version is not higher than the latest release | An explicit version was given that already exists or is older. Give a higher one, or a level |
| The suggestion is wrong, for example a breaking change in a `fix` commit | The suggestion only reads commit messages. Override it: `bun run bump major` |
| The workflow fails after the merge | Read its log. The release PR check normally catches the cause first. Fix the version on `main` and release again. Do not push to `release` or delete the tag to "retry" |
| The workflow succeeded but there is no release | Check the Actions tab. If the run was skipped because `release` did not change, nothing was released |
| Wrong notes on a release | Edit the release on GitHub. The notes are generated text and do not affect the tag |

## Hotfixes and rollbacks

- **Hotfix:** a fix for production is a normal pull request into `main`. Then bump (usually a patch) and release as
  above. Nothing is ever pushed to `release` directly.
- **Rollback:** revert the pull request on `main`, then release a new patch version. History only moves forward,
  and the tags stay true to what shipped. For an emergency, Vercel can promote an earlier production deployment
  from its dashboard without any git change; follow it with a proper fix and release so `release` matches what is
  live.

## Why it is built this way

- **Two pull requests per release.** Nothing may be pushed to `release`, and the version has to be in the code that
  ships. So the version is raised on `main` first, and the release pull request carries it over.
- **The tag is created after the merge.** A tag made when the bump was merged would sit on `main` before production
  had moved. Creating it when `release` moves keeps a tag meaning "this is what was deployed".
- **A changelog written by hand.** The release notes on GitHub list the pull requests, whose titles are written for
  contributors. [CHANGELOG.md](../CHANGELOG.md) says the same releases in the words of someone using the app, leaves
  out what they cannot notice, and is built into the app, so its Changelog page always matches the running version.
- **No release tooling.** Tools such as release-please, Changesets and semantic-release open their own pull requests
  or push on their own. Here that needs a token that can trigger the required checks, and a third-party action with
  write access. The small scripts in `scripts/release/` do the only parts that need code: suggesting the bump and
  checking the version.
