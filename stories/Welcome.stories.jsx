import logo from "@gumlark/blipit-components/brand/blipit.svg";
export default {
  title: "Start here",
  tags: ["!autodocs"],
  parameters: { controls: { disable: true } },
};
export const Guide = {
  render: () => (
    <main data-example="Guide" className="catalog">
      <img src={logo} className="brand" alt="BlipIt" />
      <div className="eyebrow">Gumlark · Design system · 0.8.0</div>
      <h1>Build a BlipIt game</h1>
      <p>
        Explore the real controls behind Baseball Legends and Bench Boss Hockey. Use the sidebar to
        open an example, try the controls, then copy the usage pattern into your game.
      </p>
      <div className="grid">
        {[
          [
            "01",
            "Components",
            "Brand, navigation, league setup and player cards.",
            "design-identity--palette",
          ],
          ["02", "TV", "Broadcast controls, replay, seats and sound.", "tv-broadcast--transport"],
          [
            "03",
            "Core",
            "Game addresses and trusted transfer origins.",
            "core-progress--directory",
          ],
          ["04", "Saves", "Encode and verify a versioned .blipit file.", "core-progress--backup"],
          [
            "05",
            "Config",
            "Install the TypeScript, ESLint and Prettier presets.",
            "config-tooling--presets",
          ],
        ].map(([id, title, detail, story]) => (
          <a className="tile" key={id} href={"./?path=/story/" + story} target="_top">
            <small>{id} / Package</small>
            <strong>{title}</strong>
            <span>{detail}</span>
          </a>
        ))}
      </div>
      <h2>Install a package</h2>
      <p>
        Use a release archive in your project. For themed React screens, add the peer libraries and
        wrap your game once in GameThemeProvider.
      </p>
      <pre className="snippet">
        {
          "npm install https://github.com/gumlark/blipit-core/releases/download/v0.8.0/gumlark-blipit-components-0.8.0.tgz\nnpm install react@19 react-dom@19 styled-components@^6.3.10"
        }
      </pre>
      <div className="links">
        <a href="https://github.com/gumlark/blipit-core/releases/tag/v0.8.0">All five archives</a>
        <a href="https://github.com/gumlark/blipit-core/blob/main/docs/shared-ui.md">
          Shared UI decisions
        </a>
        <a href="https://github.com/gumlark/blipit-core/blob/main/docs/ci.md">
          Accessibility review
        </a>
      </div>
    </main>
  ),
};
