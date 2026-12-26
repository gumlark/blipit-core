import * as React from "react";

import { mq } from "../mediaQueries.js";
import { styled } from "styled-components";

/** Keep a real text alternative for selection, forced colors and screen readers. */
const Stamp = styled.span<{ $large: boolean; $src: string; $ratio: string }>`
  display: block;
  width: ${({ $large }) => ($large ? "min(43%, 400px)" : "110px")};
  aspect-ratio: ${({ $ratio }) => $ratio};
  background: url("${({ $src }) => $src}") center bottom / 100% auto no-repeat;
  color: transparent;
  ${mq.forcedColors} {
    color: CanvasText;
    background: none;
  }
  font-size: ${({ theme }) => theme.fontSizes.base};
  ${mq.mobile} {
    width: ${({ $large }) => ($large ? "46%" : "110px")};
  }
  ${mq.phoneLandscape} {
    width: ${({ $large }) => ($large ? "min(42%, 215px)" : "110px")};
  }
  ${mq.narrowHero} {
    width: ${({ $large }) => ($large ? "min(84%, 275px)" : "110px")};
  }
`;

export function NameStamp({
  large = false,
  name,
  src,
  ratio = "867 / 348",
}: {
  large?: boolean;
  name: string;
  src: string;
  ratio?: string;
}) {
  return (
    <Stamp $large={large} $src={src} $ratio={ratio}>
      {name}
    </Stamp>
  );
}
