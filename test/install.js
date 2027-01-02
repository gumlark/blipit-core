import { execFileSync } from "node:child_process";
import { verifyBundles } from "./bundles.js";
import { checkArchive, names } from "../scripts/archives.mjs";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  readFileSync,
  mkdirSync,
  mkdtempSync,
  writeFileSync,
  rmSync,
  realpathSync,
} from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
const base = realpathSync(tmpdir());
const cwd = mkdtempSync(join(base, "blipit-consumer-"));
const npm = (dir, ...args) =>
  execFileSync(process.execPath, [process.env.npm_execpath, ...args], {
    cwd: dir,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
try {
  const packages = JSON.parse(
    npm(
      process.cwd(),
      "pack",
      ...names.map((name) => "--workspace=@gumlark/blipit-" + name),
      "--pack-destination",
      cwd,
      "--json",
      "--ignore-scripts",
    ),
  );
  assert.deepEqual(packages.map((p) => p.name).sort(), [
    "@gumlark/blipit-components",
    "@gumlark/blipit-config",
    "@gumlark/blipit-core",
    "@gumlark/blipit-physics",
    "@gumlark/blipit-saves",
    "@gumlark/blipit-tv",
    "@gumlark/blipit-voices",
  ]);
  for (const name of names) checkArchive(cwd, name, packages[0].version);
  writeFileSync(join(cwd, "package.json"), JSON.stringify({ type: "module", private: true }));
  npm(
    cwd,
    "install",
    "--no-audit",
    "--no-fund",
    "--ignore-scripts",
    ...packages.map((p) => "./" + p.filename),
    "@posthog/core@1.74.2",
    "react@19",
    "styled-components@6.3.11",
    "eslint@10",
    "typescript@5.9",
  );
  execFileSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `
 import {loadPhysics,createWorldStepper} from "@gumlark/blipit-physics";
 if(typeof createWorldStepper!=="function")throw Error("missing world stepper");
 const port=await loadPhysics();
 if(typeof port.sweepSphereCapsule!=="function")throw Error("missing Rapier adapter");
 import {encodeFile,decodeFile} from "@gumlark/blipit-saves";
 const expected={game:"legends",kind:"progress",schemaVersion:1};
 const input=await encodeFile({...expected,data:{value:3}});
 if((await decodeFile(input,expected)).data.value!==3)throw new Error("save round trip");
 import {createOfflineQueue} from "@gumlark/blipit-core/offline";
 if(typeof createOfflineQueue!=="function")throw Error("missing offline queue export");
 if(!import.meta.resolve("@gumlark/blipit-core/offline").endsWith("/dist/offline.js"))throw Error("missing offline queue");
 if(!import.meta.resolve("@gumlark/blipit-core/posthog").endsWith("/dist/posthog.js")) throw Error("missing PostHog entry");
 import {createAnalytics} from "@gumlark/blipit-core/analytics";
 import {startVisits,maskText} from "@gumlark/blipit-core/visits";
 if(typeof startVisits!=="function"||maskText("synthetic")!=="***")throw Error("missing visits export");
 import {consentMarkup, bindConsent} from "@gumlark/blipit-components/consent";
 if(typeof bindConsent!=="function"||!consentMarkup().includes("Can we count"))throw Error("missing consent exports");
 let counted=0;
 createAnalytics({app:"root",enabled:()=>true,send:()=>{counted++}})("link_clicked",{link:"legends"});
 if(counted!==1) throw Error("shared analytics export");
 import {sports} from "@gumlark/blipit-core/progress";
 import {AppHeader,StudioFooter,ScheduleDays,GameThemeProvider} from "@gumlark/blipit-components/game";
 import {createBigChew} from "@gumlark/blipit-components/intro";
 import {createStagingBanner} from "@gumlark/blipit-components/staging";
 if(typeof createStagingBanner!=="function")throw Error("missing staging banner");
 accessSync(new URL(import.meta.resolve("@gumlark/blipit-components/staging.css")));
 import {Brand} from "@gumlark/blipit-components/react";
 import {TransportBar} from "@gumlark/blipit-tv";
 import eslint from "@gumlark/blipit-config/eslint";
 import style from "@gumlark/blipit-config/prettier";
 import {keyOf} from "@gumlark/blipit-voices";
 import {LAST_NAMES} from "@gumlark/blipit-voices/names";
 import {mergeManifests} from "@gumlark/blipit-voices/build";
 if(keyOf("Home run, Adams!")!=="home run adams"||!LAST_NAMES.includes("Adams")||mergeManifests([]).format!==1)throw Error("voices");
 import {accessSync} from "node:fs";
 if(!createBigChew||!StudioFooter||!GameThemeProvider||!ScheduleDays||!AppHeader||!Brand||!sports.length||!TransportBar||!eslint.length||!style.semi)throw new Error("missing export");
 for(const path of ["components/consent.css","components/theme.css","components/help.css","components/backup.css","components/brand/wordmark.svg","core/theme.css","core/brand/mustache.svg","tv/tv.css","config/tsconfig.json","config/browser.json"])accessSync(new URL(import.meta.resolve("@gumlark/blipit-"+path)));
 `,
    ],
    { cwd, stdio: "inherit" },
  );
  await verifyBundles(cwd);
  const dest = process.env.BLIPIT_ARTIFACT_DIR;
  if (dest) {
    mkdirSync(dest);
    const sums = packages
      .filter((p) => names.some((name) => p.name === "@gumlark/blipit-" + name))
      .map((p) => p.filename)
      .sort()
      .map((file) => {
        const archive = join(cwd, file);
        copyFileSync(archive, join(dest, file));
        return createHash("sha256").update(readFileSync(archive)).digest("hex") + "  " + file;
      });
    writeFileSync(join(dest, "SHA256SUMS"), sums.join("\n") + "\n");
  }
  console.log("Installed all tarballs in an empty project");
} finally {
  assert.equal(dirname(realpathSync(cwd)), base);
  assert.equal(realpathSync(cwd), cwd);
  rmSync(cwd, { recursive: true, force: true });
}
