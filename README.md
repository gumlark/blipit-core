# BlipIt Core

[Browse the Storybook style guide](https://gumlark.github.io/blipit-core/) for interactive components, code examples, themes, package setup and accessibility checks. Run `npm run storybook` for local development or `npm run build-storybook` followed by `npm run test:guide` with Chromium for the static version. See [contributing stories](docs/storybook.md).

A workspace for BlipIt libraries, including a dependency-free ES module for Gumlark games and the sport selector. Contributions are welcome. Use Node 24 and run `npm ci --ignore-scripts` followed by `npm run check` from a clean checkout.

Install from npm.

```sh
npm install @gumlark/blipit-core
```

Each [GitHub Release](https://github.com/gumlark/blipit-core/releases) holds the same archives.

Import `sports`, `portal` and `transferPair` from `@gumlark/blipit-core`. Opt in to shared palette and focus styles with `@gumlark/blipit-core/theme.css` and a `data-game` attribute. The homepage and each game own their artwork and sport-specific data.

## Binary saves

Use [@gumlark/blipit-physics](packages/physics) for optional Rapier contact queries. The package loads the engine only on request. Keep it out of the chooser and game shells. See the [measurements and limits](docs/physics.md).

Use [@gumlark/blipit-saves](packages/saves) for .blipit files. Each game reads a known game ID, export kind and schema version. Check the stamp, validate the decoded payload locally and confirm the effects with the player. Never infer the import destination from a filename.

The optional `@gumlark/blipit-core/posthog` browser entry uses a separately installed `posthog-js` SDK. The [analytics guide](https://github.com/gumlark/blipit-core/blob/main/docs/analytics.md) covers the host policy and consent boundary.

## Portable progress

Use `encodeBackup(game, data)` and `decodeBackup(file, game)` only for the internal cross-window string protocol. The v1 envelope carries a game ID, date, data and SHA-256 checksum. It requires Web Crypto. Use [@gumlark/blipit-saves](https://github.com/gumlark/blipit-core/tree/main/packages/saves) for binary .blipit files. Both paths limit input to 128 MiB. Validate the data against the game schema before displaying or saving it.

The original window opens the paired /recover page on a user gesture. A receiver sends ready to its opener. Both sides use `matchesTransfer` with the specific window, exact origin and expected step before acting on a `transferMessage`. Send progress once, then await confirmed after local verification or cancel. Never put player records in a URL, log or analytics. Always offer file backup if either window is unavailable.

## Releases

Bump all six package versions together. After the reviewed change lands on main, run [Release BlipIt packages](https://github.com/gumlark/blipit-core/actions/workflows/release.yml) with the exact version. The default rehearsal builds and tests all archives. Enable Publish to create a GitHub Release and verify SHA256SUMS. Then [put the same archives up for approval on npm](https://github.com/gumlark/blipit-core/blob/main/docs/npm.md). Pin exact versions in consumers and commit lockfiles.

Licensed under GPL-3.0-only. See LICENSE.

## Theming another sport

```js
import { renderSportCard } from "@gumlark/blipit-core";
const card = renderSportCard({
  id: "rally",
  sport: "Tennis",
  name: "Serve & Rally",
  url: "/tennis/",
  art: { crest: "ball.svg", wordmark: "title.svg", scene: "court.webp", phone: "rally.webp" },
  tagline: "Hold your serve.",
  theme: { accent: "#f4ef88", deep: "#1b3326", position: "70% center", logoRatio: "3 / 1" },
});
```

Include the exported theme.css once. Use renderBrand for the same crest and name in a header. Pass trusted artwork and checked destinations from the game's config. Supply a typography stack via font and display, focus and action colors via focus, ink and accent, and optionally adjust radius, phonePosition, logoFit and logoWidth. Use themeTokens(theme) for custom CSS properties in React. Keep visual focus, text contrast and a 44px minimum target when overriding defaults.

## Packages

Each [release](https://github.com/gumlark/blipit-core/releases) contains the six public packages as archives. Install only the packages needed in a given project. [The Core package](packages/core) stays free of React and development tools.

- [@gumlark/blipit-core](packages/core) contains the sport directory and portable progress. Use the /progress entry for games that want only the data APIs. Version 0.3 static UI imports still work through a compatibility build.
- [@gumlark/blipit-components](packages/components) contains the React header, footer and brand, static sport card and theme tokens. It includes the [BlipIt mustache](packages/components/brand/mustache.svg), [wordmark](packages/components/brand/wordmark.svg) and [favicon](packages/components/brand/favicon.svg). Use the unadorned cream curl and gold nose for the family. Use the sport-specific cap or helmet on each game. Preserve the path shapes, colors and aspect ratios.
- [@gumlark/blipit-tv](packages/tv) provides React broadcast controls, settings, sound, seating, replay, keyboard, idle and fullscreen behavior.
- [@gumlark/blipit-voices](packages/voices) finds, plays and saves the recorded announcers, whose voices are made by AI, and holds the shared names of players. It isn't released yet: `unreleased` in scripts/archives.mjs keeps it out of releases.
- [@gumlark/blipit-config](packages/config) supplies shared TypeScript, Prettier and ESLint presets for development.

Use `npm run check` before release. Review keyboard focus, touch targets, narrow and wide layouts, names and contrast for UI changes. The workflow publishes the six checked archives together.

CI also installs each tarball in a temporary project and runs Chromium UI tests. For the same checks locally, run `npm run test:install`, `npx playwright install chromium` and `npm run test:browser` after `npm run check`. The private workspace root is never packaged.

See [workflow and review guidance](docs/ci.md) for reusable CI.

## Decisions

- [Game UI, theming and sport differences](docs/shared-ui.md)
- [Proposed collections and scoring contracts](docs/domain-and-storage.md)
- [Releases on npm and rollback](docs/npm.md)

Changes to main go through pull requests. Resolve review conversations and run the required GitHub Actions test / quality check against the current base before squash or rebase merge. The check covers lint, formatting, types, unit tests, package installation, browser interaction and accessibility.

[Shared analytics hook, privacy and event names](docs/analytics.md)
