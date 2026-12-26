# BlipIt components

The static entry exports renderBrand, renderSportCard and themeTokens. Import @gumlark/blipit-components/theme.css for presentation and /brand/mustache.svg, /brand/wordmark.svg and /brand/favicon.svg for family artwork. See [the asset notes](brand/README.md).

With React 18 or 19 import Brand, GameHeader and GameFooter from @gumlark/blipit-components/react. GameHeader accepts a game with id, name, art.wordmark, optional art.crest and theme. Pass ordered items with stable id, label, an icon element and either href or onPress. The first two remain visible on phones. Provide the current section as active. GameFooter accepts version, studio, help, feedback and optional children. Use games' own navigation adapters for unsaved edits, live games and manager decisions.

The game owns themes and assets. A theme can set accent, deep, cream, ink, focus, font, display, radius, logoRatio, logoFit, logoWidth, position and phonePosition. Use trusted art sources and validate destinations. See the workspace tests for interactive examples. GPL-3.0-only.
