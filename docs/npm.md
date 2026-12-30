# Releases on npm

The six packages are `@gumlark/blipit-core`, `-components`, `-tv`, `-saves`, `-physics` and `-config`. npm gets the exact archives of a [GitHub Release](ci.md#build-and-release), never a separate build. Sending them only [puts them up for approval](https://docs.npmjs.com/staged-publishing). A maintainer approves with two-factor sign-in, and only then can anyone install them. No npm token is stored anywhere.

A version on npm can't be replaced, and it can hardly be taken back. Get the owner's go before sending the first release, because npm shows a public placeholder, `0.0.0-stage`, as soon as a new name is sent.

`scripts/npm-stage.mjs` downloads the archives from the GitHub Release. It compares them with `SHA256SUMS` and with what npm already has. It stops before sending anything if an archive holds an unexpected file, a token, a personal address or an install script. The same check runs in `npm run test:install` on every pull request. Without `--stage` it sends nothing.

## First release

npm only trusts a workflow for packages that exist, so a maintainer sends the first release from their own computer. It takes Node 22.14 and npm 11.15 or newer. Run this in a clone of this repository, at the release's tag:

```sh
npm login
node scripts/npm-stage.mjs 0.11.1
node scripts/npm-stage.mjs 0.11.1 --stage
```

Approve the six versions on npmjs.com under Staged Packages, then run `npm logout`.

## Trust the workflow

Do this when the second release is ready on GitHub. npm forgets a trusted workflow that hasn't published within two days, and publishing includes the approval.

1. In the GitHub repository, create the environment `npm` and allow only the branch `main` to use it.
2. For each of the six packages, let `publish.yml` send versions for approval, and nothing else:

```sh
npm trust github @gumlark/blipit-core --file publish.yml --repo gumlark/blipit-core --env npm --allow-stage-publish --yes
```

3. Send the release with the workflow and approve it.
4. For each package, turn off publishing with tokens. This keeps the trusted workflow working:

```sh
npm access set mfa=publish @gumlark/blipit-core
```

## Every later release

1. Make the GitHub Release as described in [Build and release](ci.md#build-and-release).
2. Run **Put a release up for approval on npm** from main with its version. Leave Stage unchecked for a rehearsal.
3. Compare and approve the six versions on npmjs.com under Staged Packages. npm adds a [provenance statement](https://docs.npmjs.com/generating-provenance-statements) that names this workflow. The archives themselves were built and tested by the release workflow.

Each package is approved on its own. If sending stops halfway, name the packages that are left in Only. A version that is already public is skipped, but one that waits for approval is refused.

## Using the packages

Replace archive addresses with exact versions and commit the lockfile, one pull request per game. Run that game's own checks. Compare `dist.integrity` on npm with the archive in the GitHub Release. Games with an age limit for new versions wait it out or allow `@gumlark` packages by name.

## When a version is bad

Go back to the last good exact version in each game, together with its lockfile. [Deprecate](https://docs.npmjs.com/deprecating-and-undeprecating-packages-or-package-versions) the bad version, move `latest` back with `npm dist-tag add <name>@<version> latest`, and ship the fix as a new version. Moving `latest` doesn't change games that pin a version.
