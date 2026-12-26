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
