import * as React from "react";
import { ThemeContext } from "styled-components";
import { theme as fallback } from "./theme.js";
const BTN_STYLE: React.CSSProperties = {
  border: "none",
  minHeight: 44,
  padding: "12px 24px",
  borderRadius: 8,
  cursor: "pointer",
  fontSize: 15,
  fontFamily: "inherit",
  fontWeight: "bold",
};

export type ErrorProps = {
  message: string;
  isChunkLoad: boolean;
  issueUrl: string;
  emailUrl: string;
  contactEmail: string;
  onReload: () => void;
  onHardReload: () => void;
  onReset?: () => void;
};
export function ErrorScreen({
  message,
  isChunkLoad,
  issueUrl,
  emailUrl,
  contactEmail,
  onReload,
  onHardReload,
  onReset,
}: ErrorProps) {
  const theme = React.useContext(ThemeContext) ?? fallback;
  const LINK_STYLE: React.CSSProperties = {
    color: theme.colors.textLink,
  };

  return (
    <div
      style={{
        color: theme.colors.textPrimary,
        padding: "40px 24px",
        fontFamily: "Lucida Console, monospace",
        background: theme.colors.bgVoid,
        minHeight: "100vh",
      }}
    >
      <h1 style={{ color: theme.colors.accentPrimary }}>Something went wrong</h1>
      <p style={{ color: theme.colors.textError, fontSize: 13 }}>{message}</p>
      {isChunkLoad ? (
        <>
          <p style={{ color: theme.colors.textBody, fontSize: 14, maxWidth: 480 }}>
            This usually happens after an update. Reloading should fix it.
          </p>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <button
              onClick={onReload}
              style={{
                ...BTN_STYLE,
                background: theme.colors.accentPrimary,
                color: theme.colors.btnPrimaryText,
              }}
            >
              Reload app
            </button>
            <button
              onClick={onHardReload}
              style={{
                ...BTN_STYLE,
                background: theme.colors.bgInput,
                color: theme.colors.textPrimary,
              }}
            >
              Hard reload (clear cache)
            </button>
          </div>
          <p style={{ color: theme.colors.textDimmer, fontSize: 12, maxWidth: 480, marginTop: 24 }}>
            Still broken after reloading?
          </p>
          <p style={{ color: theme.colors.textBody, fontSize: 13, maxWidth: 480 }}>
            Please report it{" "}
            <a href={issueUrl} target="_blank" rel="noopener noreferrer" style={LINK_STYLE}>
              on GitHub
            </a>{" "}
            or email{" "}
            <a href={emailUrl} style={LINK_STYLE}>
              {contactEmail}
            </a>
            .
          </p>
          {onReset && (
            <button
              onClick={onReset}
              style={{
                ...BTN_STYLE,
                background: theme.colors.bgDecisionButton,
                color: theme.colors.textPrimary,
                fontSize: 13,
              }}
            >
              Clear all app data &amp; reload
            </button>
          )}
        </>
      ) : (
        <>
          <p style={{ color: theme.colors.textBody, fontSize: 14, maxWidth: 480 }}>
            Your saved data may be corrupted. Try a hard reload first. If the problem persists,{" "}
            {onReset
              ? "resetting will clear local app data (including saves) and reload the page."
              : "contact support before removing the app."}
          </p>
          <p style={{ color: theme.colors.textBody, fontSize: 13, maxWidth: 480 }}>
            If this keeps happening, please report it{" "}
            <a href={issueUrl} target="_blank" rel="noopener noreferrer" style={LINK_STYLE}>
              on GitHub
            </a>{" "}
            or email{" "}
            <a href={emailUrl} style={LINK_STYLE}>
              {contactEmail}
            </a>
            .
          </p>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <button
              onClick={onHardReload}
              style={{
                ...BTN_STYLE,
                background: theme.colors.bgInput,
                color: theme.colors.textPrimary,
              }}
            >
              Hard reload (clear cache)
            </button>
            {onReset && (
              <button
                onClick={onReset}
                style={{
                  ...BTN_STYLE,
                  background: theme.colors.bgDecisionButton,
                  color: theme.colors.textPrimary,
                }}
              >
                Reset &amp; Reload
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
