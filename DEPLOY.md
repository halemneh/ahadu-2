# Running Ahadu

How the site, the npm package and the VS Code extension are hosted and
released, what needs a person and when, and what to do when something breaks.
Almost everything is automatic. This file is for the rest.

## What runs where

| Piece | Where | How it updates |
| --- | --- | --- |
| The site, ahaducode.com | GitHub Pages | `pages.yml`, on every push to `main` |
| DNS for ahaducode.com | Cloudflare (nameservers `sage`, `tessa`) | By hand, rarely |
| The domain registration | Squarespace Domains | Renews yearly; see [Deadlines](#deadlines) |
| The contact form's endpoint, `contact.ahaducode.com` | A Cloudflare Worker (`tools/contact-worker/`) | By hand, with `wrangler deploy` |
| Contact mail | A Proton mailbox | — |
| `@halemneh/ahadu` on npm | npm | `release.yml`, when a `v…` tag is pushed |
| `ahadu.ahaducode` in VS Code | Visual Studio Marketplace (Open VSX not yet) | `release.yml`, when a `vscode-v…` tag is pushed |
| Dependencies and pinned actions | Dependabot | Weekly and monthly pull requests; minor and patch ones merge themselves |
| Watching all of it | `health.yml`, daily | Opens an issue when something fails |

Every account above belongs to one person. Keep a private list of them, with
where each one's recovery codes are, and set a GitHub account successor
(Settings → Account → Successor), so the project can outlive a lost phone.

## Deadlines

The things that expire, and what keeps each from expiring. The daily health
check watches the first two and fails — opening an issue — a month and three
weeks ahead respectively.

- **The domain**, every year (next: 2 March 2027). Keep auto-renew on at
  Squarespace with a card that has not expired, and two-factor sign-in on the
  account. Moving the registration to Cloudflare Registrar, where the DNS
  already is, renews at cost and leaves one account fewer.
- **GitHub's certificate for the site**, every 90 days. GitHub renews it by
  itself, **but only if the domain points straight at GitHub.** With
  Cloudflare's proxy (the orange cloud) on `ahaducode.com` or `www`, GitHub
  cannot see the domain and the renewal fails; when the old certificate
  lapses, Cloudflare refuses to connect to the site and every page fails. Keep
  both records **DNS only** (the grey cloud). The contact subdomain is the
  one name that stays proxied, because the Worker lives there.
- **The Visual Studio Marketplace token** (`VSCE_PAT`), if one is set: at
  most a year. The release job skips the Marketplace when the secret is
  missing, and the `.vsix` is still on the GitHub Release to upload by hand.
- **The contact mailbox.** Free Proton accounts unused for a year may be
  deleted. Read it now and then, or forward it somewhere that is read.

## The site

Static files, built from this repository and uploaded to GitHub Pages as an
artifact; nothing built is committed.

```sh
npm run site:build     # → tools/site/dist/, playground included
```

`pages.yml` runs `npm run check` and `npm run site:build` before it deploys,
so a commit that fails the tests, or a lesson whose code does not print what
the page says, never reaches the web. CI runs the same on every pull request.

### DNS

The apex has GitHub's four A and four AAAA records, and `www` a CNAME. All
**DNS only**, for the reason under [Deadlines](#deadlines):

```
A     ahaducode.com       185.199.108.153
A     ahaducode.com       185.199.109.153
A     ahaducode.com       185.199.110.153
A     ahaducode.com       185.199.111.153
AAAA  ahaducode.com       2606:50c0:8000::153
AAAA  ahaducode.com       2606:50c0:8001::153
AAAA  ahaducode.com       2606:50c0:8002::153
AAAA  ahaducode.com       2606:50c0:8003::153
CNAME www.ahaducode.com   halemneh.github.io
```

The custom domain is set on the Pages site, and `tools/site/public/CNAME`
republishes it on every deploy; without that file GitHub clears the domain
whenever Actions deploys. To see where things stand:

```sh
dig +short ahaducode.com A          # GitHub's addresses, not Cloudflare's
gh api repos/halemneh/ahadu-2/pages --jq '.https_certificate'
```

### What GitHub Pages does not do

- **No redirects.** `/` reaches `/am/` through a meta refresh in the
  generated `index.html`; that is the only reason the root works.
- **No custom headers.** `_headers` and `_redirects` are ignored. Cache
  headers are GitHub's, ten minutes; the offline worker makes up the rest.
- **Jekyll** never runs: the site is deployed as an Actions artifact, which
  GitHub serves as it is. (`tools/site/public/.nojekyll` is for a host that
  publishes from a branch; the artifact upload leaves dotfiles out, and
  nothing here needs them.)
- **404s** come from `/404.html`, bilingual, because the URL that failed is
  all there is to go on.

Any other static host would do, given directory indexes (`/am/ተማር/` serves
its `index.html`) and UTF-8 paths. Nothing else is required: no headers, no
server code, no cross-origin isolation.

### The contact endpoint

The footer's **Contact** form posts to `https://contact.ahaducode.com/`. Its
source and how to deploy it are in `tools/contact-worker/README.md`; it is
deployed by hand and no workflow touches it. When it is unreachable the form
says so, keeps what was typed and offers the GitHub link instead, so the site
never depends on it.

## Watching it

`health.yml` runs `tools/site/health.mjs` every day against the live site:
the pages, the playground's bundle and worker, the sitemap, every internal
link, the certificate a reader sees, GitHub's own certificate, the domain's
registration, and the contact endpoint. Run it yourself any time:

```sh
npm run site:health
node tools/site/health.mjs --skip-external
```

A failure opens an issue titled "The daily site health check is failing" (and
comments on it while it stays open), and GitHub also mails the failed run.
Close the issue once the site is healthy again.

**The sixty-day rule.** GitHub disables a public repository's scheduled
workflows after 60 days with no activity, and their own runs do not count.
The `keepalive` job pushes one empty commit when nothing else has been pushed
in 50 days, and Dependabot's merges usually make even that unnecessary. If the
Actions tab ever shows the workflow disabled:

```sh
gh workflow enable health.yml
```

## Releasing

Releases are tags. Bump the version in a pull request, merge it, then tag
that commit on `main` and push the tag; `release.yml` does the rest and makes
a GitHub Release whose notes list the merged pull requests. A tag that does
not match the version is refused, and a version already published is
skipped, so pushing a tag twice is harmless.

### The npm package

```sh
npm version patch --no-git-tag-version   # or minor, major; VERSION in src/index.ts too
# …pull request, review, merge…
git switch main && git pull
git tag v2.0.2 && git push origin v2.0.2
```

It publishes with npm **trusted publishing**: npm trusts this workflow to
publish this package and checks that with a short-lived token from GitHub, so
there is no npm token to store or renew, and provenance is attached on its
own. Set up once, on npmjs.com → the package → Settings → **Trusted
publishing** → GitHub Actions: organization or user `halemneh`, repository
`ahadu-2`, workflow filename `release.yml`. After the first release through
it, the same page can require it ("disallow tokens"), which closes the door
on a stolen login publishing anything.

To publish from your own machine instead — before trusted publishing is set
up, say — `npm login`, then `npm publish` from a clean, up-to-date `main`.
`prepublishOnly` runs every check first. To see what would ship:

```sh
npm pack --dry-run
```

### The VS Code extension

Bump `version` in `editors/vscode/package.json` and add a `CHANGELOG.md`
entry, merge, then:

```sh
git tag vscode-v0.2.3 && git push origin vscode-v0.2.3
```

The job builds the interpreter into the extension, packages the `.vsix`,
attaches it to a GitHub Release, and publishes it:

- to the **Visual Studio Marketplace** when the repository has a `VSCE_PAT`
  secret: an Azure DevOps personal access token with the *Marketplace
  (Manage)* scope, for the `ahadu` publisher (dev.azure.com → User settings →
  Personal access tokens; at most a year).
- to **Open VSX**, for VSCodium, Cursor and other editors, when it has an
  `OVSX_PAT` secret: a token from open-vsx.org, after creating the `ahadu`
  namespace there (`npx ovsx create-namespace ahadu -p <token>`).

Without either secret, upload the `.vsix` from the GitHub Release by hand on
the publisher's page (marketplace.visualstudio.com/manage → ⋯ → Update).

The extension's ID is `ahadu.ahaducode`: publisher `ahadu`, name
`ahaducode` (another extension already had the name Ahadu). A publisher's ID
cannot be changed, so `publisher` in its `package.json` must stay `ahadu`. If
a keyword or built-in changes, run `npm run vscode:grammar`; the tests fail
until the grammar matches the lexer.

## Dependencies

Dependabot opens one grouped pull request a week for npm minor and patch
updates and one a month for the pinned actions. `dependabot-automerge.yml`
waits for CI on each and merges it if every job passed; a failure, or a
major update, waits for a person. The published package has no runtime
dependencies, so all of this is tooling.

`main` has one ruleset: no force-pushes and no deletion. It does not require
CI to pass, because a personal repository's rules cannot exempt the health
check's keep-alive commit; pull requests are merged after CI by the people
(and the workflow) merging them instead.

Security features on the repository: Dependabot alerts and security
updates, secret scanning with push protection, private vulnerability
reporting (SECURITY.md), and CodeQL's default setup.
