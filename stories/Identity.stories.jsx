import { GameThemeProvider, legendsTheme, Icon, Steps } from "@gumlark/blipit-components/game";
import { ICON_SHAPES } from "@gumlark/blipit-components/game/Icon/shapes";
import logo from "@gumlark/blipit-components/brand/blipit.svg";
import { Example } from "./Example";
import { useState } from "react";
export default {
  title: "Design/Identity",
  parameters: {
    docs: {
      description: {
        component:
          "The family logo is artwork. Keep its shapes and colors intact. Use theme tokens for controls and sport-specific wordmarks in each game.",
      },
    },
  },
};
export const Palette = {
  args: { sport: "Baseball" },
  argTypes: { sport: { control: "radio", options: ["Baseball", "Hockey"] } },
  render: function Preview({ sport }) {
    const [selected, set] = useState(0);
    const colors =
      sport === "Hockey"
        ? {
            accentPrimary: "#55dbf4",
            accentBright: "#87eeff",
            bgGame: "#071628",
            bgInput: "#122940",
          }
        : {};
    const tokens = { ...legendsTheme.colors, ...colors };
    return (
      <Example
        name="Palette"
        title="Brand and theme"
        description="Change Sport in Controls. The sample hockey palette overrides the game colors while the family mark and printed card keep their own colors."
        code={
          'import { GameThemeProvider } from "@gumlark/blipit-components/game";\n\n<GameThemeProvider overrides={' +
          JSON.stringify({ colors }, null, 2) +
          "}>\n  <App />\n</GameThemeProvider>"
        }
        note="Check text, hover and visible focus on every surface. Use cream artwork at its original aspect ratio. Keep the orange dot and mustache together."
      >
        <img className="brand" src={logo} alt="BlipIt" />
        <div className="grid">
          {[
            "brandCream",
            "brandMustard",
            "brandTomato",
            "brandTeal",
            "bgGame",
            "accentPrimary",
            "accentBright",
            "textMuted",
            "cardStock",
            "cardInk",
          ].map((key) => (
            <div key={key} className="tile">
              <i className="swatch" style={{ background: tokens[key] }} />
              <strong>{key}</strong>
              <span>{tokens[key]}</span>
            </div>
          ))}
        </div>
        <GameThemeProvider overrides={{ colors }}>
          <div style={{ background: tokens.bgGame, padding: "18px 0" }}>
            <Steps
              label={sport}
              steps={["Format", "Clubs", "Review"]}
              position={selected}
              onSelect={set}
            />
          </div>
        </GameThemeProvider>
      </Example>
    );
  },
};
export const Icons = {
  args: { size: 24 },
  argTypes: { size: { control: { type: "range", min: 16, max: 42, step: 2 } } },
  render: ({ size }) => (
    <Example
      name="Icons"
      title="Icon library"
      description="Every glyph below is rendered from the Components registry. Use the token under a glyph as its name."
      code={
        'import { Icon } from "@gumlark/blipit-components/game";\n<button aria-label="Settings"><Icon name="settings" size={' +
        size +
        "} /></button>"
      }
      note="Icons are decorative. Name the control, keep a visible focus ring and give navigation controls at least 44 × 44 CSS pixels."
    >
      <div className="symbols">
        {Object.keys(ICON_SHAPES).map((name) => (
          <div key={name}>
            <Icon name={name} size={size} />
            {name}
          </div>
        ))}
      </div>
    </Example>
  ),
};
export const Typography = {
  render: () => (
    <Example
      name="Typography"
      description="Use the original wordmark for a game title. UI labels, scoreboards and body copy use the theme’s text styles. Font files are supplied by the game."
      code={
        'import { legendsTheme } from "@gumlark/blipit-components/game";\nconst { fonts, fontSizes } = legendsTheme;'
      }
      note="Enlarge text to 200% and check long names, score labels, modal headings and wizard navigation at 320px."
    >
      <div className="grid">
        {Object.entries(legendsTheme.fontSizes).map(([key, size]) => (
          <div key={key} className="tile">
            <strong style={{ fontSize: size }}>BlipIt 42</strong>
            <span>
              {key} · {size}
            </span>
          </div>
        ))}
      </div>
    </Example>
  ),
};
