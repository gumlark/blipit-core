# BlipIt review and CI

Use the reusable quality workflow from an immutable, reviewed Core commit. It runs a checkout of the caller with read-only permissions and no saved checkout credentials or publishing step. Use a job such as the following and replace the revision with a full commit hash.

```yaml
permissions:
  contents: read
jobs:
  quality:
    uses: gumlark/blipit-core/.github/workflows/quality.yml@COMMIT_SHA
    with:
      manager: npm
      browser: true
```

The caller provides a check script that fails on lint, format, type, test or build errors. The optional test:browser script uses a locally pinned Playwright installation. Enable packages for the test:install script when distributing tarballs. Use manager yarn for an immutable Yarn lock and a node_modules installation. Script execution uses npm run, which also works in these Yarn projects. Keep game simulation coverage, platform matrices, expensive screenshots, deployment approvals and release notes in the owning project.

A PR describes changes, evidence and risks. Keep it in draft while iterating. Every UI review includes keyboard navigation, visible focus, touch targets, screen reader names, contrast, reduced motion and mobile and desktop views for new and returning players. Include axe results with any manual gaps. Run the affected browser tests before requesting full CI. Do not accept an unexplained screenshot change. Use synthetic data for storage tests and ensure failed imports keep the previous state. Never store player data in artifacts or logs.

The workflow does not change branch protection, deploy a game or grant access to another repository. Each repository opts in explicitly. Pin reviewed changes before upgrading callers.

Core runs the browser and accessibility gate on every push and pull request across all packages, including changes to config and data helpers. Keep `browser: true` in test.yml and `test / quality` required on main. The browser suite exercises the static selector, both header APIs, wizard steps, dialogs and TV. Include new shared controls and their open states in the suite. A green axe scan supplements manual screen reader and contrast review.
