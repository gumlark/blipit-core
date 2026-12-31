# Cut a release

Plan for owner review. A maintainer on main chooses patch, minor or major. A serialized workflow computes the next shared version, checks all six packages and the lockfile, and opens a draft version PR. Reject stale main, conflicting branches, tags and duplicate PRs. Use the built-in GitHub token with repository contents and pull request write permission only in this manual job.

Follow the [Verticopolis pattern](https://github.com/gumlark/verticopolis-components/blob/81b5254c70f1935b7d1fa7b56e465978dce68799/.github/workflows/cut-release.yml) for preparation. Core has no change notes queue. Keep the bump choice explicit and leave both existing release workflows manual. Test version calculation, drift and file scope locally without dispatching a release.
