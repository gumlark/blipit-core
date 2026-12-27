# Public npm release plan

Proposed rollout only. Keep the existing GitHub Release tarballs available for anonymous installs and rollback. The private workspace root stays private.

## First release

1. Confirm that Gumlark controls the npm scope and has publish access to `@gumlark/blipit-core`, `@gumlark/blipit-components`, `@gumlark/blipit-tv`, `@gumlark/blipit-saves`, `@gumlark/blipit-physics` and `@gumlark/blipit-config`. Check each name and version on the public registry. Get owner approval before staging. [npm creates a public placeholder for a new name](https://docs.npmjs.com/staged-publishing/).
2. Use one reviewed release commit, matching workspace versions, lockfile and Git tag. Follow [semantic versioning](https://docs.npmjs.com/about-semantic-versioning/). While on 0.x, document incompatible changes in a new minor release. Preserve existing imports and record peer requirements.
3. Run the checks below on Node 24 with a pinned npm CLI supporting staging (11.15.0 or newer). Inspect the six archives for GPL licenses, declarations, runtime files, styles and artwork. Exclude secrets, player data and test output. Record integrity values and attach those same archives to the GitHub Release.

```sh
npm ci --ignore-scripts
npm run check
npm run test:install
npx playwright install chromium
npm run test:browser
npm pack --workspaces --ignore-scripts --json
```

4. A maintainer signed in to npm with two-factor authentication stages each archive individually using [`npm stage publish <archive.tgz> --access public --tag next`](https://docs.npmjs.com/cli/v11/commands/npm-stage/). Verify the public registry, package names, versions, tags and downloaded contents before approving with 2FA. Each approval publishes independently. If one fails, check registry state before retrying.

## Subsequent releases

Add a dedicated `publish.yml` in `gumlark/blipit-core` for protected release tags. Keep [PR checks](ci.md) read-only. Use a GitHub-hosted runner, pinned actions and an approved `npm` environment. Give only the staging job `id-token: write` alongside `contents: read`. Stage the verified archives without a stored publish token.

Configure [trusted publishing](https://docs.npmjs.com/trusted-publishers/) separately for each package with that exact repository, workflow filename and environment. Allow staging only. Verify each manifest’s repository URL. Complete the first trusted publish within two days of setup, check provenance, then require 2FA and disable traditional publishing tokens.

## Adoption and recovery

- Compare each registry version’s `dist.integrity` with the release archive. Test fresh, unauthenticated npm and Yarn installs, including the React-free selector and both games with their peers. Respect the games’ package age gates.
- After all six pass, a maintainer promotes the approved versions using [`npm dist-tag add <name>@<version> latest`](https://docs.npmjs.com/cli/v11/commands/npm-dist-tag/). Replace tarball URLs with exact versions and commit lockfiles in separate Legends, Dynasty and selector PRs. Run each project’s build, accessibility and browser checks. Keep the selector on preview.
- On failure revert consumer manifests and lockfiles together. Restore the previous good tag if available, [deprecate affected versions](https://docs.npmjs.com/deprecating-and-undeprecating-packages-or-package-versions/) and ship a fix under a [new version](https://docs.npmjs.com/cli/v11/commands/npm-publish/). Tag changes alone leave pinned installs unchanged.
