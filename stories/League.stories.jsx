import { useState } from "react";
import {
  Steps,
  ScheduleDays,
  Order,
  Divisions,
  CareerCard,
  StatTable,
  EmptyState,
  Icon,
} from "@gumlark/blipit-components/game";
import { Example } from "./Example";
export default { title: "Leagues/Season" };
export const Wizard = {
  args: { editor: true },
  render: function Wizard({ editor }) {
    const [step, set] = useState(1);
    const labels = ["Format", "Clubs", "Divisions", "Review"];
    return (
      <Example
        name="Steps"
        title="League wizard"
        description="Choose a step. Turn off Editor in Controls to restrict navigation to earlier steps. Next advances the host state."
        code={
          'import { Steps } from "@gumlark/blipit-components/game";\n<Steps steps={["Format", "Clubs", "Divisions", "Review"]}\n  position={step} ' +
          (editor ? "onSelect" : "onBack") +
          "={setStep} />"
        }
        note="The host validates each step. Enlarge the text on a 320px phone and confirm the list wraps and earlier steps remain reachable by keyboard."
      >
        <Steps steps={labels} position={step} onBack={set} onSelect={editor ? set : undefined} />
        <p role="status">
          {step + 1} / 4 · {labels[step]}
        </p>
        <button className="action" onClick={() => set((step + 1) % 4)}>
          {step === 3 ? "Start over" : "Next"}
        </button>
      </Example>
    );
  },
};
export const Schedule = {
  render: function Schedule() {
    const [day, choose] = useState(2);
    const days = [1, 2, 3, 4].map((day) => ({ day, label: "Day " + day }));
    return (
      <Example
        name="ScheduleDays"
        description="Let players move one day at a time or jump to any scheduled day. The adapter converts the sport’s own day numbers."
        code={
          'import { ScheduleDays } from "@gumlark/blipit-components/game";\n<ScheduleDays days={days} currentDay={2} selected={day} onChange={choose} />'
        }
        note="Disable missing days. Keep completed games separate from the current simulation day."
      >
        <ScheduleDays days={days} currentDay={2} selected={day} onChange={choose} />
        <output className="outcome">{day === "all" ? "All fixtures" : "Day " + day}</output>
      </Example>
    );
  },
};
const initial = ["Harbor", "Grove", "Pines", "Valley", "Heights", "Summit", "Peak", "Cape"];
export const Alignment = {
  render: function Alignment() {
    const [clubs, set] = useState(initial);
    const [names, rename] = useState({ east: "East", west: "West", coast: "Coast" });
    function swap(a, b) {
      const next = clubs.slice();
      [next[a], next[b]] = [next[b], next[a]];
      set(next);
    }
    return (
      <Example
        name="Divisions"
        title="Division alignment"
        description="Pick two clubs to swap them. The parent owns names, assignment and redraws. This sample rotates the drawing deterministically."
        code={
          'import { Divisions } from "@gumlark/blipit-components/game";\n<Divisions leagues={leagues} divisions={divisions} teamNames={clubs} names={names}\n  maxLength={24} errors={[]} onRename={rename} onSwap={swap} onDraw={draw} />'
        }
        note="Pass zero-based team slots. Keep identities and roster snapshots in the game. Test selection by tap and keyboard."
      >
        <Divisions
          leagues={[{ id: "coast", name: "Coast" }]}
          divisions={[
            { id: "east", name: "East", leagueId: "coast", teamIds: [0, 1, 2, 3] },
            { id: "west", name: "West", leagueId: "coast", teamIds: [4, 5, 6, 7] },
          ]}
          teamNames={clubs}
          names={names}
          onRename={(id, name) => rename({ ...names, [id]: name })}
          onSwap={swap}
          onDraw={() => set([...clubs.slice(1), clubs[0]])}
          maxLength={24}
          errors={[]}
        />
      </Example>
    );
  },
};
export const Roster = {
  render: function Roster() {
    const [items, set] = useState(["Park", "Shaw", "Diaz", "Chen"]);
    function move(a, b) {
      const next = items.slice();
      [next[a], next[b]] = [next[b], next[a]];
      set(next);
    }
    return (
      <Example
        name="Order"
        title="Roster order"
        description="Choose two players to swap, drag within the group or press Left and Right repeatedly."
        code={
          'import { Order } from "@gumlark/blipit-components/game";\n<Order items={players} label={player => player.name} move={swapSlots} />'
        }
        note="Focus must follow the same player after each move. Validate substitutions and roster eligibility in the sport adapter."
      >
        <Order items={items} label={(v) => v} move={move} />
        <output className="outcome">{items.join(" · ")}</output>
      </Example>
    );
  },
};
export const SeasonCard = {
  args: { sport: "Hockey" },
  argTypes: { sport: { options: ["Hockey", "Baseball"], control: "select" } },
  render: function Card({ sport }) {
    const [row, set] = useState("2026");
    const hockey = sport === "Hockey";
    const rows = [2025, 2026].flatMap((y) =>
      (hockey ? ["", "Playoffs"] : [""]).map((phase, i) => ({
        part: {
          key: String(y) + phase,
          seasonKey: String(y),
          label: y + " " + phase,
          fullName: y + " " + phase,
        },
        totals: [i ? 3 : 14, i ? 1 : y - 2021],
      })),
    );
    return (
      <Example
        name="CareerCard"
        title="Player history"
        description="Switch sports in Controls. Select a season on the printed card. Hockey pairs the regular season and playoffs under the same season key."
        code={
          'import { CareerCard, StatTable } from "@gumlark/blipit-components/game";\n<CareerCard name={player.name} number={player.number} teamName={club}>\n  <StatTable caption="Season totals" columns={columns} rows={rows}\n    chosenKey={season} onChoose={setSeason} />\n</CareerCard>'
        }
        note="Only the sport supplies statistics, phase labels and eligibility. Check that folding keeps every phase of a season together."
      >
        <CareerCard
          name="Avery Park"
          number={18}
          color="#226b61"
          teamName="Harbor"
          details={hockey ? "Center" : "Shortstop"}
          fact="Park has played for Harbor in both seasons."
        >
          <StatTable
            caption="Season totals"
            columns={[
              { short: "GP", name: "Games played", value: (t) => t[0] },
              {
                short: hockey ? "G" : "HR",
                name: hockey ? "Goals" : "Home runs",
                value: (t) => t[1],
              },
            ]}
            rows={{
              leagues: [{ key: "coast", name: "Coast League", rows }],
              career: null,
              others: [],
              older: null,
            }}
            chosenKey={row}
            onChoose={set}
          />
        </CareerCard>
        <output className="outcome">
          {rows.find((r) => r.part.key === row)?.part.label ?? "Pick a season"}
        </output>
      </Example>
    );
  },
};
export const Empty = {
  render: function Empty() {
    const [status, set] = useState("");
    return (
      <Example
        name="EmptyState"
        title="No leagues yet"
        description="Name one next action and show the result in the host."
        code={
          'import { EmptyState } from "@gumlark/blipit-components/game";\n<EmptyState title="No leagues yet" body="Build your first season."\n  actionLabel="Start a league" onAction={openWizard} />'
        }
        note="Provide a real route in the host and restore focus on return."
      >
        <EmptyState
          panel
          icon={<Icon name="trophy" size={42} />}
          title="Who wins the pennant?"
          body="Bring a team or generate the whole league."
          actionLabel="Start a league"
          onAction={() => set("League setup requested")}
        />
        <output className="outcome">{status}</output>
      </Example>
    );
  },
};
