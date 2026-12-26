import { GameThemeProvider } from "@gumlark/blipit-components/game";
import "@gumlark/blipit-components/theme.css";
import "@gumlark/blipit-tv/tv.css";
import "../stories/guide.css";
export default {
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen",
    backgrounds: { disable: true },
    a11y: { test: "error" },
    options: {
      storySort: { order: ["Start here", "Design", "Game", "Leagues", "TV", "Core", "Config"] },
    },
  },
  decorators: [
    (Story) => (
      <GameThemeProvider>
        <div className="guide">
          <Story />
        </div>
      </GameThemeProvider>
    ),
  ],
};
