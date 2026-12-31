# Cut a release

From Actions, open **Cut release** on main. Choose patch for a fix, minor for a feature or major for a breaking change. For example, from 1.2.3 the choices produce 1.2.4, 1.3.0 or 2.0.0. The workflow opens a draft PR updating six manifests and their lockfile entries. It needs no npm login or new secret.

Review the seven files. Confirm the usual quality, browser and archive checks run against the PR head. GitHub may require approval of workflows for an Actions-created PR. If checks are absent, close and reopen the PR as a maintainer to trigger them. Require green checks and human review before merging. Then follow [Build and release](ci.md#build-and-release) with the merged version and retain the separate [npm approval](npm.md).

The workflow stops on version drift, a moved main, an open release PR or an existing branch or tag for the target version. Review existing work before retrying. If repository policy prevents Actions from opening a PR, a maintainer can open a draft from the pushed release branch. If main has changed in the meantime, verify the version again. The workflow never replaces an existing branch, tags, publishes or stages packages.

Only the six names in `scripts/archives.mjs` participate. Extra workspaces must explicitly declare `private: true`. Their versions stay independent. An unexpected public package or a missing or private release package blocks the cut.
