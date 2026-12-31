# BlipIt Core

A dependency-free ES module for Gumlark games and the sport selector. Contributions are welcome. Use Node 24 and run `npm ci --ignore-scripts` followed by `npm run check` from a clean checkout.

Install from npm.

```sh
npm install @gumlark/blipit-core
```

Each [GitHub Release](https://github.com/gumlark/blipit-core/releases) holds the same archives.

Import `sports`, `portal` and `transferPair` from `@gumlark/blipit-core`. Opt in to shared palette and focus styles with `@gumlark/blipit-core/theme.css` and a `data-game` attribute. The homepage and each game own their artwork and sport-specific data.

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

For new UI imports use @gumlark/blipit-components. Use @gumlark/blipit-core/progress for data-only imports.

## Optional event hook

Import `createAnalytics` from `@gumlark/blipit-core/analytics`. It has no provider, browser or React dependency. Call the hook from an existing navigation or game action. Without both an explicit policy and a sender it does nothing. See [the event reference](https://github.com/gumlark/blipit-core/blob/main/docs/analytics.md).

See [offline game counts](https://github.com/gumlark/blipit-core/blob/main/docs/offline-analytics.md) for the optional consent-bound browser queue. It never starts automatically.
