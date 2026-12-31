import { build } from "esbuild";
import assert from "node:assert/strict";

// Build in the clean consumer directory, so resolution can only see shipped files.
export async function verifyBundles(cwd) {
  const bundle = async (contents) => {
    const result = await build({
      absWorkingDir: cwd,
      stdin: { contents, resolveDir: cwd },
      bundle: true,
      treeShaking: true,
      minify: true,
      format: "esm",
      platform: "browser",
      external: ["react", "react-dom", "styled-components"],
      define: { "process.env.NODE_ENV": '"production"' },
      outdir: "out",
      write: false,
      metafile: true,
    });
    const output = result.outputFiles.find((f) => f.path.endsWith(".js"));
    const paths = Object.values(result.metafile.outputs).flatMap((out) =>
      Object.entries(out.inputs)
        .filter(([, i]) => i.bytesInOutput > 0)
        .map(([path]) => path),
    );
    return { code: output.text, paths };
  };
  const cases = [
    ["components/boards", "SPONSORS", /boards\/sponsors/, /house\.js|react|three/],
    [
      "components/game",
      "StatusPill",
      /StatusPill\//,
      /StudioIntro|CareerCard|LookControls|BackupPanel|HelpReader/,
    ],
    [
      "components/game",
      "BackupPanel",
      /BackupPanel\//,
      /StudioIntro|CareerCard|LookControls|HelpReader|styled-components/,
    ],
    [
      "components/game",
      "useTabs",
      /Tabs\/index/,
      /Wizard|TeamEditor|StudioIntro|styled-components/,
    ],
    [
      "components/game",
      "WizardPage",
      /Wizard\/Page/,
      /TeamEditor|BackupPanel|HelpReader|StudioIntro/,
    ],
    ["tv", "useFullscreen", /useFullscreen/, /TransportBar|ReplayBar|Viewing/],
    [
      "core/analytics",
      "createAnalytics",
      /analytics\.js/,
      /progress|react|components|saves|posthog/,
    ],
    ["core", "sports", /progress\.js/, /dist\/index/],
    ["config/prettier", "default", /prettier\.js/, /eslint|typescript/],
    [
      "voices",
      "createVoiceLibrary",
      /voices\/dist\/library/,
      /names\.js|build\.js|saved\.js|react/,
    ],
    ["voices/names", "LAST_NAMES", /voices\/dist\/names/, /library|build\.js/],
    ["saves", "extension", /saves\/index/, /components|config|progress/],
  ];
  for (const [entry, name, required, excluded] of cases) {
    const { code, paths } = await bundle(
      "export {" + name + ' as picked} from "@gumlark/blipit-' + entry + '";',
    );
    assert.doesNotMatch(paths.join("\n"), /dimforge|blipit-physics/, entry);
    assert.match(paths.join("\n"), required, entry);
    assert.doesNotMatch(paths.join("\n"), excluded, entry);
    if (entry === "saves") {
      assert.match(code, /\.blipit/);
      assert.doesNotMatch(code, /CompressionStream|TextEncoder|digest|BLIPIT/);
    }
    if (entry === "core") assert.doesNotMatch(code, /TextEncoder|digest|blipit-transfer/);
    console.log(entry, name, code.length, "minified characters");
  }
  const lazy = await build({
    absWorkingDir: cwd,
    stdin: { contents: 'export {loadPhysics} from "@gumlark/blipit-physics";', resolveDir: cwd },
    bundle: true,
    format: "esm",
    platform: "browser",
    splitting: true,
    outdir: "out",
    write: false,
    metafile: true,
  });
  const entries = Object.values(lazy.metafile.outputs);
  const shell = entries.find((file) => file.entryPoint === "<stdin>");
  assert.ok(shell && shell.bytes < 100000, "physics loader eagerly bundles the engine");
  assert.ok(shell.imports.some(({ kind }) => kind === "dynamic-import"));
  assert.ok(
    entries.some((file) =>
      Object.keys(file.inputs).some((id) => id.includes("@dimforge/rapier3d-compat")),
    ),
    "Rapier missing from split chunks",
  );
  const css = ["components/theme", "components/help", "components/backup", "core/theme", "tv/tv"];
  for (const path of css) {
    const { paths } = await bundle('import "@gumlark/blipit-' + path + '.css";');
    assert.ok(
      paths.some((f) => f.endsWith(".css")),
      path + " lost its styles",
    );
  }
}
