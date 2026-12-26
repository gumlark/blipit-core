import { useState } from "react";
import {
  TransportBar,
  ReplayBar,
  BroadcastPanel,
  AudioMixer,
  SeatPicker,
} from "@gumlark/blipit-tv";
import { Example } from "./Example";
export default { title: "TV/Broadcast" };
const cameras = [
  { label: "Director", value: "auto" },
  { label: "Overhead", value: "high" },
];
const pacing = [
  { label: "Normal", value: "medium" },
  { label: "Fast", value: "fast" },
];
export const Transport = {
  render: function Transport() {
    const [paused, pause] = useState(false);
    const [panel, open] = useState(null);
    const [settings, set] = useState({ pacing: "medium", camera: "auto", watching: "tv" });
    const [replay, review] = useState(false);
    const [position, seek] = useState(0.4);
    const [rate, speed] = useState(1);
    const [time, skip] = useState(1);
    return (
      <Example
        name="TransportBar"
        from="tv"
        title="Live controls and replay"
        description="Pause, skip a play, change camera and pacing or scrub the replay. The synthetic playback state stays in this story."
        code={
          'import { TransportBar, ReplayBar } from "@gumlark/blipit-tv";\nimport "@gumlark/blipit-tv/tv.css";\n<TransportBar playback={playback} settings={settings} onSettingsChange={change}\n  pacingOptions={pace} cameraOptions={cameras} canManage gameOver={false}\n  openPanel={active} onTogglePanel={toggle} />'
        }
        note="Keep the score visible in fullscreen. Set unavailable callbacks to null. Opening a panel or a manager decision must suspend auto-hide."
      >
        <div className="blipit-tv tv-demo" data-game="legends">
          <p>Harbor 3 · Grove 2</p>
          {replay ? (
            <ReplayBar
              replay={{
                position,
                onSeek: seek,
                rate,
                onRateChange: speed,
                onExit: () => review(false),
              }}
              rates={[0.5, 1, 2].map((value) => ({ value, label: value + "×" }))}
            />
          ) : (
            <TransportBar
              playback={{
                paused,
                onPausedChange: pause,
                onReplay: () => review(true),
                onSkip: () => skip(time + 1),
                pregame: false,
              }}
              settings={settings}
              onSettingsChange={(values) => set({ ...settings, ...values })}
              pacingOptions={pacing}
              cameraOptions={cameras}
              canManage
              gameOver={false}
              openPanel={panel}
              onTogglePanel={(id) => open(panel === id ? null : id)}
            />
          )}
          <output className="outcome">
            {replay
              ? "Replay " + Math.round(position * 100) + "% at " + rate + "×"
              : (paused ? "Paused" : "Playing") +
                " · Play " +
                time +
                " · " +
                settings.pacing +
                " · " +
                settings.camera}
          </output>
          {panel && (
            <BroadcastPanel
              title={panel === "manager" ? "Manager" : "Broadcast settings"}
              onClose={() => open(null)}
            >
              {panel === "manager" ? (
                "Insert the sport’s pending decision here."
              ) : (
                <label>
                  Camera{" "}
                  <select
                    value={settings.camera}
                    onChange={(e) => set({ ...settings, camera: e.target.value })}
                  >
                    {cameras.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </BroadcastPanel>
          )}
        </div>
      </Example>
    );
  },
};
export const Mixer = {
  render: function Mixer() {
    const [channels, set] = useState([
      { id: "voice", label: "Announcer", level: 65, muted: false },
      {
        id: "alerts",
        label: "Alerts",
        sliderLabel: "Alerts and chime volume",
        level: 35,
        muted: false,
      },
    ]);
    return (
      <Example
        from="tv"
        name="AudioMixer"
        description="Move the sliders and toggle mute. The mixer changes channel data without playing sound."
        code={
          'import { AudioMixer } from "@gumlark/blipit-tv";\n<AudioMixer channels={channels} onChange={channel =>\n  setChannels(previous => previous.map(c => c.id === channel.id ? channel : c))} />'
        }
        note="Preserve channel levels while muted. Test the spoken slider value and the mute button name."
      >
        <div className="blipit-tv tv-demo">
          <AudioMixer
            channels={channels}
            onChange={(channel) => set(channels.map((c) => (c.id === channel.id ? channel : c)))}
          />
        </div>
      </Example>
    );
  },
};
export const Seating = {
  render: function Seating() {
    const [seat, pick] = useState({ section: 1, row: 2 / 8, place: 3 / 12 });
    return (
      <Example
        from="tv"
        name="SeatPicker"
        description="Choose a section, adjust your row and seat, then try a saved view. Store both positions from 0 to 1. Convert them to whole numbers for the labels."
        code={
          'import { SeatPicker } from "@gumlark/blipit-tv";\n<SeatPicker seat={seat} onChoose={pick} sections={sections} favorites={favorites}\n  rowNumber={Math.round(seat.row * 8) + 1} steps={{rows: 8, places: 12}} />'
        }
        note="Supply meaningful row and seat names for your venue. Use the camera adapter to validate positions."
      >
        <div className="blipit-tv tv-demo">
          <SeatPicker
            seat={seat}
            onChoose={pick}
            sections={[
              { id: 1, name: "Main stand" },
              { id: 2, name: "Upper deck" },
            ]}
            favorites={[{ label: "Front row", seat: { section: 1, row: 0, place: 2 / 12 } }]}
            rowNumber={Math.round(seat.row * 8) + 1}
            rowText={"Row " + (Math.round(seat.row * 8) + 1)}
            seatText={"Seat " + (Math.round(seat.place * 12) + 1)}
            steps={{ rows: 8, places: 12 }}
          />
        </div>
      </Example>
    );
  },
};
