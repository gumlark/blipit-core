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

## Build and release

Every push and pull request builds the packages from source on Node 24. `npm run build` emits ESM and declarations for Components and TV. It stages the compatibility assets for Core. The hand-written ES modules, declarations and config presets ship directly. Generated `dist/` and Storybook output stay out of Git. Run `npm run check`, `npm run test:install` and `npm run test:browser` locally. The install test bundles named imports from the actual tarballs and verifies that imported CSS survives optimization.

Download the seven installed and tested tarballs plus SHA256SUMS from the successful run's artifact for seven days. To release, [cut a version PR](cut-release.md), merge the reviewed version bump, then run **Release BlipIt packages** from main with the exact shared version (without the v). Leave Publish unchecked for a rehearsal. To ship, check Publish. Both runs start from a clean checkout and repeat the build, installation, bundle, unit, browser and accessibility gates. Only the publishing job can write. It checks main has not moved, refuses an existing tag, verifies the exact files before upload, downloads the draft assets to verify them again and publishes a GitHub Release. If verification fails inspect the unpublished draft before retrying. The install test also fails on a file that does not belong in a package, a token, a personal address or an install script. No workflow deploys a game. [npm releases](npm.md) use the same archives and need a maintainer's approval.
