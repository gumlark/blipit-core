import { sports, renderSportCard, type BrandedSport, transferMessage } from "@gumlark/blipit-core";
const game: BrandedSport = {
  ...sports[0],
  tagline: "Play",
  art: { wordmark: "mark.svg", scene: "scene.jpg" },
  theme: { logoRatio: "2 / 1" },
};
renderSportCard(game);
transferMessage("cancel");
// @ts-expect-error Only the four handshake messages are accepted.
transferMessage("other");

import { GameHeader } from "@gumlark/blipit-components/react";
GameHeader({ game, items: [{ id: "test", icon: null, label: "nav", href: "/" }] });
// @ts-expect-error Every navigation item needs a destination or handler.
GameHeader({ game, items: [{ id: "test", icon: null, label: "nav" }] });

import { encodeFile, decodeFile } from "@gumlark/blipit-saves";
const stamp = { game: "legends", kind: "progress", schemaVersion: 1 } as const;
const file = await encodeFile({ ...stamp, data: { team: "A" } });
new Blob([file]);
await decodeFile(file, stamp);
// @ts-expect-error The caller must specify the allowed kind.
await decodeFile(file, { game: "legends", schemaVersion: 1 });
