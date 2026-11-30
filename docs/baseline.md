# Foundation and security baseline

What is set up around the Planshelf code: repository settings, CI, hosting, sign-in and tracking. Each item says
whether it is in place or which issue tracks it. Update this file in the same pull request as any change to these.

## Repository settings

| Setting | State |
| --- | --- |
| Visibility | Public |
| Secret scanning and push protection | On |
| Dependabot alerts and security updates | On |
| Dependabot version updates | On, weekly, for Bun packages and GitHub Actions (`.github/dependabot.yml`) |
| Branch protection on `main` | Pending, #17: pull request required, `checks`, `leak-check` and `linked-issue` required and up to date, 0 approvals, no force push or deletion, enforced for admins |
| CodeQL | Pending, #17: default setup for JavaScript/TypeScript and GitHub Actions, once code is on `main` |
| Secret scanning for non-provider patterns and validity checks | Not available: they need the paid GitHub Secret Protection |

## CI

`.github/workflows/ci.yml` runs on every pull request and on pushes to `main`, with read-only permissions and
actions pinned to full commit SHAs.

| Job | What it does |
| --- | --- |
| `checks` | `bun install --frozen-lockfile`, then lint, typecheck, test and build |
| `leak-check` | `scripts/check-leaks.mjs`: fails if tracked files, the commit messages being added, or the pull request title or body mention the repository Planshelf reads. Fails closed when its secrets are missing |
| `linked-issue` | `scripts/check-linked-issue.mjs`: fails if the pull request description has no closing reference such as `Closes #12`. Skipped for Dependabot |

### CI secrets

| Secret | Stores | Used by |
| --- | --- | --- |
| `PLANS_REPO_OWNER` | Actions and Dependabot | `leak-check` |
| `PLANS_REPO_NAME` | Actions and Dependabot | `leak-check` |

Dependabot's pull requests can only read the Dependabot store, so both secrets live in both stores. If the
repository Planshelf reads is renamed or moved, update all four values and the matching environment variables in
Vercel.

## Rendering and caching

- The root layout exports `dynamic = "force-dynamic"`, so every route renders on request. The build output marks
  every route `ƒ (Dynamic)`.
- `cacheComponents` and `partialPrefetching` are off in `next.config.ts`. They prerender static shells, which
  cannot carry a per-request Content Security Policy nonce.
- `public/robots.txt` disallows everything, and the root metadata sets `noindex, nofollow`.
- `poweredByHeader` is off.

## Hosting

| Item | State |
| --- | --- |
| Vercel project on the Hobby plan, served at `planshelf.vercel.app`, production branch `main`, no custom domain | Pending, #3 |
| Vercel Authentication on preview deployments | Pending, #3 |
| Production environment variables marked Sensitive, none on previews | Pending, #3 |
| Firewall rule: `/auth/*`, fixed window of 60 seconds, 20 requests per IP, answer 429 | Pending, #8 |

## Environment variables

None are read yet. Sign-in (#5) and the GitHub client (#9) use these; `.env.example` will list them without values.

| Variable | Purpose |
| --- | --- |
| `GITHUB_APP_CLIENT_ID` | The Planshelf GitHub App's client ID |
| `GITHUB_APP_CLIENT_SECRET` | Its client secret |
| `SESSION_SECRET` | At least 32 random characters, used by iron-session to encrypt the session cookie |
| `ALLOWED_GITHUB_USER_IDS` | Comma-separated numeric GitHub user IDs allowed to sign in |
| `PLANS_REPO_OWNER` | Owner of the repository Planshelf reads |
| `PLANS_REPO_NAME` | Its name |
| `APP_ORIGIN` | `https://planshelf.vercel.app` in production, `http://localhost:3000` locally |

## GitHub App

Pending, #4. A GitHub App named Planshelf, owned by the repository owner's account:

- Homepage `https://planshelf.vercel.app`.
- Callback URLs `https://planshelf.vercel.app/auth/callback` and `http://localhost:3000/auth/callback`.
- User token expiry on, device flow off, webhook off.
- Repository permissions: Contents and Metadata, both read-only. No account permissions.
- Installable only on the owner's account, and installed only on the repository Planshelf reads.
- A client secret and no private key.

Content is always read with the signed-in user's token, so the app's own permissions only bound what that token can
do.

## Sign-in and the request gate

Pending, #5 and #6.

- The GitHub App's user authorisation flow, with `state` and PKCE.
- An iron-session cookie: `httpOnly`, `Secure`, `SameSite=Lax`, 8 hours, renewed on each token refresh, and capped
  at 7 days from sign-in.
- A request gate in `src/proxy.ts`: anonymous pages redirect to sign-in, anonymous API calls get 401, and users
  outside the allowlist get 403.

## Security headers

Pending, #7. Every response carries:

- a nonce-based Content Security Policy with `frame-ancestors 'none'`;
- HSTS, `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff` and `X-Frame-Options: DENY`;
- a restrictive `Permissions-Policy`, and same-origin COOP and CORP;
- `X-Robots-Tag: noindex, nofollow`;
- `Cache-Control: private, no-store`.

A smoke script checks all of this against production.

## Tracking

- The GitHub project "Planshelf" on the owner's account, linked to this repository. Its built-in workflows move
  items to Done when an issue is closed or a pull request is merged.
- Three milestones: "Scaffold, sign-in and security baseline", "Read path" and "Finding and history".
- Labels: the GitHub defaults plus `security`.
- Each pull request closes one issue with `Closes #N` and targets `main`.
