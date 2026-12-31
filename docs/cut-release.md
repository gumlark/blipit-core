# Cut a release

From Actions, open **Cut release** on main and choose patch, minor or major. Starting from 0.12.0, those choices produce 0.12.1, 0.13.0 and 1.0.0 respectively. This workflow opens a draft PR. It never tags, publishes or stages packages.

## Review the draft

Review nine files. The seven public manifests and their seven lockfile entries must move together. The ninth file, CHANGELOG.md, contains one shared entry for the release. Check the new section against merged PRs, edit the wording and add migration notes where needed. Approve workflows on the PR when GitHub prompts you. Require green quality, consumer archive and browser checks plus human review before merging.

After merge, follow [Build and release](ci.md#build-and-release) with the merged version. Only **Put a release up for approval on npm** in [publish.yml](../.github/workflows/publish.yml) stages the verified GitHub Release archives through the trusted workflow. Keep the separate [npm approval](npm.md). Avoid running the combined Nx release or publish command.

## How preparation works

The workflow fetches full history and installs locked dependencies with lifecycle scripts disabled. It calls the [Nx Release version and changelog APIs](https://nx.dev/docs/guides/nx-release/programmatic-api) with a fixed group from `scripts/archives.mjs`. Extra workspaces must declare `private: true` and keep their independent versions. The script limits lockfile updates to the seven version fields to avoid unrelated dependency changes.

The current shared version must have a reachable Git tag such as `v0.12.0`. Complete the preceding GitHub Release before cutting the next version. Nx creates CHANGELOG.md on the first cut and prepends later entries. The range starts after that tag and ends at the checked-out main commit. Ordinary squash titles appear under Changes. Conventional feature and fix commits use their own headings. Review the notes for omitted maintenance changes.

The workflow stops on manifest or lock drift, an unexpected public package, a moved main, an open release PR or an existing branch or tag for the target version. Review existing work before retrying. If GitHub prevents Actions from opening a PR, a maintainer can open a draft from the pushed release branch after verifying the version and base.
