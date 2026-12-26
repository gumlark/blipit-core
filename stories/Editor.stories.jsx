import { useState } from "react";
import {
  ChoiceRow,
  SwatchesRow,
  RangeRow,
  useTabs,
  tabId,
  TeamEditorStyles,
} from "@gumlark/blipit-components/game";
import { Example } from "./Example";
export default { title: "Game/Editor" };
const tabs = [{ id: "Info" }, { id: "Gear" }];
export const Player = {
  render: function Player() {
    const [open, onOpen] = useState("Info");
    const [height, setHeight] = useState(180);
    const [color, setColor] = useState("#196746");
    const [sleeve, setSleeve] = useState("short");
    const [player, setPlayer] = useState(0);
    const props = useTabs({ tabs, open, panelId: "player-panel", onOpen });
    return (
      <Example
        name="useTabs"
        title="Player editor"
        description="Switch panels with the arrow keys, Home and End. The host keeps the edited values when a panel closes."
        code={
          'import { useTabs, tabId } from "@gumlark/blipit-components/game";\nconst props = useTabs({ tabs, open, panelId, onOpen });\n// Inside the tablist\n<button {...props(id)}>{label}</button>\n<div role="tabpanel" id={panelId} aria-labelledby={tabId(panelId, open)}>{fields}</div>'
        }
        note="Give each panel a unique ID. Provide names for every color and meaningful units for every slider."
      >
        <div
          role="tablist"
          aria-label="Player details"
          style={{ display: "flex", gap: 8, flexWrap: "wrap" }}
        >
          {tabs.map(({ id }) => (
            <button
              key={id}
              className="action"
              {...props(id)}
              style={open === id ? undefined : { background: "#e1e9e5" }}
            >
              {id}
            </button>
          ))}
        </div>
        <div
          role="tabpanel"
          id="player-panel"
          aria-labelledby={tabId("player-panel", open)}
          style={{ marginTop: 16 }}
        >
          {open === "Info" ? (
            <RangeRow
              label="Height"
              min={152}
              max={207}
              step={1}
              value={height}
              onChange={setHeight}
              describe={(n) => n + " cm"}
            />
          ) : (
            <>
              <ChoiceRow
                label="Sleeves"
                value={sleeve}
                options={[
                  { label: "Short", value: "short" },
                  { label: "Long", value: "long" },
                ]}
                onChange={setSleeve}
              />
              <SwatchesRow
                label="Fabric"
                value={color}
                anyColor
                options={[
                  { label: "Pine", color: "#196746", value: "#196746" },
                  { label: "Gold", color: "#ecad32", value: "#ecad32" },
                ]}
                onChange={setColor}
              />
            </>
          )}
        </div>
        <TeamEditorStyles.NextBtn type="button" onClick={() => setPlayer(1 - player)}>
          Next player<small>{player ? "Avery" : "Jordan"}</small>
        </TeamEditorStyles.NextBtn>
      </Example>
    );
  },
};
