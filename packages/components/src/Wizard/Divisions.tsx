import * as React from "react";
import Icon from "../Icon/index.js";

import {
  DivisionBlock,
  DivisionIntro,
  DivisionPair,
  DrawHeader,
  LeagueBlock,
  LeagueGrid,
  LeagueNameInput,
  NameInput,
  SwapError,
  SwapStatus,
  SwapTeamButton,
} from "./divisionStyles.js";
import { ErrorText, FieldHint, SecondaryButton, StepContainer, StepTitle } from "./styles.js";

type Group = { id: string; name: string };
export type DivisionsProps = {
  leagues: readonly Group[];
  divisions: readonly (Group & { leagueId: string; teamIds: readonly (number | string)[] })[];
  teamNames: readonly string[];
  names: Readonly<Record<string, string>>;
  onRename: (id: string, value: string) => void;
  onSwap: (a: number, b: number) => void;
  onDraw: () => void;
  maxLength: number;
  errors: readonly string[];
  description?: string;
};
const HOW_TO_SWAP = "Pick two teams to swap divisions.";
export function Divisions({
  leagues,
  divisions,
  teamNames,
  names,
  onRename,
  onSwap,
  onDraw,
  maxLength,
  errors,
  description = "Rename leagues and divisions before the season starts. Rivals play more often.",
}: DivisionsProps) {
  const [picked, setPicked] = React.useState<{ place: number; divisionId: string } | null>(null);
  const [status, setStatus] = React.useState(HOW_TO_SWAP);
  const [draws, setDraws] = React.useState(0);

  const pressTeam = (place: number, divisionId: string) => {
    if (picked?.place === place) {
      setPicked(null);
      setStatus(HOW_TO_SWAP);
      return;
    }
    // Trading places inside a division changes nothing, so this picks the other team instead.
    if (!picked || picked.divisionId === divisionId) {
      setPicked({ place, divisionId });
      setStatus(`${teamNames[place]}: now pick a team from another division.`);
      return;
    }
    onSwap(picked.place, place);
    setPicked(null);
    setStatus(`${teamNames[picked.place]} and ${teamNames[place]} traded places.`);
  };

  const drawAgain = () => {
    onDraw();
    setPicked(null);
    setDraws(draws + 1);
    // With a number, because a screen reader stays silent when the same words come again.
    setStatus(`All teams were drawn again${draws > 0 ? ` (${draws + 1} times)` : ""}.`);
  };

  // One of the player's teams was deleted since, and only the Teams step can put that right.
  if (teamNames.length !== divisions.flatMap(({ teamIds }) => teamIds).length) {
    return (
      <StepContainer>
        <StepTitle>Divisions</StepTitle>
        <ErrorText role="status">
          <Icon name="warning" /> {errors.join(" ")} Go back to Teams to choose again.
        </ErrorText>
      </StepContainer>
    );
  }

  const nameInput = (id: string, usualName: string, label: string) => ({
    value: names[id] ?? usualName,
    placeholder: usualName,
    maxLength,
    "aria-label": label,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => onRename(id, e.target.value),
  });

  return (
    <StepContainer>
      <DivisionIntro>
        <StepTitle>Divisions</StepTitle>
        <FieldHint>{description}</FieldHint>
      </DivisionIntro>
      <DrawHeader>
        <SwapStatus role="status" data-testid="division-swap-status">
          {errors.length > 0 ? (
            <SwapError>
              <Icon name="warning" /> {errors.join(" ")}
            </SwapError>
          ) : (
            status
          )}
        </SwapStatus>
        <SecondaryButton type="button" onClick={drawAgain} data-testid="redraw-divisions-button">
          Draw again
        </SecondaryButton>
      </DrawHeader>

      <LeagueGrid>
        {leagues.map((league, leagueIndex) => (
          <LeagueBlock key={league.id} role="group" aria-label={league.name}>
            <LeagueNameInput
              {...nameInput(league.id, league.name, `Name of league ${leagueIndex + 1}`)}
            />
            <DivisionPair>
              {divisions
                .filter(({ leagueId }) => leagueId === league.id)
                .map((division, divisionIndex) => (
                  <DivisionBlock key={division.id} role="group" aria-label={division.name}>
                    <NameInput
                      {...nameInput(
                        division.id,
                        division.name,
                        `Name of division ${divisionIndex + 1} in league ${leagueIndex + 1}`,
                      )}
                    />
                    {division.teamIds.map(Number).map((place, slot) => (
                      // By slot, so that the focus stays where it is when the teams change.
                      <SwapTeamButton
                        key={slot}
                        type="button"
                        aria-pressed={picked?.place === place}
                        onClick={() => pressTeam(place, division.id)}
                      >
                        {teamNames[place]}
                      </SwapTeamButton>
                    ))}
                  </DivisionBlock>
                ))}
            </DivisionPair>
          </LeagueBlock>
        ))}
      </LeagueGrid>
    </StepContainer>
  );
}
