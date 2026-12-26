import * as React from "react";
import Icon from "../Icon/index.js";
import {
  BackBtn,
  Card,
  ContactLink,
  Copy,
  Divider,
  FormHint,
  FormList,
  OfflineNote,
  PageContainer,
  PageHeader,
  PageTitle,
  SecondaryLink,
  SubTitle,
} from "./styles.js";

export function ContactPage({
  onBack,
  forms,
  email,
  emailUrl,
  fromDataUpgrade = false,
  code,
}: {
  onBack: () => void;
  forms: readonly { href: string; label: string; hint: string; testId?: string }[];
  email: string;
  emailUrl: string;
  fromDataUpgrade?: boolean;
  code?: string;
}) {
  const [isOnline, setIsOnline] = React.useState(
    () => typeof navigator === "undefined" || navigator.onLine,
  );

  React.useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return (
    <PageContainer data-testid="contact-page">
      <PageHeader>
        <BackBtn
          type="button"
          onClick={onBack}
          data-testid="contact-page-back-button"
          aria-label="Go back"
        >
          ← Back
        </BackBtn>
      </PageHeader>

      <PageTitle>
        <Icon name="contact" /> Report a bug or idea
      </PageTitle>
      <Copy>Spotted something odd, or have an idea? Report it on GitHub, or email Gumlark.</Copy>

      {fromDataUpgrade && (
        <Card data-testid="contact-page-data-upgrade-hint">
          <SubTitle>Your data can&apos;t be opened?</SubTitle>
          <Copy>
            {code && `The problem code ${code} is filled in for you. `}
            Please keep your data on this device while I look into it.
          </Copy>
        </Card>
      )}

      <Card>
        <SubTitle>Report it on GitHub</SubTitle>
        <Copy>
          Pick what fits, and GitHub opens a short form in a new tab. You need a free GitHub
          account, and everyone can see what you post there.
        </Copy>
        {isOnline ? (
          <FormList>
            {forms.map(({ href, label, hint, testId }) => (
              <li key={href}>
                <SecondaryLink
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid={testId}
                >
                  {label}
                </SecondaryLink>
                <FormHint>{hint}</FormHint>
              </li>
            ))}
          </FormList>
        ) : (
          <OfflineNote data-testid="contact-page-offline-note">
            <Icon name="offline" /> You appear to be offline. Connect to the internet to report it
            on GitHub.
          </OfflineNote>
        )}
      </Card>

      <Divider />

      <Card>
        <SubTitle>No GitHub account? Email Gumlark</SubTitle>
        <ContactLink href={emailUrl} data-testid="contact-page-email-link">
          {email}
        </ContactLink>
      </Card>
    </PageContainer>
  );
}
