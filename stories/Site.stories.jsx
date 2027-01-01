import { useState, useRef, useEffect } from "react";
import { renderBrand, renderSportCard } from "@gumlark/blipit-components";
import { Brand, GameHeader, GameFooter } from "@gumlark/blipit-components/react";
import { createStagingBanner } from "@gumlark/blipit-components/staging";
import { consentMarkup, bindConsent } from "@gumlark/blipit-components/consent";
import "@gumlark/blipit-components/consent.css";
import "@gumlark/blipit-components/staging.css";
import { Example } from "./Example";
import wordmark from "./art/logo.svg";
import scene from "./art/at-bat.webp";
import phone from "./art/at-bat-phone.webp";

export default {
  title: "Game/Site",
  parameters: { docs: { story: { inline: false, height: "850px" } } },
};
const game = {
  id: "legends",
  name: "BlipIt Baseball Legends",
  sport: "Baseball",
  tagline: "Call the shots. Chase the pennant.",
  url: "#play",
  art: { wordmark, scene, phone },
};
function localLinks(report) {
  return (event) => {
    const link = event.target.closest("a");
    if (link) {
      event.preventDefault();
      report("Preview · " + (link.getAttribute("aria-label") || link.textContent));
    }
  };
}

export const BrandAndSportCard = {
  render: function Cards() {
    const [result, set] = useState("Choose Play to try the link.");
    return (
      <Example
        name="renderBrand and renderSportCard"
        from="components"
        description="Compare static and React wordmarks, then resize the card to switch to phone artwork."
        code={
          'import { renderBrand, renderSportCard } from "@gumlark/blipit-components";\nimport "@gumlark/blipit-components/theme.css";\ncard.innerHTML = renderSportCard(game);'
        }
        note="Supply local artwork and a destination for each sport. Keep the game name available to screen readers."
      >
        <div className="grid">
          <div>
            Static
            <div dangerouslySetInnerHTML={{ __html: renderBrand(game) }} />
          </div>
          <div>
            React
            <div>
              <Brand game={game} />
            </div>
          </div>
        </div>
        <div
          onClick={localLinks(set)}
          dangerouslySetInnerHTML={{ __html: renderSportCard(game) }}
        />
        <output className="outcome">{result}</output>
      </Example>
    );
  },
};
export const GameHeaderAndFooter = {
  render: function Site() {
    const [active, set] = useState("Teams");
    const items = ["Teams", "Stats", "Help", "Settings"].map((label, i) => ({
      label,
      id: label,
      icon: ["◆", "▥", "?", "⚙"][i],
      onPress: () => set(label),
    }));
    return (
      <Example
        name="GameHeader and GameFooter"
        from="components/react"
        description="Use More on a narrow screen. Actions and footer links stay inside the example."
        code={
          "<GameHeader game={game} items={items} active={active} />\n<GameFooter version={version} />"
        }
        note="Check Escape and focus return in the overflow menu."
      >
        <div onClick={localLinks(set)}>
          <GameHeader game={game} home="#home" items={items} active={active} />
          <output className="outcome">{active}</output>
          <GameFooter version="0.15.0" help="#help" feedback="#feedback" />
        </div>
      </Example>
    );
  },
};
export const StagingBanner = {
  args: { signIn: true },
  render: function Staging({ signIn }) {
    const host = useRef(null);
    const [result, set] = useState("No session requests.");
    useEffect(() => {
      const banner = createStagingBanner(host.current.ownerDocument);
      host.current.append(banner.element);
      if (signIn)
        banner.setSignIn(host.current.ownerDocument.location.pathname + "#sign-in-preview");
      return () => banner.element.remove();
    }, [signIn]);
    return (
      <Example
        name="createStagingBanner"
        title="Staging banner"
        from="components/staging"
        description="Turn Sign In off in Controls to preview a current session. The sample link never authenticates."
        code={
          'import "@gumlark/blipit-components/staging.css";\nconst banner = createStagingBanner(document);\nslot.append(banner.element);\nbanner.setSignIn(needsLogin ? "/login" : null);'
        }
        note="Mount only on staging. Use a local path and include the banner in the header measurement."
      >
        <div ref={host} onClick={localLinks(set)} />
        <output className="outcome">{result}</output>
      </Example>
    );
  },
};
function Consent({ mode, preview }) {
  const host = useRef(null);
  const [result, set] = useState("No answer yet");
  useEffect(() => {
    const node = host.current;
    node.innerHTML = consentMarkup({ mode, preview });
    set("No answer yet");
    // Keep opening the policy in another tab local to this preview too.
    node.querySelector("a").setAttribute("href", "#policy-preview");
    const unbind = bindConsent(node, (value) => set("Local answer · " + value));
    return () => {
      unbind();
      node.replaceChildren();
    };
  }, [mode, preview]);
  return (
    <Example
      name="consentMarkup and bindConsent"
      title={mode === "counts" ? "Visit counts" : "Session recording"}
      from="components/consent"
      description="Open What we count, then try each answer. This demo sends nothing, stores nothing and intercepts the policy link."
      code={
        'import "@gumlark/blipit-components/consent.css";\nhost.innerHTML = consentMarkup({ mode: "' +
        mode +
        '", preview: ' +
        preview +
        " });\nconst dispose = bindConsent(host, showAnswer);"
      }
      note="Dispose the binding on unmount. The example keeps the normally fixed panel in flow for the guide."
    >
      <div ref={host} style={{ position: "relative" }} onClick={localLinks(set)} />
      <output className="outcome">{result}</output>
    </Example>
  );
}
export const ConsentCounts = {
  args: { preview: false },
  render: (args) => <Consent {...args} mode="counts" />,
};
export const ConsentRecording = {
  args: { preview: false },
  render: (args) => <Consent {...args} mode="recording" />,
};
