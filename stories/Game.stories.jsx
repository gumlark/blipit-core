import { useState } from "react";
import {
  Shell,
  BrandLockup,
  AppVolumeBar,
  UpdateButton,
  OpenUpdateNotice,
  NavigationHeader,
  StudioFooter,
  Icon,
  HomeHero,
  LeagueRows,
  GamesInProgress,
  NameStamp,
  ModalShell,
  ConfirmWindow,
  TouchTooltip,
  Pick,
  Toggle,
  Segments,
  VolumeRow,
  UpdateBanner,
} from "@gumlark/blipit-components/game";
import { Example } from "./Example";
import logo from "./art/logo.svg";
import still from "./art/at-bat.webp";
import phone from "./art/at-bat-phone.webp";
export default { title: "Game/Shell" };
const name = "BlipIt Baseball Legends";
export const Home = {
  args: { leagues: "Two", inProgress: true },
  argTypes: { leagues: { control: "select", options: ["Loading", "Empty", "One", "Two"] } },
  render: function Home({ leagues, inProgress }) {
    const [result, set] = useState("Choose an action");
    const teams = [
      { id: "1", name: "Coast League", progress: "Day 3 of 14" },
      { id: "2", name: "Valley League", progress: "Day 12 of 28" },
    ];
    const seasons =
      leagues === "Loading" ? undefined : teams.slice(0, ["Empty", "One", "Two"].indexOf(leagues));
    const choose = (id) => set("Continue " + teams.find((t) => t.id === id).name);
    return (
      <Example
        name="HomeHero"
        title="League-first home"
        description="Change Leagues in Controls to try loading, first visit, one league and multiple leagues. Toggle In Progress to show simultaneous league and exhibition games."
        code={
          'import { HomeHero, LeagueRows, GamesInProgress } from "@gumlark/blipit-components/game";\n<HomeHero name={name} title={stamp} art={{desktop,phone}} tagline={tagline}\n  leagues={leagues} onLeague={continueLeague} onBrowse={browse} onStart={start}\n  onExhibition={setup} />\n<GamesInProgress games={resumeRows} />\n<LeagueRows leagues={leagues} onLeague={continueLeague} />'
        }
        note="Pass undefined while loading and an empty array after a successful empty read. Never create a second game when a player chooses Resume."
      >
        <HomeHero
          name={name}
          art={{ desktop: still, phone }}
          title={<NameStamp name={name} large src={logo} />}
          tagline="Build your roster. Call the shots. Chase the pennant."
          leagues={seasons}
          onLeague={choose}
          onStart={() => set("Start a league")}
          onBrowse={() => set("Open the league library")}
          onExhibition={() => set("Set up an exhibition")}
        />
        {inProgress && (
          <GamesInProgress
            games={[
              ...(seasons ?? []).map((l) => ({
                id: l.id,
                label: l.name,
                detail: "Harbor at Grove",
                score: "3–2 · Top 6",
                onPress: () => set("Resume " + l.name),
              })),
              {
                id: "ex",
                label: "Exhibition",
                detail: "Cape at Pines",
                score: "1–0 · Bottom 2",
                onPress: () => set("Resume exhibition"),
              },
            ]}
          />
        )}
        <LeagueRows leagues={seasons} onLeague={choose} />
        <output className="outcome">{result}</output>
      </Example>
    );
  },
};
export const Navigation = {
  render: function Navigation() {
    const [route, go] = useState("Leagues");
    const [alerts, enable] = useState(true);
    const action = (label) => ({
      href: "#" + label.toLowerCase().replaceAll(" ", "-"),
      onPress: () => go(label),
    });
    return (
      <Example
        name="NavigationHeader"
        title="Global navigation and studio footer"
        description="Resize to a phone to reveal More. Try Escape in the expanded controls. This example reports the selected route without changing the story."
        code={
          'import { NavigationHeader, StudioFooter } from "@gumlark/blipit-components/game";\n<NavigationHeader brand={stamp} route={route} items={items}\n  home={homeLink} settings={settings} />\n<StudioFooter version={version} news={news} credits={credits} contact={contact} />'
        }
        note="Use ordinary links for routes, keep modified clicks intact and give every icon a name. Keep only the two essential destinations on narrow screens."
      >
        <div className="frame">
          <Shell>
            <NavigationHeader
              brand={
                <BrandLockup>
                  <NameStamp src={logo} name={name} />
                </BrandLockup>
              }
              route={route}
              home={{
                label: name + " Home",
                href: "#home",
                current: route === "Home",
                onSelect: () => go("Home"),
              }}
              items={["Leagues", "Teams", "Saves", "Career Stats", "Help"].map((label, i) => ({
                ...action(label),
                id: String(i),
                label,
                essential: i < 2,
                current: route === label,
                icon: <Icon name={["trophy", "teams", "saves", "stats", "help"][i]} />,
                onSelect: () => go(label),
              }))}
              settings={<Toggle label="Alerts" value={alerts} change={enable} />}
            />
          </Shell>
        </div>
        <output className="outcome">Current section · {route}</output>
        <StudioFooter
          version="0.8.0"
          news={action("Changes")}
          credits={action("Credits")}
          contact={action("Contact")}
          help={action("Help")}
        />
      </Example>
    );
  },
};
export const Dialogs = {
  render: function Dialogs() {
    const [open, set] = useState(null);
    const [status, report] = useState("No changes");
    const finish = (text) => {
      set(null);
      report(text);
    };
    return (
      <Example
        name="ModalShell"
        title="Dialogs and confirmation"
        description="Open a standard dialog or a destructive confirmation. The example discards no data."
        code={
          'import { ModalShell, ConfirmWindow } from "@gumlark/blipit-components/game";\n<ModalShell open={open} title="Team" onClose={close}>{content}</ModalShell>\n{confirm && <ConfirmWindow title="Discard edits?" goAhead="Discard"\n  onGoAhead={discard} onClose={close}>Your drafts will be lost.</ConfirmWindow>}'
        }
        note="Focus must return to the opener. Start confirmation on the safe choice. Escape dismisses only the innermost open layer."
      >
        <div className="row-demo">
          <button className="action" onClick={() => set("modal")}>
            Open settings
          </button>
          <button className="action" onClick={() => set("confirm")}>
            Discard edits
          </button>
          <TouchTooltip label="These controls use sample data." />
        </div>
        {open === "modal" && (
          <ModalShell open title="Settings" onClose={() => finish("Settings closed")}>
            <p>Change your broadcast preferences here.</p>
          </ModalShell>
        )}
        {open === "confirm" && (
          <ConfirmWindow
            title="Discard edits?"
            goAhead="Discard"
            onClose={() => finish("Kept changes")}
            onGoAhead={() => finish("Discarded sample changes")}
          >
            Your drafts will be lost.
          </ConfirmWindow>
        )}
        <output className="outcome">{status}</output>
      </Example>
    );
  },
};
export const Preferences = {
  render: function Controls() {
    const [sound, set] = useState(0.65);
    const [muted, mute] = useState(false);
    const [camera, pick] = useState("Auto");
    const [captions, show] = useState(true);
    const [mode, select] = useState("TV");
    return (
      <Example
        name="Preferences"
        title="Settings and sound"
        description="The game owns every value. Mute preserves the previous level."
        code={
          'import { Pick, Toggle, Segments, VolumeRow } from "@gumlark/blipit-components/game";\n<Toggle label="Captions" value={captions} change={show} />\n<Pick label="Camera" values={cameras} value={camera} change={pick} />\n<Segments label="Watch" values={modes} value={mode} change={select} />'
        }
        note="Give the slider an explicit name. Verify Space, arrow keys, mute, close and reopen."
      >
        <Segments label="Watch" values={["TV", "Radio", "Off"]} value={mode} change={select} />
        <Pick label="Camera" values={["Auto", "Overhead", "Seat"]} value={camera} change={pick} />
        <Toggle label="Captions" value={captions} change={show} />
        <AppVolumeBar>
          <VolumeRow
            label="Music"
            muteLabel="music"
            sliderLabel="Music volume"
            volume={muted ? 0 : sound}
            muted={muted}
            onChange={(e) => {
              mute(false);
              set(Number(e.target.value));
            }}
            onToggle={() => mute(!muted)}
          />
        </AppVolumeBar>
      </Example>
    );
  },
};
export const Updates = {
  args: { failed: false },
  render: function Updates({ failed }) {
    const [message, choose] = useState("");
    return (
      <Example
        name="UpdateBanner"
        title="Game update"
        description="Choose Later and reopen the notice with Update. Toggle Failed to review the checkpoint error. This preview never reloads or saves."
        code={
          'import { UpdateBanner } from "@gumlark/blipit-components/game";\n<UpdateBanner news={news} changesUrl={url} hasSaveFailed={failed}\n  onUpdate={checkpointAndReload} onLater={dismiss} />'
        }
        note="Wait for a successful checkpoint before reloading. Do not lose a pending manager decision."
      >
        <output className="outcome">{message || "Update waiting"}</output>
        {message ? (
          <OpenUpdateNotice.Provider value={() => choose("")}>
            <UpdateButton />
          </OpenUpdateNotice.Provider>
        ) : (
          <UpdateBanner
            news={{
              version: "0.8.0",
              lines: ["Wizard steps wrap at large text sizes."],
              hasMore: false,
            }}
            changesUrl="https://github.com/gumlark/blipit-core/releases"
            hasSaveFailed={failed}
            onUpdate={() => choose("Checkpoint requested")}
            onLater={() => choose("Update postponed")}
          />
        )}
      </Example>
    );
  },
};
