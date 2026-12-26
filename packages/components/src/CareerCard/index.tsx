import * as React from "react";
import { Basics, Card, CardHead, CardMessage, Fact, Name, Number, Who } from "./styles.js";
export function CareerCard({
  name,
  number,
  teamName,
  details,
  portrait,
  color = "transparent",
  message,
  children,
  fact,
}: {
  name: string;
  number?: string | number;
  teamName?: React.ReactNode;
  details?: React.ReactNode;
  portrait?: React.ReactNode;
  color?: string;
  message?: React.ReactNode;
  children?: React.ReactNode;
  fact?: React.ReactNode;
}) {
  return (
    <Card $color={color} aria-label="Player card" data-testid="player-card">
      <CardHead>
        {number !== undefined && <Number data-testid="shirt-number">{number}</Number>}
        <Who>
          <Name>{name}</Name>
          {teamName && <Basics>{teamName}</Basics>}
          {details && <Basics>{details}</Basics>}
        </Who>
        {portrait}
      </CardHead>
      {message && <CardMessage>{message}</CardMessage>}
      {children}
      {fact && (
        <Fact>
          <strong>Did you know?</strong> {fact}
        </Fact>
      )}
    </Card>
  );
}
