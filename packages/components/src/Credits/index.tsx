import * as React from "react";
import {
  BackBtn,
  Copy,
  Detail,
  ExternalLink,
  Group,
  GroupTitle,
  Items,
  Links,
  Name,
  PageContainer,
  PageHeader,
  PageTitle,
} from "./styles.js";

export function CreditsPage({
  credits,
  onBack,
  copy,
}: {
  credits: readonly {
    title: string;
    items: readonly {
      what: string;
      by: string;
      source: string;
      license: string;
      licenseUrl: string;
    }[];
  }[];
  onBack: () => void;
  copy?: React.ReactNode;
}) {
  return (
    <PageContainer data-testid="credits-page">
      <PageHeader>
        <BackBtn type="button" onClick={onBack} aria-label="Go back to help">
          ← Back
        </BackBtn>
      </PageHeader>
      <PageTitle>Credits</PageTitle>
      <Copy>
        {copy ?? (
          <>
            The game is made by Gumlark and shared under the GPL 3.0 license. It is built with work
            that these people generously share with everyone.
          </>
        )}
      </Copy>
      {credits.map(({ title, items }) => (
        <Group key={title}>
          <GroupTitle>{title}</GroupTitle>
          <Items>
            {items.map(({ what, by, license, source, licenseUrl }) => (
              <React.Fragment key={what}>
                <Name>{what}</Name>
                <Detail>
                  {by}
                  <Links>
                    <ExternalLink
                      href={source}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Source: ${what}`}
                    >
                      Source
                    </ExternalLink>
                    <ExternalLink
                      href={licenseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${license}: ${what}`}
                    >
                      {license}
                    </ExternalLink>
                  </Links>
                </Detail>
              </React.Fragment>
            ))}
          </Items>
        </Group>
      ))}
    </PageContainer>
  );
}
