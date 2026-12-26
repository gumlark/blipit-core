import { useState } from "react";
import { sports } from "@gumlark/blipit-core/progress";
import { encodeFile, decodeFile } from "@gumlark/blipit-saves";
import { Example } from "./Example";
export default { title: "Core/Progress" };
export const Backup = {
  args: { game: "legends" },
  argTypes: { game: { control: "select", options: sports.map((s) => s.id) } },
  render: function Backup({ game }) {
    const [status, set] = useState("Ready");
    async function check() {
      try {
        const data = { team: "Harbor", day: 3 };
        const stamp = { game, kind: "progress", schemaVersion: 1 };
        const file = await encodeFile({ ...stamp, data });
        const result = await decodeFile(file, stamp);
        set(
          game +
            " · " +
            result.data.team +
            " · Day " +
            result.data.day +
            " · " +
            file.byteLength +
            " bytes",
        );
      } catch (error) {
        set(error.message);
      }
    }
    return (
      <Example
        from="saves"
        name="Backup"
        title="Verify a .blipit backup"
        description="Choose a game ID in Controls. Verify a sample team in memory. The example never opens a live game database."
        code={
          'import { encodeFile, decodeFile } from "@gumlark/blipit-saves";\nconst stamp = { game: "' +
          game +
          '", kind: "progress", schemaVersion: 1 } as const;\nconst file = await encodeFile({ ...stamp, data: { team: "Harbor", day: 3 } });\nconst { data } = await decodeFile(file, stamp);'
        }
        note="Check the game, scope and schema. Validate the decoded fields, preview changes and preserve the original progress. The checksum detects damage. It cannot establish who sent a file."
      >
        <button className="action" onClick={check}>
          Verify sample
        </button>
        <output className="outcome">{status}</output>
      </Example>
    );
  },
};
export const Directory = {
  render: () => (
    <Example
      from="core/progress"
      name="Sports"
      title="Game directory"
      description="Read the public destinations from Core. Every game keeps an independent storage origin."
      code={
        'import { sports, transferPair } from "@gumlark/blipit-core/progress";\nconst address = sports.find(game => game.id === "legends")?.url;\nconst pair = transferPair(location.origin);'
      }
      note="Only pair known origins and verify the popup window and message type. Never include player records in URLs."
    >
      <div className="grid">
        {sports.map((game) => (
          <a key={game.id} className="tile" href={game.url}>
            <strong>{game.name}</strong>
            <span>
              {game.id} · {game.sport}
            </span>
            <span>{game.url}</span>
          </a>
        ))}
      </div>
    </Example>
  ),
};
