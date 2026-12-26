import { createRoot } from "react-dom/client";
import { useState } from "react";
import {
  GameThemeProvider,
  StudioFooter,
  NavigationHeader,
  ModalShell,
  Order,
  Steps,
  TouchTooltip,
  Icon,
} from "@gumlark/blipit-components/game";
import { BroadcastPanel } from "@gumlark/blipit-tv";

function Game() {
  const [lineup, setLineup] = useState(["A", "B", "C"]);
  const [route, go] = useState("Home");
  const [step, select] = useState(1);
  const [modal, show] = useState(false);
  const [panel, open] = useState(false);
  return (
    <GameThemeProvider>
      <NavigationHeader
        route={route}
        brand={<span>BlipIt</span>}
        home={{
          label: "BlipIt Home",
          href: "/",
          onSelect: () => go("Home"),
          current: route === "Home",
        }}
        items={["Leagues", "Teams", "Saves", "Career Stats", "Help"].map((name, i) => ({
          id: name.toLowerCase().replace(" ", "-"),
          label: name,
          essential: i < 2,
          current: route === name,
          icon: <Icon name={["trophy", "teams", "saves", "stats", "help"][i]} />,
          href: "#" + i,
          onSelect: () => go(name),
        }))}
        settings={<span>Game settings</span>}
      />
      <main>
        <h1>{route}</h1>
        <Order
          items={lineup}
          label={(v) => v}
          move={(a, b) =>
            setLineup((items) => {
              const next = items.slice();
              [next[a], next[b]] = [next[b], next[a]];
              return next;
            })
          }
        />
        <Steps
          label="League"
          steps={["Format", "Clubs", "Divisions", "Review"]}
          position={step}
          onSelect={select}
        />
        <button onClick={() => show(true)}>Edit team</button>
        {modal && (
          <ModalShell title="Team name" open onClose={() => show(false)}>
            <label>
              Club
              <input />
            </label>
          </ModalShell>
        )}
        <section aria-label="TV" className="blipit-tv">
          <button onClick={() => open(true)}>Watch</button>
          {panel && (
            <BroadcastPanel title="Broadcast" onClose={() => open(false)}>
              <TouchTooltip label="Pick a camera" />
            </BroadcastPanel>
          )}
        </section>
      </main>
      <StudioFooter
        version="0.5"
        news={{ href: "#news" }}
        credits={{ href: "#credits" }}
        contact={{ href: "#contact" }}
        help={{ href: "#help" }}
        update={<button>Update</button>}
      />
    </GameThemeProvider>
  );
}
createRoot(document.querySelector("#root")).render(<Game />);
