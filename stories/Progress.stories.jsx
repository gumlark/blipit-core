import { useState } from "react";
import { sports, encodeBackup, decodeBackup } from "@gumlark/blipit-core/progress";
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
        const file = await encodeBackup(game, data);
        const result = await decodeBackup(file, game);
        set(
          game +
            " · " +
            result.data.team +
            " · Day " +
            result.data.day +
            " · " +
            file.length +
            " bytes",
        );
      } catch (error) {
        set(error.message);
      }
    }
    return (
      <Example
        from="core/progress"
        name="Backup"
        title="Progress round trip"
        description="Choose a game ID in Controls. Verify a sample team in memory. The example never opens a live game database."
        code={
          'import { encodeBackup, decodeBackup } from "@gumlark/blipit-core/progress";\nconst file = await encodeBackup("' +
          game +
          '", { team: "Harbor", day: 3 });\nconst { data } = await decodeBackup(file, "' +
          game +
          '");\n// Validate the decoded fields against the game schema before use.'
        }
        note="This example covers the original v1 interchange format. Validate the payload, preview the changes and preserve the original data. A checksum detects damage and cannot establish who sent a file."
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
