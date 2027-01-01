import { useState } from "react";
import {
  FieldGroup,
  FieldLabel,
  FieldHint,
  TextInput,
  ErrorText,
  FooterActions,
  PrimaryButton,
  SecondaryButton,
  TitleScreen,
  Shortcut,
  Shortcuts,
  NameStamp,
  Icon,
  StudioIntro,
  ContactPage,
  CreditsPage,
  ErrorScreen,
  Advanced,
  ManagedTeamSelect,
  PageContainer,
  PageHeader,
  BackBtn,
  StatusBanner,
  StatusPill,
  Table,
  Fold,
  ShirtNumber,
  RecentChampion,
} from "@gumlark/blipit-components/game";
import { createBigChew } from "@gumlark/blipit-components/intro";
import { Example } from "./Example";
import logo from "./art/logo.svg";
import still from "./art/at-bat.webp";
export default { title: "Game/Screens" };

export const TitleAndShortcuts = {
  render: function Title() {
    const [choice, set] = useState("Choose a shortcut");
    const name = "BlipIt Baseball Legends";
    return (
      <Example
        name="TitleScreen and Shortcut"
        description="Try a quick game or inspect the unavailable league shortcut."
        code={"<TitleScreen {...titleProps} />\n<Shortcuts><Shortcut {...play} /></Shortcuts>"}
        note="Keep the title accessible when the artwork changes."
      >
        <TitleScreen
          artwork={
            <img
              src={still}
              alt=""
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                zIndex: -2,
              }}
            />
          }
          name={name}
          title={<NameStamp large name={name} src={logo} />}
          presenter="Gumlark presents"
          tagline="Chase the pennant."
        />
        <Shortcuts>
          <Shortcut
            name="Exhibition"
            detail="Play now"
            icon={<Icon name="teams" />}
            onClick={() => set("Choose teams")}
          />
          <Shortcut name="League" detail="Loading" icon={<Icon name="trophy" />} />
        </Shortcuts>

        <output className="outcome">{choice}</output>
      </Example>
    );
  },
};
export const StudioIntroPreview = {
  args: { variant: "baseball" },
  argTypes: { variant: { control: "radio", options: ["baseball", "hockey"] } },
  render: function Intro({ variant }) {
    const [run, start] = useState(0);
    return (
      <Example
        name="StudioIntro"
        description="Choose a sport in Controls and play the silent intro. Tap the animation to skip."
        code={'<StudioIntro due={isDue} remember={markSeen} variant="' + variant + '" />'}
        note="The host controls playback frequency. This example never writes a seen flag."
      >
        <button className="action" onClick={() => start(run + 1)}>
          Play {variant} intro
        </button>
        {run > 0 && (
          <StudioIntro
            key={run}
            renderer={createBigChew}
            variant={variant}
            due={() => true}
            remember={() => true}
          />
        )}
      </Example>
    );
  },
};
export const TeamSelection = {
  render: function Selection() {
    const [team, set] = useState("");
    const teams = [
      { value: "bay", label: "Bay City" },
      { value: "grove", label: "Grove" },
    ];
    return (
      <Example
        name="ManagedTeamSelect and Advanced"
        description="Choose a club, then collapse the advanced settings and reopen them to check the selection."
        code={
          "<Advanced defaultOpen>\n  <ManagedTeamSelect options={teams} value={team} onChange={setTeam} />\n</Advanced>"
        }
        note="Keep an undecided selection distinct from watching without managing."
      >
        <PageContainer style={{ minHeight: 0, height: "auto" }}>
          <PageHeader>
            <BackBtn onClick={() => set("")}>Clear selection</BackBtn>
          </PageHeader>
          <Advanced defaultOpen>
            <ManagedTeamSelect options={teams} value={team} onChange={set} />
          </Advanced>
          <output className="outcome">
            {teams.find((t) => t.value === team)?.label ?? "Undecided"}
          </output>
        </PageContainer>
      </Example>
    );
  },
};
export const RosterStatus = {
  args: { variant: "warn" },
  argTypes: { variant: { control: "radio", options: ["warn", "info", "neutral"] } },
  render: function Roster({ variant }) {
    const [result, set] = useState("Choose the champion to review last season.");
    return (
      <Example
        name="StatusBanner, StatusPill and Table"
        description="Compare player availability, open the injury note or select last season’s champion."
        code={
          '<StatusBanner variant="' +
          variant +
          '">Check availability</StatusBanner>\n<Table headers={headers} rows={rows} />\n<Fold label="Injury report">{notes}</Fold>'
        }
        note="Use text as well as color. ShirtNumber omits unknown numbers."
      >
        <RecentChampion
          champion={{
            id: "bay",
            label: "Bay City",
            detail: "Coast League",
            onPress: () => set("Bay City won 4–2"),
          }}
        />
        <output className="outcome">{result}</output>
        <StatusBanner variant={variant} title="Lineup">
          Check availability before the next game.
        </StatusBanner>
        <Table
          label="Availability"
          headers={["Player", "Status"]}
          rows={["fresh", "tired", "spent", "il", "auto"].map((status, i) => [
            <span key="name">
              <ShirtNumber value={i === 4 ? undefined : i + 1} />{" "}
              {["Lee", "Park", "Kim", "Bell", "Chen"][i]}
            </span>,
            <StatusPill key="status" variant={status} />,
          ])}
        />
        <Fold label="Injury report">Bell returns in three days.</Fold>
      </Example>
    );
  },
};
function Support({ page, upgrade, chunk }) {
  const [message, set] = useState("Sample actions only");
  const onBack = () => set("Back requested");
  return (
    <Example
      name={page}
      description="Try the controls. Links, reloads and resets only report the requested action."
      code={
        page === "ErrorScreen"
          ? "<ErrorScreen {...error} onReload={retry} onHardReload={refresh} />"
          : "<" + page + " {...props} onBack={goBack} />"
      }
      note="Check long messages and keyboard navigation before wiring up real destinations."
    >
      <output className="outcome">{message}</output>
      <div
        onClick={(event) => {
          const link = event.target.closest("a");
          if (link) {
            event.preventDefault();
            set("Preview · " + link.textContent);
          }
        }}
      >
        {page === "ContactPage" ? (
          <ContactPage
            onBack={onBack}
            forms={[
              {
                href: "#report",
                label: "Report a bug",
                hint: "Include the steps to reproduce it.",
              },
            ]}
            email="support@example.com"
            emailUrl="#email"
            fromDataUpgrade={upgrade}
            code={upgrade ? "ABC123" : undefined}
          />
        ) : page === "CreditsPage" ? (
          <CreditsPage
            onBack={onBack}
            credits={[
              {
                title: "Artwork",
                items: [
                  {
                    what: "Sample ballpark",
                    by: "Studio team",
                    source: "#source",
                    license: "CC BY",
                    licenseUrl: "#license",
                  },
                ],
              },
            ]}
          />
        ) : (
          <ErrorScreen
            message="Could not open the sample season."
            isChunkLoad={chunk}
            issueUrl="#issue"
            emailUrl="#email"
            contactEmail="support@example.com"
            onReload={() => set("Reload requested")}
            onHardReload={() => set("Refresh requested")}
            onReset={() => set("Reset requested")}
          />
        )}
      </div>
    </Example>
  );
}
export const Contact = {
  args: { upgrade: false },
  render: (args) => <Support {...args} page="ContactPage" />,
};
export const Credits = { render: () => <Support page="CreditsPage" /> };
export const ErrorRecovery = {
  args: { chunk: true },
  render: (args) => <Support {...args} page="ErrorScreen" />,
};

export const TeamName = {
  render: function Form() {
    const [name, set] = useState("");
    const [result, report] = useState("");
    const invalid = result === "missing";
    return (
      <Example
        name="Team name"
        description="Try saving a blank name, then enter a club name and save it locally."
        code={
          '<FieldGroup>\n  <FieldLabel htmlFor="club">Club name</FieldLabel>\n  <TextInput id="club" />\n</FieldGroup>'
        }
        note="Associate hints and validation errors with the input."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            report(name.trim() ? "Saved · " + name.trim() : "missing");
          }}
        >
          <FieldGroup>
            <FieldLabel htmlFor="club">Club name</FieldLabel>
            <TextInput
              id="club"
              value={name}
              onChange={(e) => {
                set(e.target.value);
                report("");
              }}
              aria-invalid={invalid}
              aria-describedby={invalid ? "problem" : "hint"}
            />
            <FieldHint id="hint">Use the name fans will see.</FieldHint>
            {invalid && (
              <ErrorText id="problem" role="alert">
                Enter a club name.
              </ErrorText>
            )}
          </FieldGroup>
          <FooterActions>
            <SecondaryButton
              type="button"
              onClick={() => {
                set("");
                report("");
              }}
            >
              Clear
            </SecondaryButton>
            <PrimaryButton type="submit">Save name</PrimaryButton>
          </FooterActions>
          <output className="outcome">{!invalid && result}</output>
        </form>
      </Example>
    );
  },
};
